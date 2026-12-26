// Shared by all three pages: the record, syncing, and small interface helpers.
import { predict, DEFAULTS, dayNumber } from './model.js';
import { findFood, searchFoods, namesOf, norm } from './names.js';
import { dishSvg } from './dishes.js';

export const $ = (id) => document.getElementById(id);
export const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
};

// ---------- State ----------
const KEY = 'breakfast-forecast';
const saved = (() => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } })();
export const state = {
  remote: saved.remote ?? { menu: [], log: {} }, // last copy read from GitHub
  ops: saved.ops ?? [],                          // changes not yet on GitHub
  model: saved.model ?? null,
  repo: saved.repo ?? guessRepo(),
  token: saved.token ?? '',
  settings: saved.settings ?? { mode: 'auto', params: null }, // this device only
};
export let data = state.remote;
export let status = '';   // '', 'syncing', 'offline', or an error sentence
let render = () => {};
export const onRender = (fn) => { render = () => { fn(); renderSync(); }; };

function guessRepo() {
  const owner = location.hostname.match(/^([\w-]+)\.github\.io$/)?.[1];
  const name = location.pathname.split('/')[1];
  return owner && name ? `${owner}/${name}` : '';
}
export function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { toast('这个浏览器不允许保存数据。'); }
}
function apply(base, ops) {
  const next = structuredClone(base);
  for (const op of ops) {
    if (op.t === 'meal') { if (op.id == null) delete next.log[op.date]; else next.log[op.date] = op.id; }
    if (op.t === 'food' && !next.menu.some((f) => f.id === op.id)) next.menu.push({ id: op.id, name: op.name });
    if (op.t === 'remove') next.menu = next.menu.filter((f) => f.id !== op.id);
    if (op.t === 'hide') { const f = next.menu.find((x) => x.id === op.id); if (f) { if (op.hidden) f.hidden = true; else delete f.hidden; } }
  }
  next.log = Object.fromEntries(Object.entries(next.log).sort(([a], [b]) => (a < b ? -1 : 1)));
  return next;
}
export function change(...ops) {
  state.ops.push(...ops);
  data = apply(state.remote, state.ops);
  persist(); render(); sync();
}

// ---------- Dates ----------
export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const today = () => iso(new Date());
export const addDays = (day, n) => new Date(Date.parse(day + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
export const longDate = (day) => new Date(day + 'T12:00:00').toLocaleDateString('zh-CN', { weekday: 'long', day: 'numeric', month: 'long' });
export const food = (id) => data.menu.find((f) => f.id === id) ?? { id, name: '未知早餐' };

// ---------- GitHub ----------
async function github(path, options = {}) {
  const res = await fetch(`https://api.github.com/repos/${state.repo}${path}`, {
    ...options, cache: 'no-store',
    headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${state.token}`, 'X-GitHub-Api-Version': '2022-11-28' },
  });
  if (!res.ok) {
    const limited = res.status === 429 || res.headers.get('x-ratelimit-remaining') === '0';
    throw Object.assign(new Error(
      limited ? 'GitHub 请求次数已达上限，请一小时后再试。'
        : res.status === 401 ? 'GitHub 不接受这个令牌，可能输错或已过期。'
        : res.status === 403 ? '令牌没有写入权限，请把 Contents 设为 Read and write。'
        : res.status === 404 ? '用这个令牌找不到该仓库或数据文件。'
        : `GitHub 返回错误 ${res.status}，请稍后再试。`), { status: res.status });
  }
  return res.json();
}
const decode = (b64) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), (c) => c.charCodeAt(0))));
const encode = (text) => btoa(Array.from(new TextEncoder().encode(text), (b) => String.fromCharCode(b)).join(''));

function commitMessage(ops, next) {
  if (ops.length > 1) return `记录 ${ops.length} 项早餐更改`;
  const [op] = ops;
  const name = (next.menu.find((f) => f.id === op.id) ?? data.menu.find((f) => f.id === op.id))?.name ?? '';
  if (op.t === 'meal') return op.id == null ? `清除 ${op.date} 的早餐` : `记录 ${op.date} 早餐：${name}`;
  return `${op.t === 'food' ? '新增早餐' : op.t === 'remove' ? '删除早餐' : op.hidden ? '下架' : '重新上架'}：${name}`;
}

let running = null;
let again = false;
export function sync() {
  if (running) { again = true; return running; }
  running = doSync().finally(() => {
    running = null;
    renderSync();
    if (again) { again = false; sync(); }
  });
  renderSync();
  return running;
}
export async function idle() { while (running) { again = false; await running; } }
async function doSync() {
  status = 'syncing';
  try {
    if (state.token) {
      for (let attempt = 0; ; attempt++) {
        const file = await github('/contents/data/breakfast.json');
        const remote = decode(file.content);
        const sending = state.ops.slice();
        if (!sending.length) { state.remote = remote; break; }
        const next = apply(remote, sending);
        if (JSON.stringify(next) !== JSON.stringify(remote)) {
          try {
            await github('/contents/data/breakfast.json', { method: 'PUT', body: JSON.stringify({
              message: commitMessage(sending, next), sha: file.sha, content: encode(JSON.stringify(next, null, 2) + '\n'),
            }) });
          } catch (e) {
            if ([409, 422].includes(e.status) && attempt < 3) { await new Promise((r) => setTimeout(r, 600 * (attempt + 1))); continue; }
            throw e;
          }
          setTimeout(sync, 75_000); // by then GitHub has usually finished tuning
        }
        state.remote = next;
        state.ops = state.ops.slice(sending.length);
        break;
      }
      state.model = decode((await github('/contents/data/model.json')).content);
    } else {
      const read = async (file) => { const r = await fetch(file, { cache: 'no-cache' }); if (!r.ok) throw new Error('无法读取早餐数据。'); return r.json(); };
      [state.remote, state.model] = await Promise.all([read('data/breakfast.json'), read('data/model.json')]);
    }
    status = '';
  } catch (e) {
    status = !navigator.onLine || e instanceof TypeError ? 'offline' : e.message;
  }
  data = apply(state.remote, state.ops);
  persist(); render();
}

// ---------- Forecast ----------
export function autoParams() {
  const tuned = state.model?.params ?? {};
  return Object.fromEntries(Object.entries(DEFAULTS).map(([k, v]) => [k, k in tuned ? tuned[k] : v]));
}
export const params = () => (state.settings.mode === 'manual' && state.settings.params ? { ...DEFAULTS, ...state.settings.params } : autoParams());

// The most likely dishes for a day, among those eaten before.
export function forecast(day, p = params()) {
  const eaten = new Set(Object.entries(data.log).filter(([d]) => d < day).map(([, id]) => id));
  const menu = data.menu.filter((f) => !f.hidden);
  if (!menu.length) return [];
  return predict(menu.map((f) => f.id), data.log, day, p).filter((x) => eaten.has(x.id)).sort((a, b) => b.p - a.p);
}
export const percent = (p) => (p < 0.01 ? '<1%' : `${Math.round(p * 100)}%`);

// ---------- Recording ----------
export function logMeal(day, id, extra = []) {
  const before = data.log[day] ?? null;
  if (before === id) return;
  change(...extra, { t: 'meal', date: day, id });
  const when = day === today() ? '今天' : longDate(day);
  toast(id == null ? `已清除${when}的记录。` : `已记录${when}：${food(id).name}`, () => change({ t: 'meal', date: day, id: before }));
}
// A typed name becomes an existing dish if any of its names match, else a new one.
export function newFood(text) {
  const known = findFood(data.menu, text);
  if (known) return { id: known.id, ops: [] };
  let id = Math.floor(Date.now() / 1000);
  while (data.menu.some((f) => f.id === id)) id++;
  return { id, ops: [{ t: 'food', id, name: text.normalize('NFKC').trim().replace(/\s+/g, ' ') }] };
}

// The one dish a typed text most likely means: closest name first, then most often eaten.
export function bestMatch(text) {
  const n = norm(text);
  if (!n) return null;
  const counts = {};
  for (const id of Object.values(data.log)) counts[id] = (counts[id] ?? 0) + 1;
  const byHabit = [...data.menu].sort((a, b) => (counts[b.id] ?? 0) - (counts[a.id] ?? 0));
  const exact = findFood(data.menu, text);
  const f = exact ?? searchFoods(byHabit, text)[0];
  if (!f) { const { id, ops } = newFood(text); return { food: { id, name: ops[0].name }, ops, note: '新的早餐', exact: true }; }
  const alias = norm(f.name).includes(n) ? null : namesOf(f).find((x) => norm(x) === n) ?? namesOf(f).find((x) => norm(x).includes(n));
  return { food: f, ops: [], note: alias && alias !== f.local ? `包括 ${alias}` : f.local ?? '', exact: !!exact };
}

// Shows the best match for the input as a plate, with buttons to record it.
// draw() returns true while something is typed. onPick(id, opsNeededFirst).
export function matcher(input, plates, actions, { onPick, onChange }) {
  const pick = (m) => onPick(m.food.id, m.ops);
  const draw = () => {
    const text = input.value.trim();
    const m = bestMatch(text);
    actions.replaceChildren();
    if (!m) return false;
    const plate = el('button', { type: 'button', className: 'plate match', onclick: () => pick(m) }, dishSvg(m.food), el('span', { textContent: m.food.name }), el('small', { textContent: m.note }));
    plate.setAttribute('aria-label', `记录${m.food.name}`);
    plates.replaceChildren(plate);
    actions.append(el('button', { type: 'button', className: 'primary', textContent: `记录${m.food.name}`, onclick: () => pick(m) }));
    if (!m.exact) actions.append(el('button', { type: 'button', textContent: `不是，新增“${text}”`, onclick: () => { const { id, ops } = newFood(text); onPick(id, ops); } }));
    return true;
  };
  input.oninput = onChange;
  input.onkeydown = (e) => {
    if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229) return; // Enter also confirms Chinese input
    e.preventDefault();
    const m = bestMatch(input.value);
    if (m) pick(m);
  };
  return draw;
}

// ---------- Shared interface ----------
function renderSync() {
  const n = state.ops.length;
  const connected = !!state.token;
  const problem = status && !['syncing', 'offline'].includes(status);
  $('sync').textContent = !connected ? (n ? '已保存在本机' : '')
    : status === 'syncing' ? '同步中…' : status === 'offline' ? (n ? `离线，${n} 项待同步` : '离线')
    : problem ? '暂时无法同步' : '已同步';
}
let toastTimer;
export function toast(text, undo) {
  const [label, button] = $('toast').children;
  label.textContent = text;
  button.hidden = !undo;
  button.onclick = () => { $('toast').hidden = true; undo(); };
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('toast').hidden = true; }, 7000);
}

export function start() {
  data = apply(state.remote, state.ops);
  document.querySelectorAll('[data-close]').forEach((b) => { b.onclick = () => b.closest('dialog').close(); });
  let prompt;
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); prompt = e; $('install').hidden = false; });
  addEventListener('appinstalled', () => { $('install').hidden = true; });
  $('install').onclick = () => { prompt?.prompt(); $('install').hidden = true; };
  addEventListener('online', () => sync());
  addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); }); // another page may have changed the record
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { render(); sync(); } });
  render();
  sync();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
}
export { dayNumber, dishSvg };
