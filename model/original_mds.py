import math
import random
from collections import Counter

BREAKFAST_POOL = {
    0: "半生熟蛋&烤土司",
    1: "印度煎饼 （Roti Canai）",
    2: "点心 - 包子",
    3: "NASI LEMAK",
    4: "MEE GORENG",
    5: "面汤"
}

def predict_breakfast(history, pool=BREAKFAST_POOL, eps=0.25, gamma=0.65, eta=0.75):
    """Return probability distribution over food IDs for the next breakfast."""
    counts = Counter(history)
    total = len(history)
    K = len(pool)
    next_day = len(history) + 1

    last_seen = {}
    for day_idx, meal_id in enumerate(history, start=1):
        last_seen[meal_id] = day_idx

    scores = {}
    for meal_id in pool:
        # 1. Smoothed habit
        habit = (counts[meal_id] + eps) / (total + K * eps)

        # 2. Cooldown penalty (smaller if eaten very recently)
        if meal_id in last_seen:
            gap = next_day - last_seen[meal_id]
            cooldown = 1.0 - eta * (gamma ** gap)
        else:
            cooldown = 1.0

        scores[meal_id] = max(1e-12, habit * cooldown)

    norm = sum(scores.values())
    probs = {meal_id: score / norm for meal_id, score in scores.items()}
    best_id = max(probs, key=probs.get)
    return best_id, probs

rng = random.Random(42)
meal_ids = list(BREAKFAST_POOL.keys())
history_20_days = [rng.choice(meal_ids) for _ in range(20)]

hits, nll =0, 0.0
for t in range(5, len(history_20_days)):
    past = history_20_days[:t]
    actual_id = history_20_days[t]
    pred_id, probs = predict_breakfast(past)
    hits += int(pred_id == actual_id)
    nll += -math.log(probs[actual_id])

print(f"Walk-forward Hit@1 (days 6-20): {hits / 15:.1%} | Avg NLL: {nll / 15:.3f}")

# Forecast Day 21 breakfast
next_id, next_probs = predict_breakfast(history_20_days)
ranked = sorted(next_probs.items(), key=lambda x: -x[1])
print(f"Day 21 forecast: {next_id} ({BREAKFAST_POOL[next_id]})")
print(
    "Probabilities:",
    {f"{k}:{BREAKFAST_POOL[k]}": round(v, 3) for k, v in ranked},
)