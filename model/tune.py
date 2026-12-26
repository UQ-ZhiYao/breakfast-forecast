"""Re-tune the breakfast model from data/breakfast.json and write data/model.json.

Every score is walk-forward: each breakfast is predicted using earlier days only.
For the "tuned" score the settings are also chosen using earlier days only, so it
is an honest estimate and not a best fit. Tuned settings go live only if that
score beats the default settings.
"""
import itertools
import json
import math
import sys
from datetime import datetime, timezone
from pathlib import Path

from mds import DEFAULTS, features, load, scores

GRID = {
    "smooth": [0.2, 0.05, 0.1, 0.35, 0.5, 0.8],
    "eta": [0.75, 0.95, 0.5, 0.25, 0, -0.5, -1],  # below 0 = likes repeats
    "gamma": [0.65, 0.3, 0.5, 0.8, 0.9],
    "window": [None, 90, 30],
    "weekday": [0, 1, 3],
}
WARM_UP = 5          # same as the original script: score from the 6th meal
MIN_SCORED = 14      # keep the defaults until this many scored meals
CHANGE_COST = 1.0    # evidence (in nats) needed per setting moved off default
ROOT = Path(__file__).resolve().parent.parent


def candidates():
    combos = [dict(zip(GRID, values)) for values in itertools.product(*GRID.values())]
    assert combos[0] == DEFAULTS
    # gamma has no effect when eta is 0
    return [c for c in combos if c["eta"] != 0 or c["gamma"] == DEFAULTS["gamma"]]


def tune(ids, meals):
    k = len(ids)
    combos = candidates()
    running = [CHANGE_COST * sum(c[key] != DEFAULTS[key] for key in GRID) for c in combos]
    default_loss = tuned_loss = 0.0
    default_top2 = tuned_top2 = 0

    for t in range(WARM_UP, len(meals)):
        target, actual = meals[t]
        feats = {w: features(meals[:t], target, w) for w in GRID["window"]}
        chosen = min(range(len(combos)), key=running.__getitem__)
        for n, combo in enumerate(combos):
            eaten, other = scores(feats[combo["window"]], k, combo)
            mine = eaten.get(actual, other)
            loss = -math.log(mine / (sum(eaten.values()) + other * (k - len(eaten))))
            running[n] += loss
            if n == 0 or n == chosen:
                hit = actual in eaten and sum(s > mine for s in eaten.values()) < 2
                if n == 0:
                    default_loss += loss
                    default_top2 += hit
                if n == chosen:
                    tuned_loss += loss
                    tuned_top2 += hit

    scored = max(0, len(meals) - WARM_UP)
    best = combos[min(range(len(combos)), key=running.__getitem__)]
    adopted = scored >= MIN_SCORED and best != DEFAULTS and tuned_loss < default_loss
    rate = lambda total: round(total / scored, 4) if scored else None
    return {
        "params": best if adopted else dict(DEFAULTS),
        "tuned": adopted,
        "meals": len(meals),
        "scored": scored,
        "needed": MIN_SCORED + WARM_UP,
        "loss": {"guessing": round(math.log(k), 4), "default": rate(default_loss), "tuned": rate(tuned_loss)},
        "top2": {"guessing": round(2 / k, 4), "default": rate(default_top2), "tuned": rate(tuned_top2)},
    }


if __name__ == "__main__":
    source = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "data/breakfast.json"
    result = tune(*load(source))
    result["updated"] = datetime.now(timezone.utc).isoformat(timespec="seconds")
    text = json.dumps(result, indent=2) + "\n"
    if len(sys.argv) <= 1:
        (ROOT / "data/model.json").write_text(text, encoding="utf-8")
    print(text)
