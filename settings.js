import { $, el, data, state, status, today, addDays, food, forecast, percent, params, autoParams, persist, sync, idle, toast, onRender, start, dayNumber } from './core.js';
import { replay } from './model.js';

const pct = (x) => `${Math.round(x * 100)}%`;
const radios = (name) => [...document.querySelectorAll(`input[name=${name}]`)];

function render() {
  const p = params();
  const auto = state.settings.mode !== 'manual';
  const m = state.model;
  const count = Object.keys(data.log).length;

  radios('mode').forEach((r) => { r.checked = (r.value === 'auto') === auto; });
  $('mode-note').textContent = !auto ? '手动设置只影响这台设备。选“自动优化”即可恢复。'
    : m?.tuned ? `正在使用根据 ${m.meals} 天记录优化的设置。移动任何一项就会改为手动。`
    : count < (m?.needed ?? 19) ? `记满 ${m?.needed ?? 19} 天后开始自动优化，还差 ${(m?.needed ?? 19) - count} 天。现在使用默认设置。`
    : '优化后没有比默认设置更准，所以仍使用默认设置。';

  radios('window').forEach((r) => { r.checked = r.value === String(p.window ?? ''); });
  const now = dayNumber(today());
  const used = Object.keys(data.log).filter((d) => p.window == null || now - dayNumber(d) < p.window).length;
  $('window-note').textContent = `共 ${count} 天记录，现在使用其中 ${used} 天。`;

  $('smooth').value = p.smooth * 100;
  $('smooth-out').textContent = `喜好 ${pct(1 - p.smooth)}，习惯 ${pct(p.smooth)}`;
  $('eta').value = p.eta * 100;
  $('eta-out').textContent = p.eta < 0 ? `加成 ${pct(-p.eta)}` : pct(p.eta);
  $('gamma').value = p.gamma * 100;
  $('gamma-out').textContent = pct(p.gamma);
  const effect = (gap) => { const x = Math.round(p.eta * p.gamma ** gap * 100); return x > 0 ? `降低 ${x}%` : x < 0 ? `提高 ${-x}%` : '不变'; };
  $('penalty-note').textContent = `昨天吃过的，今天的机会${effect(1)}；三天前吃过的${effect(3)}；一星期前吃过的${effect(7)}。`;
  $('weekday').value = p.weekday;
  $('weekday-out').textContent = p.weekday ? `同一天多算 ${p.weekday} 次` : '不考虑';

  const logged = data.log[today()] != null;
  const [a, b] = forecast(logged ? addDays(today(), 1) : today(), p);
  $('preview').textContent = !a ? '有记录之后，这里会显示预测结果。'
    : `${logged ? '明天' : '今天'}：${food(a.id).name} ${percent(a.p)}${b ? `，${food(b.id).name} ${percent(b.p)}` : ''}`;

  renderScores(p, auto);
  renderStorage();
}

function renderScores(p, auto) {
  const ids = data.menu.map((f) => f.id);
  const now = replay(ids, data.log, p);
  $('scores').hidden = now.n < 5;
  if (now.n < 5) {
    $('result').textContent = `至少需要 10 天记录才能检验，还差 ${Math.max(1, 10 - Object.keys(data.log).length)} 天。`;
    return;
  }
  $('result').textContent = `用这组设置重新预测过去 ${now.n} 天，每天只看之前的记录。`;
  const rows = [[auto ? '自动（使用中）' : '手动（使用中）', now, true]];
  if (!auto) rows.push(['自动', replay(ids, data.log, autoParams()), false]);
  rows.push(['只猜最常吃的', replay(ids, data.log, { smooth: 0, eta: 0, gamma: 0.5, window: null, weekday: 0 }), false]);
  $('scores').tBodies[0].replaceChildren(...rows.map(([name, s, live]) => el('tr', { className: live ? 'live' : '' },
    el('th', { scope: 'row', textContent: name }), el('td', { textContent: pct(s.first / s.n) }), el('td', { textContent: pct(s.top2 / s.n) }))));
}

function setManual(patch) {
  state.settings = { mode: 'manual', params: { ...params(), ...patch } };
  persist();
  render();
}
radios('mode').forEach((r) => { r.onchange = () => {
  if (r.value === 'manual') return setManual({});
  state.settings = { mode: 'auto', params: null };
  persist();
  render();
}; });
radios('window').forEach((r) => { r.onchange = () => setManual({ window: r.value ? +r.value : null }); });
for (const key of ['smooth', 'eta', 'gamma']) $(key).oninput = () => setManual({ [key]: +$(key).value / 100 });
$('weekday').oninput = () => setManual({ weekday: +$('weekday').value });

// ---------- Saving to GitHub (once per device, only for the owner) ----------
const problem = () => (status && !['syncing', 'offline'].includes(status) ? status : '');
const waiting = () => (state.ops.length ? `还有 ${state.ops.length} 项待同步。` : '');
function renderStorage() {
  $('storage').textContent = !state.token ? '现在只保存在这台设备。连接之后，每次记录都会自动存到 GitHub，并用来优化预测。不连接也能正常使用。'
    : problem() || `自动存到 GitHub 仓库 ${state.repo}。${waiting()}`;
  $('storage').className = state.token && problem() ? 'bad' : '';
  $('open-github').textContent = state.token ? '管理连接' : '连接 GitHub';
}
function renderSetup(message = '') {
  $('github-status').className = message ? 'bad' : '';
  $('github-status').textContent = message || (state.token ? `正在记录到 ${state.repo}。${waiting()}` : '每台设备只需设置一次。');
  $('connect').hidden = !!state.token;
  $('connected').hidden = !state.token;
}
function openGithub() {
  $('repo').value = state.repo;
  renderSetup(state.token ? problem() : '');
  $('github-dialog').showModal();
}
$('open-github').onclick = openGithub;
function openSetup() {
  if (location.hash !== '#setup') return;
  history.replaceState(null, '', location.pathname);
  openGithub();
}
$('connect').onsubmit = async (e) => {
  e.preventDefault();
  await idle();
  state.repo = $('repo').value.trim();
  state.token = $('token').value.trim();
  await sync();
  if (status) { // keep the form open so it can be corrected
    const message = status === 'offline' ? '连不上 GitHub，请检查网络后再试。' : status;
    state.token = '';
    persist();
    render();
    return renderSetup(message);
  }
  $('token').value = '';
  $('github-dialog').close();
  toast(`已连接 ${state.repo}`);
};
$('sync-now').onclick = async () => { await sync(); renderSetup(problem()); };
$('disconnect').onclick = () => { state.token = ''; persist(); renderSetup(); render(); };
addEventListener('hashchange', openSetup);

onRender(render);
start();
openSetup();
