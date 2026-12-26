import { $, el, data, state, today, addDays, food, forecast, percent, logMeal, matcher, onRender, start, dishSvg } from './core.js';

const goToSetup = () => { if (location.hash === '#setup') location.replace('settings.html#setup'); };
goToSetup();
addEventListener('hashchange', goToSetup);

let editing = false; // changing today's breakfast after recording it

function record(id, ops = []) {
  editing = false;
  $('food').value = '';
  $('food').blur();
  if (data.log[today()] === id) render(); else logMeal(today(), id, ops);
}
const drawMatch = matcher($('food'), $('plates'), $('actions'), { onPick: record, onChange: () => render() });

function plate(id, p, onclick) {
  const f = food(id);
  const node = el(onclick ? 'button' : 'div', { className: 'plate' }, dishSvg(f), el('b', { textContent: percent(p) }), el('span', { textContent: f.name }));
  if (onclick) { node.onclick = onclick; node.setAttribute('aria-label', `我吃了${f.name}，可能性 ${percent(p)}`); }
  return node;
}

function render() {
  const eaten = data.log[today()];
  const asking = eaten == null || editing;
  const top = forecast(asking ? today() : addDays(today(), 1)).slice(0, 2);
  const [first, second] = top;

  $('headline').textContent = !first ? '今天早餐吃了什么？' : `${asking ? '今天' : '明天'}可能吃\u200b${food(first.id).name}`;
  $('subline').textContent = !asking ? `今天吃了${food(eaten).name}。`
    : !first ? '记下第一顿，明天就开始预测。'
    : second ? `也可能吃${food(second.id).name}。吃了哪一个就点哪一个。` : '吃了就点一下。';
  $('change').hidden = asking;
  $('manual').hidden = !asking;
  document.querySelector('.manual label').textContent = first ? '都不是？输入你吃的早餐' : '输入你吃的早餐';

  if (asking && drawMatch()) return; // the typed dish takes over the plate
  if (top.length) {
    $('plates').replaceChildren(...top.map((x) => plate(x.id, x.p, asking ? () => record(x.id) : null)));
  } else {
    const blank = dishSvg({ id: 1, name: '？' });
    blank.innerHTML = '<circle cx="50" cy="50" r="48" fill="#fff"/><circle cx="50" cy="50" r="38" fill="#e9f0ec"/><circle cx="50" cy="50" r="43.500" fill="none" stroke="#c9341f" stroke-width="1.800"/>';
    $('plates').replaceChildren(el('div', { className: 'plate empty' }, blank));
  }
}
$('change').onclick = () => { editing = true; render(); $('food').focus(); };

onRender(render);
start();
