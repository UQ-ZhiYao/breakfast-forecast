// Browser copy of model/mds.py. tests/test_model.py checks that both agree.
export const DEFAULTS = { eps: 0.25, gamma: 0.65, eta: 0.75, half_life: null, weekday: 0 };

export const dayNumber = (iso) => Math.round(Date.parse(iso + 'T00:00:00Z') / 864e5);

export function predict(ids, log, targetIso, p = DEFAULTS) {
  const target = dayNumber(targetIso);
  const f = new Map(ids.map((id) => [id, { count: 0, same: 0, gap: null }]));
  for (const [iso, id] of Object.entries(log)) {
    const gap = target - dayNumber(iso);
    const x = f.get(id);
    if (gap <= 0 || !x) continue;
    const w = p.half_life == null ? 1 : 0.5 ** (gap / p.half_life);
    x.count += w;
    if (gap % 7 === 0) x.same += w;
    x.gap = x.gap == null ? gap : Math.min(x.gap, gap);
  }
  const scores = ids.map((id) => {
    const x = f.get(id);
    const cooldown = x.gap == null ? 1 : 1 - p.eta * p.gamma ** x.gap;
    return Math.max(1e-12, (x.count + p.weekday * x.same + p.eps) * cooldown);
  });
  const total = scores.reduce((a, b) => a + b, 0);
  return ids.map((id, i) => ({ id, p: scores[i] / total }));
}
