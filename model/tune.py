"""Re-tune the breakfast model from data/breakfast.json and write data/model.json.

Every score is walk-forward: each breakfast is predicted using earlier days only.
The "tuned" score is stricter still. For each day, the settings themselves are
chosen using earlier days only, so it is an honest estimate and not a best fit.
Tuned settings go live only if that honest score beats the original settings.
"""
import itertools
import json
import math
import sys
from datetime import datetime, timezone
from pathlib import Path

from mds import DEFAULTS, features, load, score

GRID = {
    "eps": [0.25, 0.1, 0.5, 1, 4, 20],
    "gamma": [0.65, 0.3, 0.5, 0.8, 0.9],
    "eta": [0.75, 0.95, 0.5, 0.25, 0, -1, -3, -8],  # below 0 = likes repeats
    "half_life": [None, 60, 21],
    "weekday": [0, 1, 3],
}
WARM_UP = 5          # same as the original script: score from the 6th meal
MIN_SCORED = 14      # keep the original settings until this many scored meals
CHANGE_COST = 1.0    # evidence (in nats) needed per setting moved off default
ROOT = Path(__file__).resolve().parent.parent


def candidates():
    combos = [dict(zip(GRID, values)) for values in itertools.product(*GRID.values())]
    assert combos[0] == DEFAULTS
    # gamma has no effect when eta is 0
    return [c for c in combos if c["eta"] != 0 or c["gamma"] == DEFAULTS["gamma"]]


def tune(ids, meals):
    combos = candidates()
    steps = range(WARM_UP, len(meals))
    cost = [CHANGE_COST * sum(c[k] != DEFAULTS[k] for k in GRID) for c in combos]
    running = cost[:]
    default_loss = tuned_loss = 0.0
    default_hits = tuned_hits = 0

    for t in steps:
        target, actual = meals[t]
        past = meals[:t]
        feats = {h: features(ids, past, target, h) for h in GRID["half_life"]}
        chosen = min(range(len(combos)), key=running.__getitem__)
        for n, combo in enumerate(combos):
            f = feats[combo["half_life"]]
            scores = [score(*f[i], combo) for i in ids]
            loss = -math.log(scores[ids.index(actual)] / sum(scores))
            running[n] += loss
            if n == 0:
                default_loss += loss
                default_hits += ids[scores.index(max(scores))] == actual
            if n == chosen:
                tuned_loss += loss
                tuned_hits += ids[scores.index(max(scores))] == actual

    scored = len(steps)
    best = combos[min(range(len(combos)), key=running.__getitem__)]
    adopted = scored >= MIN_SCORED and best != DEFAULTS and tuned_loss < default_loss
    rate = lambda total: round(total / scored, 4) if scored else None
    return {
        "params": best if adopted else dict(DEFAULTS),
        "tuned": adopted,
        "meals": len(meals),
        "scored": scored,
        "needed": MIN_SCORED + WARM_UP,
        "loss": {
            "guessing": round(math.log(len(ids)), 4),
            "original": rate(default_loss),
            "tuned": rate(tuned_loss),
        },
        "hits": {
            "guessing": round(1 / len(ids), 4),
            "original": rate(default_hits),
            "tuned": rate(tuned_hits),
        },
    }


if __name__ == "__main__":
    source = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "data/breakfast.json"
    result = tune(*load(source))
    result["updated"] = datetime.now(timezone.utc).isoformat(timespec="seconds")
    text = json.dumps(result, indent=2) + "\n"
    if len(sys.argv) <= 1:
        (ROOT / "data/model.json").write_text(text, encoding="utf-8")
    print(text)
