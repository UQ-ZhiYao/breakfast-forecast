"""Run with: python -m unittest discover tests"""
import contextlib
import io
import json
import random
import runpy
import subprocess
import sys
import unittest
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "model"))
from mds import DEFAULTS, day_number, predict  # noqa: E402
from tune import tune  # noqa: E402

IDS = list(range(6))
START = date(2026, 1, 1)


def make(sequence):
    log = {(START + timedelta(days=n)).isoformat(): i for n, i in enumerate(sequence)}
    return log, [(day_number(d), i) for d, i in log.items()]


class ModelTest(unittest.TestCase):
    def test_defaults_match_original_script(self):
        with contextlib.redirect_stdout(io.StringIO()):
            original = runpy.run_path(str(ROOT / "model/original_mds.py"))
        history = original["history_20_days"]
        _, meals = make(history)
        ours = predict(IDS, meals, meals[-1][0] + 1)
        for i in IDS:
            self.assertAlmostEqual(ours[i], original["next_probs"][i], places=12)

    def test_browser_model_matches_python(self):
        rng = random.Random(7)
        log, meals = make([rng.choice(IDS) for _ in range(40)])
        for d in list(log)[::6]:  # days with nothing logged
            del log[d]
        meals = [(day_number(d), i) for d, i in log.items()]
        target = (START + timedelta(days=41)).isoformat()
        for p in (DEFAULTS, {"eps": 1, "gamma": 0.8, "eta": -3, "half_life": 21, "weekday": 3}):
            js = (f"import {{predict}} from {json.dumps((ROOT / 'model.js').as_uri())};"
                  f"console.log(JSON.stringify(predict({IDS},{json.dumps(log)},'{target}',{json.dumps(p)})))")
            out = subprocess.run(["node", "--input-type=module", "-e", js],
                                 capture_output=True, text=True, check=True).stdout
            ours = predict(IDS, meals, day_number(target), p)
            for row in json.loads(out):
                self.assertAlmostEqual(row["p"], ours[row["id"]], places=10)

    def test_tuning_learns_a_weekly_routine(self):
        _, meals = make([n % 7 % 6 for n in range(70)])
        r = tune(IDS, meals)
        self.assertTrue(r["tuned"])
        self.assertLess(r["loss"]["tuned"], r["loss"]["original"])

    def test_small_or_empty_logs_keep_original_settings(self):
        for n in (0, 3, 10):
            r = tune(IDS, make([1] * n)[1])
            self.assertFalse(r["tuned"])
            self.assertEqual(r["params"], DEFAULTS)


if __name__ == "__main__":
    unittest.main()
