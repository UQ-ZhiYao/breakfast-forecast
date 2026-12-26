"""Breakfast model: the original MDS formula plus two optional terms.

score(dish) = (count + weekday * same_weekday_count + eps) * (1 - eta * gamma ** gap)

With half_life=None and weekday=0 this gives exactly the probabilities of
original_mds.py. model.js is the browser copy; tests/ checks they agree.
"""
import json
from datetime import date

DEFAULTS = {"eps": 0.25, "gamma": 0.65, "eta": 0.75, "half_life": None, "weekday": 0}
EPOCH = date(1970, 1, 1).toordinal()


def day_number(iso):
    return date.fromisoformat(iso).toordinal() - EPOCH


def score(count, same_weekday, gap, p):
    cooldown = 1.0 if gap is None else 1.0 - p["eta"] * p["gamma"] ** gap
    return max(1e-12, (count + p["weekday"] * same_weekday + p["eps"]) * cooldown)


def features(ids, meals, target, half_life):
    """meals: [(day_number, id)]. Only meals before `target` are used."""
    out = {i: [0.0, 0.0, None] for i in ids}
    for day, meal in meals:
        if day >= target or meal not in out:
            continue
        weight = 1.0 if half_life is None else 0.5 ** ((target - day) / half_life)
        f = out[meal]
        f[0] += weight
        if (target - day) % 7 == 0:
            f[1] += weight
        gap = target - day
        f[2] = gap if f[2] is None else min(f[2], gap)
    return out


def predict(ids, meals, target, params=DEFAULTS):
    feats = features(ids, meals, target, params["half_life"])
    scores = {i: score(*feats[i], params) for i in ids}
    total = sum(scores.values())
    return {i: s / total for i, s in scores.items()}


def load(path):
    with open(path, encoding="utf-8") as fh:
        data = json.load(fh)
    meals = sorted((day_number(d), i) for d, i in data["log"].items())
    return [f["id"] for f in data["menu"]], meals
