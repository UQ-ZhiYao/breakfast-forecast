import { predict, DEFAULTS, dayNumber } from './model.js';
import { dishSvg } from './dishes.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
};

// ---------- State ----------
const KEY = 'breakfast-forecast';
const saved = (() => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } })();
const state = {
  remote: saved.remote ?? { menu: [], log: {} }, // last copy read from GitHub
  ops: saved.ops ?? [],                          // changes not yet on GitHub
  model: saved.model ?? null,
  repo: saved.repo ?? guessRepo(),
  token: saved.token ?? '',
};
let data = state.remote;
let status = '';   // '', 'syncing', 'offline', or an error sentence
let shown = null;  // first day of the month on screen

function guessRepo() {
  const owner = location.hostname.match(/^([\w-]+)\.github\.io$/)?.[1];
  const name = location.pathname.split('/')[1];
  return owner && name ? `${owner}/${name}` : '';
}
function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { toast('This browser is not allowing the app to save.'); }
}
function apply(base, ops) {
  const next = structuredClone(base);
  for (const op of ops) {
    if (op.t === 'meal') { if (op.id == null) delete next.log[op.date]; else next.log[op.date] = op.id; }
    if (op.t === 'food' && !next.menu.some((f) => f.id === op.id)) next.menu.push({ id: op.id, name: op.name });
    if (op.t === 'hide') { const f = next.menu.find((x) => x.id === op.id); if (f) { if (op.hidden) f.hidden = true; else delete f.hidden; } }
  }
  next.log = Object.fromEntries(Object.entries(next.log).sort(([a], [b]) => (a < b ? -1 : 1)));
  return next;
}
function change(op) {
  state.ops.push(op);
  data = apply(state.remote, state.ops);
  persist(); render(); sync();
}

// ---------- Dates ----------
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = () => iso(new Date());
const addDays = (day, n) => new Date(Date.parse(day + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const longDate = (day) => new Date(day + 'T12:00:00').toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long' });
const food = (id) => data.menu.find((f) => f.id === id) ?? { id, name: 'Unknown dish' };

// ---------- GitHub ----------
async function github(path, options = {}) {
  const res = await fetch(`https://api.github.com/repos/${state.repo}${path}`, {
    ...options, cache: 'no-store',
    headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${state.token}`, 'X-GitHub-Api-Version': '2022-11-28' },
  });
  if (!res.ok) {
    const limited = res.status === 429 || res.headers.get('x-ratelimit-remaining') === '0';
    throw Object.assign(new Error(
      limited ? 'GitHub is limiting requests. Try again in an hour.'
        : res.status === 401 ? 'GitHub did not accept the token. It may be mistyped or expired.'
        : res.status === 403 ? 'The token cannot write to this repository. Set Contents to Read and write.'
        : res.status === 404 ? 'GitHub cannot find this repository or its data file with this token.'
        : `GitHub returned error ${res.status}. Try again shortly.`), { status: res.status });
  }
  return res.json();
}
const decode = (b64) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), (c) => c.charCodeAt(0))));
const encode = (text) => btoa(Array.from(new TextEncoder().encode(text), (b) => String.fromCharCode(b)).join(''));

function commitMessage(ops, next) {
  if (ops.length > 1) return `Record ${ops.length} breakfast changes`;
  const [op] = ops;
  const name = next.menu.find((f) => f.id === op.id)?.name;
  if (op.t === 'meal') return op.id == null ? `Clear breakfast for ${op.date}` : `Log breakfast for ${op.date}: ${name}`;
  return `${op.t === 'food' ? 'Add dish' : op.hidden ? 'Take off menu' : 'Put back on menu'}: ${name}`;
}

let running = null;
let again = false;
function sync() {
  if (running) { again = true; return running; }
  running = doSync().finally(() => {
    running = null;
    renderSync();
    if (again) { again = false; sync(); }
  });
  renderSync();
  return running;
}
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
      const read = async (file) => { const r = await fetch(file, { cache: 'no-cache' }); if (!r.ok) throw new Error('The breakfast data could not be loaded.'); return r.json(); };
      [state.remote, state.model] = await Promise.all([read('data/breakfast.json'), read('data/model.json')]);
    }
    status = '';
  } catch (e) {
    status = !navigator.onLine || e instanceof TypeError ? 'offline' : e.message;
  }
  data = apply(state.remote, state.ops);
  persist(); render();
}

// ---------- Rendering ----------
function forecast(day) {
  const menu = data.menu.filter((f) => !f.hidden);
  return predict(menu.map((f) => f.id), data.log, day, { ...DEFAULTS, ...state.model?.params }).sort((a, b) => b.p - a.p);
}
function render() {
  const day = today();
  const eaten = data.log[day];
  const logged = eaten != null;
  const any = Object.keys(data.log).length > 0;
  const ranked = forecast(logged ? addDays(day, 1) : day);
  const top = ranked[0];

  if (!top) {
    $('headline').textContent = 'The menu is empty';
    $('subline').textContent = 'Choose Edit menu to add a dish.';
  } else if (!any) {
    $('headline').textContent = 'What did you have for breakfast?';
    $('subline').textContent = 'Tap the dish. With nothing recorded yet, every plate is equally likely.';
  } else {
    $('headline').textContent = `${logged ? 'Tomorrow' : 'Today'} looks like ${food(top.id).name}`;
    $('subline').textContent = logged ? `You had ${food(eaten).name} today.` : 'Tap what you actually had.';
  }
  $('change').hidden = !logged;

  $('table').replaceChildren(...ranked.map(({ id, p }) => {
    const f = food(id);
    const pct = p < 0.01 ? '<1%' : `${Math.round(p * 100)}%`;
    const plate = el(logged ? 'div' : 'button', { className: 'plate' }, dishSvg(f), el('b', { textContent: pct }), el('span', { textContent: f.name }));
    if (!logged) { plate.setAttribute('aria-label', `I had ${f.name}. Forecast ${pct}`); plate.onclick = () => logMeal(day, id); }
    plate.style.setProperty('--s', Math.sqrt(p).toFixed(3));
    return plate;
  }));
  renderCalendar(); renderScores(); renderMenu(); renderSync();
}

function renderCalendar() {
  shown ??= today().slice(0, 8) + '01';
  const now = today();
  $('month').textContent = new Date(shown + 'T12:00:00').toLocaleDateString('en', { month: 'long', year: 'numeric' });
  $('next').disabled = shown.slice(0, 7) >= now.slice(0, 7);
  const lead = (dayNumber(shown) + 3) % 7; // Monday first
  const cells = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => el('span', { textContent: d }));
  for (let day = shown; day.slice(0, 7) === shown.slice(0, 7); day = addDays(day, 1)) {
    const id = data.log[day];
    const cell = el('button', { className: 'day' + (day === now ? ' today' : ''), disabled: day > now, onclick: () => openDay(day) }, el('i', { textContent: +day.slice(8) }));
    if (id != null) cell.append(dishSvg(food(id)));
    cell.setAttribute('aria-label', `${longDate(day)}: ${id != null ? food(id).name : 'nothing recorded'}`);
    if (day === shown) cell.style.gridColumnStart = lead + 1;
    cells.push(cell);
  }
  $('calendar').replaceChildren(...cells);
}

function renderScores() {
  const m = state.model;
  const count = Object.keys(data.log).length;
  const ready = m && m.scored > 0;
  $('scores').hidden = $('scores-note').hidden = !ready;
  $('habits').replaceChildren();
  const needed = m?.needed ?? 19;
  if (!ready || m.meals < needed) {
    const left = Math.max(0, needed - count);
    $('verdict').textContent = left ? `Tuning starts at ${needed} recorded breakfasts. ${left} to go.` : 'Enough breakfasts are recorded. Tuning runs on GitHub after the next sync.';
  } else {
    const live = m.tuned ? m.loss.tuned : m.loss.original;
    $('verdict').textContent = (live < m.loss.guessing ? 'The forecast is beating a random guess. ' : 'The forecast is not beating a random guess yet. ')
      + (m.tuned ? `It is using settings tuned to your ${m.meals} breakfasts.` : 'It is using the original settings, because tuned ones have not done better.');
  }
  if (!ready) return;
  const rows = [['Random guess', 'guessing', false], ['Original settings', 'original', !m.tuned], ['Tuned settings', 'tuned', m.tuned]];
  $('scores').tBodies[0].replaceChildren(...rows.map(([name, key, live]) => {
    const head = el('th', { textContent: live ? `${name} (in use)` : name, scope: 'row' });
    return el('tr', { className: live ? 'live' : '' }, head, el('td', { textContent: `${Math.round(m.hits[key] * 100)}%` }), el('td', { textContent: m.loss[key].toFixed(2) }));
  }));
  if (m.tuned) {
    const p = m.params;
    const facts = [
      p.eta < 0 ? 'You tend to repeat what you just had.' : p.eta > 0 ? 'You tend to avoid what you just had.' : 'What you had yesterday makes little difference.',
      p.weekday > 0 && 'The day of the week matters.',
      p.half_life && `Recent weeks count more: a breakfast loses half its weight after ${p.half_life} days.`,
    ].filter(Boolean);
    $('habits').append(el('strong', { textContent: 'Settings that fit you best' }), el('ul', {}, ...facts.map((t) => el('li', { textContent: t }))));
  }
}

function renderMenu() {
  $('menu-list').replaceChildren(...data.menu.map((f) => el('li', { className: f.hidden ? 'off' : '' }, dishSvg(f), el('span', { textContent: f.name }),
    el('button', { textContent: f.hidden ? 'Put back' : 'Take off', ariaLabel: `${f.hidden ? 'Put back' : 'Take off'} ${f.name}`, onclick: () => change({ t: 'hide', id: f.id, hidden: !f.hidden }) }))));
}

function renderSync() {
  const n = state.ops.length;
  const waiting = `${n} ${n === 1 ? 'change' : 'changes'} waiting`;
  $('sync').textContent = !state.token ? 'Connect GitHub' : status === 'syncing' ? 'Syncing…' : status === 'offline' ? (n ? `Offline, ${waiting}` : 'Offline') : status ? 'Sync problem' : 'Synced';
  const box = $('github-status');
  const problem = status && !['syncing', 'offline'].includes(status);
  box.className = problem ? 'bad' : '';
  box.textContent = problem ? status
    : state.token ? `${status === 'offline' ? 'You are offline. ' : ''}Recording to ${state.repo}.${n ? ` ${waiting}.` : ''}`
    : `Each breakfast becomes a commit, and GitHub re-tunes the model after it.${n ? ` ${waiting} on this device.` : ''}`;
  $('connect').hidden = !!state.token;
  $('connected').hidden = !state.token;
}

// ---------- Actions ----------
function logMeal(day, id) {
  const before = data.log[day] ?? null;
  if (before === id) return;
  change({ t: 'meal', date: day, id });
  const when = day === today() ? 'today' : longDate(day);
  toast(`${id == null ? `Cleared ${when}` : `Recorded ${food(id).name} for ${when}`}${state.token ? '.' : ' on this device.'}`, () => change({ t: 'meal', date: day, id: before }));
}
function openDay(day) {
  const current = data.log[day];
  $('day-title').textContent = longDate(day);
  $('day-choices').replaceChildren(...data.menu.filter((f) => !f.hidden || f.id === current).map((f) => {
    const b = el('button', { onclick: () => { $('day-dialog').close(); logMeal(day, f.id); } }, dishSvg(f), f.name);
    b.setAttribute('aria-pressed', f.id === current);
    return b;
  }));
  $('day-clear').hidden = current == null;
  $('day-clear').onclick = () => { $('day-dialog').close(); logMeal(day, null); };
  $('day-dialog').showModal();
}
let toastTimer;
function toast(text, undo) {
  const [label, button] = $('toast').children;
  label.textContent = text;
  button.hidden = !undo;
  button.onclick = () => { $('toast').hidden = true; undo(); };
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('toast').hidden = true; }, 7000);
}
function moveMonth(n) {
  const [y, m] = shown.split('-').map(Number);
  shown = iso(new Date(y, m - 1 + n, 1));
  renderCalendar();
}

$('prev').onclick = () => moveMonth(-1);
$('next').onclick = () => moveMonth(1);
$('change').onclick = () => openDay(today());
$('edit-menu').onclick = () => $('menu-dialog').showModal();
$('sync').onclick = () => { $('repo').value = state.repo; renderSync(); $('github-dialog').showModal(); };
$('sync-now').onclick = () => sync();
document.querySelectorAll('[data-close]').forEach((b) => { b.onclick = () => b.closest('dialog').close(); });
$('add-food').onsubmit = (e) => {
  e.preventDefault();
  const name = $('food-name').value.trim();
  if (!name) return;
  const taken = data.menu.some((f) => f.name.toLowerCase() === name.toLowerCase());
  $('food-name').setCustomValidity(taken ? 'This dish is already on the menu.' : '');
  if (taken) return $('food-name').reportValidity();
  let id = Math.floor(Date.now() / 1000);
  while (data.menu.some((f) => f.id === id)) id++;
  change({ t: 'food', id, name });
  $('food-name').value = '';
};
$('food-name').oninput = () => $('food-name').setCustomValidity('');
$('connect').onsubmit = async (e) => {
  e.preventDefault();
  await running;
  state.repo = $('repo').value.trim();
  state.token = $('token').value.trim();
  await sync();
  if (status && status !== 'offline') { // keep the form open so it can be corrected
    const problem = status;
    state.token = ''; persist(); renderSync();
    $('github-status').textContent = problem;
    $('github-status').className = 'bad';
    return;
  }
  $('token').value = '';
  $('github-dialog').close();
  toast(`Connected to ${state.repo}.`);
};
$('disconnect').onclick = () => { state.token = ''; status = ''; persist(); renderSync(); };

let installPrompt;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installPrompt = e; $('install').hidden = false; });
addEventListener('appinstalled', () => { $('install').hidden = true; });
$('install').onclick = () => { installPrompt?.prompt(); $('install').hidden = true; };

addEventListener('online', () => sync());
document.addEventListener('visibilitychange', () => { if (!document.hidden) { render(); sync(); } });

data = apply(state.remote, state.ops);
render();
sync();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
