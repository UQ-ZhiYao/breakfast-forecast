"""Breakfast model.

    habit   = share of recent breakfasts that were this dish
    base    = (1 - smooth) * habit + smooth / number_of_dishes
    score   = base * (1 - eta * gamma ** days_since_last)

This is original_mds.py with the balance between habit and smoothing written as
one number: smooth = K * eps / (N + K * eps) gives exactly the original result.
`window` limits which days count, and `weekday` adds weight to the same weekday.
model.js is the browser copy; tests/ checks that they agree.
"""
import json
from datetime import date

DEFAULTS = {"smooth": 0.2, "eta": 0.75, "gamma": 0.65, "window": None, "weekday": 0}
EPOCH = date(1970, 1, 1).toordinal()


def day_number(iso):
    return date.fromisoformat(iso).toordinal() - EPOCH


def features(meals, target, window):
    """{dish: [count, same_weekday_count, days_since_last]} for days before target."""
    out = {}
    for day, meal in meals:
        gap = target - day
        if gap <= 0 or (window is not None and gap > window):
            continue
        f = out.setdefault(meal, [0, 0, gap])
        f[0] += 1
        f[1] += gap % 7 == 0
        f[2] = min(f[2], gap)
    return out


def scores(feats, k, p):
    """Scores for dishes in feats, and the shared score of every other dish."""
    total = sum(c + p["weekday"] * w for c, w, _ in feats.values())
    if not total:
        return {}, 1 / k
    floor = p["smooth"] / k
    return {
        i: max(1e-12, ((1 - p["smooth"]) * (c + p["weekday"] * w) / total + floor)
               * (1 - p["eta"] * p["gamma"] ** gap))
        for i, (c, w, gap) in feats.items()
    }, max(1e-12, floor)


def predict(ids, meals, target, params=DEFAULTS):
    known = set(ids)
    meals = [m for m in meals if m[1] in known]
    eaten, other = scores(features(meals, target, params["window"]), len(ids), params)
    raw = {i: eaten.get(i, other) for i in ids}
    total = sum(raw.values())
    return {i: s / total for i, s in raw.items()}


def load(path):
    with open(path, encoding="utf-8") as fh:
        data = json.load(fh)
    ids = [f["id"] for f in data["menu"]]
    meals = sorted((day_number(d), i) for d, i in data["log"].items() if i in set(ids))
    return ids, meals
