// Two names are the same dish if they match after this clean-up.
export const norm = (s) => s.normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu, '');
export const namesOf = (f) => [f.name, f.local, ...(f.alias ?? [])].filter(Boolean);

export function findFood(menu, text) {
  const n = norm(text);
  return n ? menu.find((f) => namesOf(f).some((x) => norm(x) === n)) : undefined;
}
export function searchFoods(menu, text) {
  const n = norm(text);
  if (!n) return menu;
  const rank = (f) => Math.min(...namesOf(f).map((x) => { const m = norm(x); return m === n ? 0 : m.startsWith(n) ? 1 : m.includes(n) ? 2 : 9; }));
  return menu.map((f) => [rank(f), f]).filter(([k]) => k < 9).sort((a, b) => a[0] - b[0]).map(([, f]) => f);
}
