import { $, el, data, today, addDays, iso, longDate, food, change, logMeal, newFood, matcher, onRender, start, dishSvg, dayNumber, toast } from './core.js';
import { findFood, searchFoods, norm, namesOf } from './names.js';

let shown = today().slice(0, 8) + '01'; // first day of the month on screen
let expanded; // month whose full list is open
const shortDate = (day) => new Date(day + 'T12:00:00').toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' });

function history() {
  const out = new Map();
  for (const [day, id] of Object.entries(data.log)) { // days are in order
    const x = out.get(id) ?? { n: 0 };
    out.set(id, { n: x.n + 1, last: day });
  }
  return out;
}

function render() {
  const eaten = history();
  const days = Object.keys(data.log).length;
  $('summary').textContent = days ? `已记录 ${days} 天，吃过 ${eaten.size} 种早餐。` : '还没有记录。';
  renderCalendar();
  renderFoods(eaten);
}

function renderCalendar() {
  const now = today();
  $('month').textContent = new Date(shown + 'T12:00:00').toLocaleDateString('zh-CN', { month: 'long', year: 'numeric' });
  $('next').disabled = shown.slice(0, 7) >= now.slice(0, 7);
  const cells = ['一', '二', '三', '四', '五', '六', '日'].map((d) => el('span', { textContent: d }));
  const rows = [];
  for (let day = shown; day.slice(0, 7) === shown.slice(0, 7); day = addDays(day, 1)) {
    const id = data.log[day];
    const cell = el('button', { className: 'day' + (day === now ? ' today' : ''), disabled: day > now, onclick: () => openDay(day) }, el('i', { textContent: +day.slice(8) }));
    cell.setAttribute('aria-label', `${longDate(day)}：${id != null ? food(id).name : '没有记录'}`);
    if (day === shown) cell.style.gridColumnStart = (dayNumber(shown) + 3) % 7 + 1; // Monday first
    if (id != null) {
      cell.append(dishSvg(food(id)));
      rows.unshift(el('button', { onclick: () => openDay(day) }, dishSvg(food(id)), el('span', { textContent: food(id).name }), el('time', { dateTime: day, textContent: longDate(day) })));
    }
    cells.push(cell);
  }
  $('calendar').replaceChildren(...cells);
  const all = rows.length <= 6 || expanded === shown;
  $('records').replaceChildren(...(all ? rows : rows.slice(0, 5)));
  if (!all) $('records').append(el('button', { className: 'add', textContent: `显示本月全部 ${rows.length} 条`, onclick: () => { expanded = shown; renderCalendar(); } }));
}

function renderFoods(eaten = history()) {
  const text = $('search').value.trim();
  const sorted = [...data.menu].sort((a, b) => (eaten.get(b.id)?.n ?? 0) - (eaten.get(a.id)?.n ?? 0));
  const found = searchFoods(sorted, text);
  $('names-note').textContent = text ? `找到 ${found.length} 种。` : `共 ${data.menu.length} 种，名称不重复。相近的早餐归为同一种。`;
  const n = norm(text);
  const rows = found.map((f) => {
    const x = eaten.get(f.id);
    const hit = n && !norm(f.name).includes(n) ? namesOf(f).find((a) => norm(a).includes(n)) : null;
    return el('button', { className: f.hidden ? 'off' : '', onclick: () => openFood(f.id) }, dishSvg(f),
      el('span', {}, f.name, el('small', { textContent: hit ? `包括${hit}` : f.local ?? '自己新增' })),
      el('em', { textContent: f.hidden ? '不推荐' : x ? `${x.n} 次` : '' }));
  });
  if (n && !findFood(data.menu, text)) {
    rows.push(el('button', { className: 'add', textContent: `新增“${text}”`, onclick: () => {
      change(...newFood(text).ops);
      $('search').value = '';
      renderFoods();
      toast(`已新增：${text}`);
    } }));
  }
  $('foods').replaceChildren(...rows);
}

let openedDay;
const drawMatch = matcher($('day-search'), $('day-plate'), $('day-actions'), {
  onPick: (id, ops) => { $('day-dialog').close(); logMeal(openedDay, id, ops); },
  onChange: () => drawDay(),
});
function drawDay() {
  if (drawMatch()) return;
  const id = data.log[openedDay];
  $('day-plate').replaceChildren(...(id == null ? [] : [el('div', { className: 'plate match' }, dishSvg(food(id)), el('span', { textContent: food(id).name }))]));
}
function openDay(day) {
  openedDay = day;
  const current = data.log[day];
  $('day-title').textContent = longDate(day);
  $('day-search').value = '';
  $('day-clear').hidden = current == null;
  $('day-clear').onclick = () => { $('day-dialog').close(); logMeal(day, null); };
  drawDay();
  $('day-dialog').showModal();
}

function openFood(id) {
  const f = food(id);
  const x = history().get(id);
  $('food-art').replaceChildren(dishSvg(f));
  $('food-title').textContent = f.name;
  $('food-local').textContent = f.local ?? '';
  $('food-facts').textContent = x ? `吃过 ${x.n} 次，最近一次是${shortDate(x.last)}。` : '还没有吃过的记录。';
  const others = (f.alias ?? []).filter((a) => /\p{Script=Han}/u.test(a));
  $('food-alias').textContent = others.length ? `也包括：${others.join('、')}` : '';
  const done = (fn) => () => { $('food-dialog').close(); fn(); };
  $('food-today').onclick = done(() => logMeal(today(), id));
  $('food-hide').textContent = f.hidden ? '恢复推荐' : '不再推荐';
  $('food-hide').onclick = done(() => change({ t: 'hide', id, hidden: !f.hidden }));
  $('food-remove').hidden = !!x || id < 1e6; // only dishes someone typed in and never recorded
  $('food-remove').onclick = done(() => change({ t: 'remove', id }));
  $('food-dialog').showModal();
}

function moveMonth(n) {
  const [y, m] = shown.split('-').map(Number);
  shown = iso(new Date(y, m - 1 + n, 1));
  renderCalendar();
}
$('prev').onclick = () => moveMonth(-1);
$('next').onclick = () => moveMonth(1);
$('search').oninput = () => renderFoods();

onRender(render);
start();
