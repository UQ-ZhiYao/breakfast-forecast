// Browser copy of model/mds.py. tests/test_model.py checks that both agree.
export const DEFAULTS = { smooth: 0.2, eta: 0.75, gamma: 0.65, window: null, weekday: 0 };

export const dayNumber = (iso) => Math.round(Date.parse(iso + 'T00:00:00Z') / 864e5);

// meals: [[dayNumber, id]]. Returns [{ id, p }] in the order of ids.
function forecast(ids, meals, target, p) {
  const f = new Map(ids.map((id) => [id, null]));
  let total = 0;
  for (const [day, id] of meals) {
    const gap = target - day;
    if (gap <= 0 || (p.window != null && gap > p.window) || !f.has(id)) continue;
    const x = f.get(id) ?? { n: 0, gap };
    const weight = 1 + (gap % 7 === 0 ? p.weekday : 0);
    x.n += weight;
    x.gap = Math.min(x.gap, gap);
    total += weight;
    f.set(id, x);
  }
  const floor = p.smooth / ids.length;
  const scores = ids.map((id) => {
    const x = f.get(id);
    if (!total) return 1;
    return Math.max(1e-12, x ? ((1 - p.smooth) * x.n / total + floor) * (1 - p.eta * p.gamma ** x.gap) : floor);
  });
  const sum = scores.reduce((a, b) => a + b, 0);
  return ids.map((id, i) => ({ id, p: scores[i] / sum }));
}
const toMeals = (log) => Object.entries(log).map(([iso, id]) => [dayNumber(iso), id]).sort((a, b) => a[0] - b[0]);

export const predict = (ids, log, targetIso, p = DEFAULTS) => forecast(ids, toMeals(log), dayNumber(targetIso), p);

// Replays the record: predicts each breakfast from earlier days only.
export function replay(ids, log, p) {
  const meals = toMeals(log).filter(([, id]) => ids.includes(id));
  let first = 0, second = 0;
  for (let t = 5; t < meals.length; t++) {
    const seen = new Set(meals.slice(0, t).map(([, id]) => id));
    const top = forecast(ids, meals.slice(0, t), meals[t][0], p).filter((x) => seen.has(x.id)).sort((a, b) => b.p - a.p);
    if (top[0]?.id === meals[t][1]) first++;
    else if (top[1]?.id === meals[t][1]) second++;
  }
  const n = Math.max(0, meals.length - 5);
  return { n, first, top2: first + second };
}
