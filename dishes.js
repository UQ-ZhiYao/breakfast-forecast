// The breakfast catalogue: id, Chinese name, local name, other names, drawing.
// Drawings are seen from above on a 100x100 board, built from the parts below.
// After editing the names, run: node tools/build-menu.mjs

// ---------- Parts ----------
const c = (x, y, r, f, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${extra}/>`;
const e = (x, y, rx, ry, f, a = 0) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" transform="rotate(${a} ${x} ${y})"/>`;
const r = (x, y, w, h, f, a = 0, rx = 3) => `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="${rx}" fill="${f}" transform="rotate(${a} ${x} ${y})"/>`;
const p = (d, f, extra = '') => `<path d="${d}" fill="${f}" ${extra}/>`;
const l = (d, s, w = 2) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const at = (x, y, a, s, body) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">${body}</g>`;
const each = (list, fn) => list.map((v, i) => fn(...(Array.isArray(v) ? v : [v]), i)).join('');

const RED = '#c9341f', BLUE = '#2b5fa8', JADE = '#2f8f78', ORANGE = '#f08a2c', GREEN = '#3e9a4a', YOLK = '#f6a81c';
const plate = (a = '#fff', b = '#e9f0ec') => c(50, 50, 48, a) + c(50, 50, 38, b);
const ring = (s) => c(50, 50, 43.5, 'none', `stroke="${s}" stroke-width="1.8"`);
const rooster = plate() + ring(RED);
const steel = plate('#c3ccc9', '#dfe6e3');
const leafPlate = plate() + p('M10 46Q26 10 62 12q27 8 28 38-3 30-34 40Q20 88 10 46z', '#2e8b4e') + l('M13 47Q50 50 89 50M30 23l9 24M52 13l2 34M76 21l-5 27M26 76l12-28M54 88V50M80 74l-9-24', '#1f6b3a', 1.4);
const bowl = (rim, soup, inner = '#fff') => c(50, 50, 48, rim) + c(50, 50, 38.5, inner) + c(50, 50, 35, soup);
const steamer = c(50, 50, 48, '#a86a2c') + c(50, 50, 42.5, '#d9a35b') + c(50, 50, 39, '#efcf97') + l('M14 38h72M11 50h78M14 62h72M22 26h56M22 74h56', '#d3a666', 2);

const strands = (a, b, w = 3.4) => {
  let out = '';
  const gap = w < 2.5 ? 4 : w > 4.5 ? 9 : 6.5;
  for (let y = 26, i = 0; y <= 76; y += gap, i++) {
    const half = Math.sqrt(Math.max(0, 31 * 31 - (y - 50) ** 2)) * 0.9;
    const q = half / 2;
    const h = i % 2 ? 5 : -5;
    out += l(`M${50 - half} ${y}q${q / 2} ${h * 2} ${q} 0t${q} 0 ${q} 0 ${q} 0`, i % 2 ? b : a, w);
  }
  return out;
};
const soupNoodle = (rim, soup, a, b, w, top) => bowl(rim, soup) + strands(a, b, w) + top;
const dryNoodle = (base, bed, a, b, w, top) => base + c(50, 50, 31, bed) + strands(a, b, w) + top;
const mound = (x, y, s, f, dot = '#ddd9cc') => c(x, y, s, f) + each([[-.5, -.3], [0, -.6], [.45, -.2], [-.3, .3], [.2, .15], [.4, .5], [-.1, .6], [-.7, .1], [-.05, -.15]], (dx, dy, i) => l(`M${x + dx * s} ${y + dy * s}l${i % 2 ? 3 : 2} ${i % 3 - 1}`, dot, 1.6));

const halfEgg = (x, y, a = 20) => e(x, y, 8.5, 10.5, '#fff', a) + c(x, y + .5, 5, '#f6b21f');
const friedEgg = (x, y, s = 1) => at(x, y, 0, s, p('M-13-3q1-11 11-10 12-2 14 8 4 9-6 13-9 6-16 0-6-4-3-11z', '#fff') + c(0, -1, 5.5, YOLK) + c(-1.5, -2.5, 1.5, '#ffd77a'));
const prawn = (x, y, a = 0) => at(x, y, a, 1, l('M-7 3a7.500 7.500 0 1 1 9 5', '#f0744a', 5.5) + l('M-5.500-2l3 1.500M0-6v3M6-3l-3 2', '#ffd0b5', 1.5) + l('M2 8l4 3', '#d9502c', 3));
const ball = (x, y, s = 6) => c(x, y + 1, s, '#d9d3c0') + c(x, y, s, '#fffdf5');
const meat = (x, y, a = 0, f = '#a65f45', g = '#e8c0ae') => at(x, y, a, 1, r(0, 0, 15, 9, f, 0, 4) + l('M-4-1q4-2 8 0', g, 1.8));
const charsiu = (x, y, a = 0) => at(x, y, a, 1, r(0, 0, 14, 9, '#a3231c', 0, 3.5) + r(0, .5, 9, 5, '#dc7a60', 0, 2.5));
const chicken = (x, y, a = 0) => at(x, y, a, 1, r(0, 0, 17, 9, '#e0b27a', 0, 4) + r(0, 1.5, 15, 6, '#fbeed6', 0, 3));
const shreds = (x, y, f = '#f7e6c8', g = '#d8b98a') => l(`M${x - 8} ${y + 3}l12-6M${x - 6} ${y - 4}l13 4M${x - 3} ${y + 6}l11-5`, f, 3) + l(`M${x - 5} ${y}l10 2`, g, 2);
const greens = (x, y, a = 0) => at(x, y, a, 1, l('M-9 5q6-2 8-5', '#cfe8b0', 3) + p('M-2 1q3-10 12-9 1 10-12 9z', GREEN) + p('M-1 1q9-1 11 6-8 5-11-6z', '#2f7d3b'));
const onion = (...pts) => each(pts, (x, y) => c(x, y, 2.3, 'none', `stroke="${GREEN}" stroke-width="2"`));
const chili = (x, y, a = 0) => at(x, y, a, 1, l('M-5 0q5-4 10 0', RED, 3.2));
const lime = (x, y, a = 0) => at(x, y, a, 1, p('M-9 0a9 9 0 0 1 18 0z', '#7dbb3c') + l('M-6-1.500h12M0-1.500v-5M-1-1.500l-4-4M1-1.500l4-4', '#e6f3c8', 1.3));
const cucumber = (x, y, s = 6) => c(x, y, s, '#5c9b41') + c(x, y, s - 1.5, '#cfe8b0') + each([0, 1, 2, 3], (i) => c(x + Math.cos(i * 1.57) * 2, y + Math.sin(i * 1.57) * 2, .7, '#8fc46a'));
const nuts = (x, y) => each([[0, 0], [6, 3], [-1, 6]], (a, b) => e(x + a, y + b, 3, 2.1, '#a9632b', 25));
const fishes = (x, y) => l(`M${x - 6} ${y}l9-3M${x - 4} ${y + 4}l10-1M${x - 1} ${y + 8}l8-4`, '#8d7a5e', 2.4);
const sambal = (x, y, s = 1) => at(x, y, 0, s, p('M-9-4q9-6 17 2 3 9-5 11-11 1-13-6-1-4 1-7z', '#b3241a') + l('M-4-1q4-2 8 2', '#e8674d', 2));
const puff = (x, y, a = 0) => r(x, y, 11, 11, '#b8752a', a, 3) + r(x, y, 7.5, 7.5, '#e3a84f', a, 2);
const sprouts = (x, y) => l(`M${x - 7} ${y}q5-5 11-2M${x - 5} ${y + 4}q6-3 11 0M${x - 2} ${y - 4}q3-3 8-1`, '#f4f1e2', 2) + c(x + 5, y - 2, 1.5, '#e9cf6a') + c(x + 7, y + 4, 1.5, '#e9cf6a');
const cockles = (x, y) => each([[0, 0], [8, 3], [2, 7]], (a, b) => e(x + a, y + b, 4, 3, '#b5562f', 20) + c(x + a, y + b, 1.3, '#5b241a'));
const minced = (x, y, s = 1) => at(x, y, 0, s, each([[-6, -2], [0, -5], [6, -2], [-3, 3], [3, 3], [8, 4], [-8, 4], [0, 0]], (a, b, i) => c(a, b, 3.3, i % 2 ? '#8b5230' : '#a96a40')));
const dumpling = (x, y, a = 0, f = '#f7dfa9') => at(x, y, a, 1, p('M-9 4q-3-9 4-9 5-4 10 0 7 0 4 9-9 5-18 0z', f) + c(0, 1, 4, '#e7a98b') + l('M-6 3q2-5 5-6M6 3q-1-5-4-6', '#d3ae66', 1.4));
const curry = (x, y, s, f = '#d98a1a', g = '#f3b84a') => c(x, y, s + 3.5, '#f7faf9') + c(x, y, s, f) + l(`M${x - s * .6} ${y - 1}q${s * .35}-5 ${s * .65} 0t${s * .55} 0`, g, 2) + c(x - s * .2, y + s * .45, 1.8, RED);
const chutney = (x, y, s = 8) => curry(x, y, s, '#f4f0e0', '#d6d9b4');
const flat = (d, f, edge) => p(d, f, `stroke="${edge}" stroke-width="2.200" stroke-linejoin="round"`);
const spots = (f, ...pts) => each(pts, (x, y, s = 2.2) => c(x, y, s, f));
const bun = (x, y, s = 1, mark = '', f = '#fffefa') => at(x, y, 0, s, c(0, 1.5, 17, '#cbb492') + c(0, 0, 16.5, f) + mark);
const pleat = l('M0 0q-1-8 3-11M0 0q7-4 11-1M0 0q7 4 7 9M0 0q0 7-5 10M0 0q-7 4-11 1M0 0q-7-3-8-8', '#d5cdbd', 1.8) + c(0, 0, 2.4, RED);
const split = p('M-9 0q3-7 9-3 6-5 9 3-2 7-9 5-8 2-9-5z', '#a3231c') + l('M-4 0q4-2 8 1', '#dc7a60', 2);
const toast = (x, y, a, s, fill) => at(x, y, a, s, r(0, 0, 30, 30, '#8a4b22', 0, 6) + r(0, 0, 25, 25, '#e0a04f', 0, 4) + l('M-8-6h16M-8 0h16M-8 6h16', '#8a4b22', 2.4) + (fill ?? ''));
const wrapped = (a, b, w) => at(50, 50, a, 1, r(0, 0, 58, w, b, 0, 3) + l(`M-26-${w / 4}h52M-26 ${w / 4}h52`, '#1f6b3a', 1.2));
const board = (f = '#2e8b4e') => plate() + ring(JADE) + e(50, 50, 34, 30, f) + l('M17 50h66', '#1f6b3a', 1.4);
const porridge = (rim, f, top) => bowl(rim, f) + l('M24 44q6-3 11 0M61 38q6-3 11 0M30 66q6-3 11 0M58 70q6-3 9 0', '#fff', 2.4) + top;
const crullers = (x, y, a, s = 1) => at(x, y, a, s, r(0, -4.5, 46, 9, '#c47a2a', 0, 4.5) + r(0, 4.5, 46, 9, '#d99240', 0, 4.5) + l('M-19-5h36M-19 4h36', '#f0bd72', 2) + l('M-22 0h44', '#8f5216', 1.5));

const roti = p('M22 34q12-13 30-10 17 0 21 13 6 14-3 25-9 11-25 8-19 1-24-13-5-13 1-23z', '#e6ac57') +
  l('M30 38q11-9 23-5 12 3 11 14-2 13-16 13-14 0-17-9-1-7 4-9 8-4 13 2 3 6-3 7', '#b56d25', 2.6) + spots('#9a571b', [31, 58, 2.5], [64, 31], [68, 52, 2.7], [42, 28, 1.8]);
const square = (x, y, a, extra = '') => at(x, y, a, 1, r(0, 0, 42, 42, '#c98434', 0, 6) + r(0, 0, 38, 38, '#ecb964', 0, 5) + spots('#b56d25', [-11, -9, 2.6], [10, -11, 2], [-4, 5, 2.8], [12, 9, 2.4], [-13, 12, 2], [3, -3, 1.8]) + extra);
const crepe = (f = '#e5a94f', g = '#b87629') => p('M12 58Q40 18 88 34q-4 24-36 34-24 6-40-10z', f, `stroke="${g}" stroke-width="2"`) + l('M22 56Q46 30 80 38M28 60q22-16 48-16', g, 1.4);
const idli = (x, y) => c(x, y + 1.5, 13, '#cfc9b8') + c(x, y, 13, '#fffdf4') + spots('#e6e0cf', [x - 4, y - 3, 1.3], [x + 4, y + 2, 1.3], [x - 1, y + 5, 1.3], [x + 5, y - 5, 1.1]);
const donut = (x, y, s, f, g) => c(x, y, s, f) + c(x, y, s * .3, g) + l(`M${x - s * .6} ${y - s * .3}q${s * .3}-${s * .5} ${s * .8}-${s * .4}`, '#f0bd72', 2);
const slab = (x, y, a, w, h, bands) => at(x, y, a, 1, bands.map((f, i) => r(0, -h / 2 + (i + .5) * h / bands.length, w, h / bands.length + .6, f, 0, 1.5)).join(''));

// ---------- Catalogue ----------
export const CATALOG = [
  // Kopitiam: bread and eggs
  [0, '半生熟蛋&烤土司', 'Roti Bakar & Telur Separuh Masak', ['半生熟蛋', '生熟蛋', '烤吐司配蛋', 'half boiled egg', '咖椰吐司', 'Roti Bakar Kaya', 'kaya toast', '咖椰面包', '加央吐司', '烤面包', '蒸面包', 'Roti Kukus Kaya', 'steamed bread', 'roti steam', '西多士', 'Roti Goreng Telur', '法式吐司', 'french toast', 'roti telur bakar'], rooster + toast(37, 40, -14, 1.05, r(-1, 0, 10, 10, '#ffe48a', 0, 1.5)) + c(62, 62, 22, JADE) + c(62, 62, 18.5, '#fffdf4') + c(57, 58, 7.5, YOLK) + c(68, 66, 7, YOLK) + c(55, 56, 2, '#ffd77a') + c(66, 64, 1.9, '#ffd77a') + l('M58 70q3 3 7 4', '#4a2411', 2)],
  [13, '面包三明治', 'Roti & Sandwich', ['三明治', 'Sandwich', '三文治', 'sandwic', '甜面包', 'Roti Manis', '面包', 'bun', '菠萝包', 'roti', 'bread'], rooster + each([[38, 44, -8], [62, 58, 172]], (x, y, a) => at(x, y, a, 1, p('M-22 16L0-20 22 16z', '#e8c48a', 'stroke="#b9793a" stroke-width="3" stroke-linejoin="round"') + l('M-19 13h38', '#5fae4c', 4) + l('M-17 17h34', RED, 3)))],
  [14, '煎蛋香肠', 'Telur & Sosej', ['荷包蛋香肠', '煎蛋', 'fried egg', 'american breakfast', '火腿蛋', '香肠'], plate('#fff', '#eef2f0') + friedEgg(38, 42, 1.35) + friedEgg(60, 36, 1.1) + at(56, 68, -14, 1, r(0, -5, 38, 9, '#b5472c', 0, 4.5) + r(2, 6, 38, 9, '#c95a38', 0, 4.5) + l('M-12-7l3 4M-2-7l3 4M8-7l3 4M-10 4l3 4M2 4l3 4M12 4l3 4', '#7d2a18', 1.6))],
  [15, '麦片粥', 'Oat', ['燕麦', '麦片', 'oatmeal', 'oats', '早餐谷物', 'cereal'], porridge(BLUE, '#ead9b8', c(38, 42, 7, '#f7e08a') + c(48, 36, 7, '#f7e08a') + c(38, 42, 2, '#cfa94a') + c(48, 36, 2, '#cfa94a') + spots('#3f4c8c', [60, 56, 4], [68, 50, 4], [62, 66, 4]) + nuts(42, 60))],

  // Mamak and Indian
  [1, '印度煎饼', 'Roti Canai', ['印度煎饼（Roti Canai）', '印度飞饼', '拉茶煎饼', 'roti kosong', 'roti prata', '鸡蛋煎饼', 'Roti Telur', '印度蛋煎饼', 'egg roti', '洪水煎饼', 'Roti Banjir', 'roti sarang burung', '泡咖喱煎饼', '香蕉煎饼', 'Roti Pisang', 'banana roti', '沙丁鱼煎饼', 'Roti Sardin', 'sardine roti', '薄脆煎饼', 'Roti Tisu', 'roti tissue', '飞天煎饼', '肉碎煎饼', 'Murtabak', 'murtabak ayam', 'martabak', '恰巴提', 'Chapati', 'chapatti', '印度全麦饼', '查巴提', '布里', 'Poori', 'puri', '印度炸饼', '炸puri', '馕', 'Naan', '印度烤饼', 'nan', 'garlic naan', 'cheese naan'], steel + roti + curry(69, 70, 13)],
  [26, '多赛', 'Tosai', ['dosa', 'thosai', '印度米饼', '多萨', '马沙拉多赛', 'Masala Tosai', 'masala dosa', 'masala thosai', '拉瓦多赛', 'Rava Tosai', 'rava dosa', '粗麦多赛', '阿帮', 'Appam', 'apom', '印度薄饼', 'apom manis'], leafPlate + crepe() + curry(34, 76, 7) + chutney(56, 79, 7) + curry(76, 70, 7, '#c33c22', '#e87a55')],
  [29, '印度米糕', 'Idli & Putu Mayam', ['蒸米糕', 'Idli', 'idly', '印度蒸米饼', '炸豆饼', 'Vadai', 'vada', 'wadai', '印度炸豆饼', 'masala vadai', '米丝糕', 'Putu Mayam', 'idiyappam', 'string hoppers', '印度米丝', '竹筒米糕', 'Puttu', 'putu', '普图', '乌布马', 'Upma', 'uppuma', '粗麦粥'], leafPlate + idli(36, 36) + idli(63, 34) + idli(50, 56) + curry(28, 70, 7) + chutney(72, 70, 7)],

  // Malay rice
  [3, '椰浆饭', 'Nasi Lemak', ['nasi lemak bungkus', '椰浆饭包', '椰浆饭加炸鸡', 'Nasi Lemak Ayam Goreng', '椰浆饭炸鸡', 'nasi lemak ayam'], leafPlate + mound(46, 46, 18, '#fffefa') + sambal(67, 33) + halfEgg(70, 58) + cucumber(30, 66) + cucumber(40, 73) + nuts(53, 73) + fishes(31, 27)],
  [41, '蓝花饭', 'Nasi Kerabu', ['兰花饭', 'blue rice', '香草饭'], leafPlate + mound(46, 50, 20, '#5b7fd1', '#c4d3f5') + halfEgg(70, 36) + sprouts(32, 28) + greens(74, 62, 10) + l('M52 78q10-2 15-8M46 74q10 0 14-5', '#7a4a8f', 3) + p('M54 18q8-3 11 3-3 7-10 5z', '#c94f7c') + nuts(28, 68)],
  [42, '金枪鱼饭', 'Nasi Dagang', ['吉兰丹鱼饭', '登嘉楼鱼饭', '伴饭'], leafPlate + mound(40, 46, 19, '#f0d9c4', '#b58464') + e(66, 56, 16, 11, '#c8701a', -20) + e(65, 54, 12, 6.5, '#8d6a56', -20) + l('M57 57l15-6', '#d9b9a4', 1.8) + spots('#fff3cf', [56, 67, 2], [76, 48, 2]) + r(62, 30, 13, 8, '#e88a2a', 15, 2) + cucumber(38, 74)],
  [43, '马来杂饭', 'Nasi Berlauk', ['吉兰丹配菜饭', '早市配菜饭', '香蕉叶包饭', 'Nasi Tumpang', 'nasi bungkus', '锥形饭包'], leafPlate + mound(38, 42, 18, '#fffefa') + e(66, 40, 13, 11, '#c8701a') + meat(66, 39, 20, '#8b4a24', '#d89a62') + sambal(60, 66, .9) + greens(36, 72, 10) + fishes(74, 58)],
  [45, '糯米饭', 'Pulut', ['黄姜糯米饭', 'Pulut Kunyit', 'nasi kunyit', '黄姜饭', '满月饭', '蒸糯米饭配椰丝', 'Pulut Kelapa', 'pulut ikan masin', '椰丝糯米饭', '咸鱼糯米饭'], leafPlate + mound(40, 44, 20, '#f7c92e', '#d99a12') + e(66, 60, 15, 12, '#8b4a1c') + meat(63, 58, 10, '#6d3616', '#b8783f') + meat(70, 65, -20, '#6d3616', '#b8783f') + chili(40, 30, 10)],
  [46, '马来炒饭', 'Nasi Goreng', ['炒饭', 'nasi goreng kampung', '甘榜炒饭', 'fried rice'], plate(ORANGE, '#ffe9cf') + mound(46, 50, 25, '#e8a24a', '#b86a1c') + friedEgg(52, 42, 1.1) + spots(GREEN, [32, 50, 2.4], [38, 64, 2.4], [58, 66, 2.4]) + spots(RED, [36, 40, 2.2], [48, 68, 2.2], [66, 54, 2.2]) + cucumber(76, 66, 6) + cucumber(70, 76, 6) + fishes(30, 74)],
  [47, '马来糕饭', 'Lontong', ['龙东', '椰汁蔬菜米糕', 'nasi impit'], bowl('#e59a1a', '#f3c548') + each([[36, 38, 10], [52, 32, -12], [34, 56, -8]], (x, y, a) => r(x, y, 14, 14, '#dfe6cf', a, 2) + r(x, y - 1, 12, 11, '#fbfdf2', a, 2)) + puff(66, 46) + halfEgg(54, 56, 40) + l('M40 72q8-6 18 0M58 70l12-6', GREEN, 3.4) + sambal(68, 64, .6)],
  [50, '鸡饭', 'Nasi Ayam', ['海南鸡饭', 'chicken rice'], rooster + mound(36, 42, 17, '#f7e6b4', '#d3b565') + chicken(62, 42, -15) + chicken(66, 52, -15) + chicken(60, 61, -15) + cucumber(38, 70) + cucumber(48, 74) + curry(76, 74, 6, '#d8431f', '#f07a4a')],

  // Malay noodles, soups and porridge
  [4, '马来炒面', 'Mee Goreng', ['炒面', 'fried noodle', '印度炒面', 'Mee Goreng Mamak', '嘛嘛档炒面', 'mamak mee goreng', '炒快熟面', 'Maggi Goreng', '美极炒面', 'maggi', '快熟面', '泡面', 'instant noodle', '斗亚兰炒面', 'Tuaran Mee', '沙巴炒面'], dryNoodle(plate(ORANGE, '#ffe9cf'), '#c8641b', '#f0a236', '#e08a22', 3.6, l('M34 38l9-4M62 70l8-6M29 58l7 4', GREEN, 3.4) + chili(54, 42, 20) + chili(46, 67, 10) + chili(68, 50, 45) + lime(73, 32, 45))],
  [51, '炒米粉', 'Bihun Goreng', ['经济米粉', '经济炒面', '经济面', 'economy beehoon'], dryNoodle(plate(ORANGE, '#ffe9cf'), '#d9a868', '#fbe7c0', '#eed09a', 1.8, sprouts(38, 40) + greens(62, 38, 0) + l('M38 60l12 3M54 56l11 4', '#f3c63c', 3.4) + chili(46, 72, 0) + chili(30, 52, 60))],
  [53, '马来卤面', 'Mee Rebus', ['番薯卤面'], soupNoodle('#e59a1a', '#c8741a', '#f7d35e', '#eec045', 3.6, halfEgg(60, 38) + puff(36, 42, 15) + lime(70, 60, 60) + onion([46, 64], [54, 70], [40, 58]) + chili(44, 32, 10))],
  [54, '索多', 'Soto', ['索多面', 'Mee Soto', '马来鸡汤面', 'bihun soto', '索多鸡汤饭团', 'Soto Ayam', 'nasi impit soto', '马来鸡汤'], soupNoodle(JADE, '#e0b34a', '#fbe08a', '#f1cd66', 3.4, shreds(42, 40) + shreds(56, 48) + e(62, 66, 8, 6, '#b8702a', 15) + onion([34, 58], [44, 66], [66, 40]) + l('M50 30l6 2M58 30l4 3', '#8f5216', 2.4))],
  [56, '暹罗米粉', 'Mee Siam', ['米暹', '炒米暹'], dryNoodle(plate(ORANGE, '#ffe9cf'), '#c9502c', '#f08d62', '#e27449', 1.8, l('M38 38l13 3M42 32l12 5', '#f3c63c', 3.2) + prawn(62, 58, 20) + puff(38, 62) + l('M56 34l3 8M61 35l1 8', GREEN, 2.4) + lime(73, 74, 160))],

  // Laksa
  [60, '叻沙', 'Laksa', ['亚参叻沙', 'Asam Laksa', 'assam laksa', '槟城叻沙', 'penang laksa', '砂拉越叻沙', 'Sarawak Laksa', '古晋叻沙', 'laksa sarawak', '柔佛叻沙', 'Laksa Johor', '叻沙粉卷', 'Laksam', 'laksang', '登嘉楼叻沙'], soupNoodle('#7c3f8c', '#8b4a2a', '#fbf4e4', '#eadcc3', 4, minced(42, 42) + cucumber(62, 38, 5) + each([[60, 58], [68, 54]], (x, y) => c(x, y, 4.5, 'none', 'stroke="#c94f7c" stroke-width="2"')) + r(46, 64, 11, 7, '#f3c63c', 15, 2) + greens(34, 60, 0) + chili(54, 72, 0))],
  [61, '咖喱面', 'Curry Mee', ['咖喱叻沙', 'laksa lemak', 'curry laksa', 'curry noodle', '喀喱面'], soupNoodle(RED, '#dc6a1c', '#f9d768', '#f0c44a', 3.4, puff(36, 38) + puff(64, 60, 20) + prawn(60, 36) + cockles(36, 58) + sprouts(48, 50) + greens(50, 70, 0))],

  // Chinese noodles
  [5, '面汤', 'Mee Sup', ['清汤面', '汤面', 'noodle soup', 'mi sup', '粿条汤', 'Kuey Teow Soup', 'koay teow th’ng', '河粉汤', 'kway teow soup', '鱼丸面', 'Fishball Noodles', 'fish ball noodle', '鱼蛋粉', '西刀鱼丸', 'mee bebola ikan', '怡保鸡丝河粉', 'Kai Si Hor Fun', 'ipoh hor fun', '鸡丝河粉', 'kuey teow ipoh', '鸭腿面线', 'Duck Mee Sua', '鸭肉面', '药材鸭面线', 'mee sua', '面线', '红酒鸡面线', '福州面线', '斗湖鱼面', 'Mee Ikan Tawau', '鱼面', 'fish noodle', '沙巴鱼面'], soupNoodle(BLUE, '#e9c98c', '#fff6dc', '#f6e6bd', 3.4, c(50, 50, 43, 'none', 'stroke="#fff" stroke-width="1.600" stroke-dasharray="5 4"') + halfEgg(62, 36, 30) + meat(37, 36, -20) + onion([70, 56], [63, 68], [39, 70], [50, 28]))],
  [70, '云吞面', 'Wantan Mee', ['干捞云吞面', 'wonton mee', 'wantan noodle', '叉烧云吞面'], dryNoodle(rooster, '#5a3318', '#e6b455', '#c98f38', 2.6, charsiu(38, 36, -15) + charsiu(46, 44, -15) + dumpling(64, 42, 10) + dumpling(62, 62, -10) + greens(38, 64, -10))],
  [71, '板面', 'Pan Mee', ['手工面', '面粉粿', '辣椒板面', 'chilli pan mee'], soupNoodle('#5b2f1e', '#e6cf9c', '#fffaf0', '#efe3c8', 5.6, minced(42, 40) + fishes(62, 38) + greens(36, 62) + c(64, 60, 8, '#fff') + c(64, 60, 4.6, YOLK) + p('M46 68q6-5 12 0-5 6-12 0z', '#3b2a1c'))],
  [73, '炒粿条', 'Char Kuey Teow', ['char koay teow', '炒贵刁', 'ckt', '炒河粉', '马来炒粿条', 'Kuey Teow Goreng', 'kuetiau goreng', '马来粿条', 'char kuetiau basah'], dryNoodle(leafPlate, '#4a2a18', '#a86a42', '#8b5230', 5.6, prawn(38, 38) + prawn(62, 42, 30) + cockles(44, 60) + sprouts(62, 62) + l('M50 28l3 9M70 52l-6 4M32 54l6 5', GREEN, 3) + r(52, 48, 9, 6, '#f3c63c', 20, 2))],
  [74, '福建虾面', 'Har Mee', ['虾面', 'prawn mee', 'hokkien mee penang', '槟城福建面', 'mee udang'], soupNoodle(RED, '#c4471c', '#f9d768', '#f0c44a', 3.4, prawn(38, 38) + prawn(52, 34, 15) + halfEgg(66, 48) + meat(40, 60, 10, '#d8a58a', '#fbe3d6') + greens(58, 66) + l('M48 50l5 2M54 48l4 2', '#7a3f14', 2.4))],
  [75, '福建炒面', 'Hokkien Mee', ['kl hokkien mee', '黑酱福建面', '大碌面'], dryNoodle(rooster, '#2e1a10', '#6d4324', '#54321a', 5, prawn(38, 40) + greens(62, 38) + meat(60, 62, -10, '#8b5230', '#c99a78') + spots('#e6c188', [44, 60, 2.6], [50, 48, 2.6], [36, 56, 2.4]))],
  [76, '猪肉粉', 'Pork Noodles', ['猪肉丸粉', 'pork noodle', '生肉面', '沙巴生肉面', 'sang nyuk mee'], soupNoodle(JADE, '#e2cfa3', '#fffaf0', '#eee2c6', 2, minced(40, 40) + meat(60, 38, 15, '#cf9a86', '#f4ddd3') + meat(64, 50, 15, '#8a4a40', '#c08a80') + ball(42, 60) + greens(60, 66) + onion([50, 50], [34, 52]))],
  [77, '牛肉面', 'Mee Daging / Beef Noodles', ['牛腩面', 'beef noodle', 'mee sup daging', '牛丸粉'], soupNoodle('#5b2f1e', '#a86a32', '#fbf0d8', '#ead9b4', 3.2, meat(40, 38, -15, '#7a3f28', '#b98068') + meat(52, 44, -15, '#7a3f28', '#b98068') + c(62, 60, 6.5, '#8d6a56') + c(50, 64, 6.5, '#8d6a56') + greens(36, 60) + onion([66, 44], [58, 34]))],
  [79, '鱼头米粉', 'Fish Head Bihun', ['鱼片米粉', 'fish head noodle', 'mihun kepala ikan', '鱼头炉'], soupNoodle(JADE, '#f6ecd2', '#fff', '#e6e0d0', 1.8, r(38, 40, 18, 11, '#d99240', -15, 4) + r(38, 40, 13, 6, '#f0bd72', -15, 3) + r(60, 44, 18, 11, '#d99240', 12, 4) + r(60, 44, 13, 6, '#f0bd72', 12, 3) + c(42, 62, 6.5, '#d8402a') + c(42, 62, 3, '#f08a70') + greens(62, 64))],
  [80, '老鼠粉', 'Lou Shi Fun', ['银针粉', '瓦煲老鼠粉', 'loh shee fun', 'rat noodle'], c(50, 50, 48, '#3a2a22') + c(50, 50, 40, '#6a4a38') + c(50, 50, 36, '#4a2a18') + each([[34, 38, 20], [46, 32, -15], [60, 36, 30], [30, 52, -30], [44, 48, 10], [58, 50, -20], [70, 50, 40], [38, 64, 25], [52, 64, -10], [64, 66, 15], [50, 76, 0]], (x, y, a) => r(x, y, 15, 4.6, '#f7ecd8', a, 2.3)) + minced(42, 42) + c(58, 56, 9, '#fff') + c(58, 56, 5.5, YOLK) + onion([36, 58], [64, 40])],
  [81, '干捞面', 'Mee Kolok / Hakka Mee', ['客家面', 'Hakka Mee', '大埔面', '肉碎面', '哥罗面', 'Mee Kolok', 'kolo mee', '干盘面', '古晋哥罗面', 'kolok mee'], dryNoodle(rooster, '#e6cf9c', '#fbeaba', '#eed79a', 3, minced(46, 44, 1.5) + greens(62, 64, 10) + onion([36, 60], [52, 64], [60, 36]))],
  [85, '卤面', 'Lor Mee', ['福建卤面'], soupNoodle(RED, '#6a3d1c', '#f3cf72', '#e6bb52', 5, meat(40, 38, -10, '#8b4a24', '#d89a62') + halfEgg(62, 42) + r(42, 60, 13, 8, '#c98434', 15, 2) + greens(60, 66) + l('M30 48q10-6 18 0t18 4', '#a8703a', 2.4))],

  // Dim sum, buns and rice rolls
  [2, '点心 - 包子', 'Dim Sum & Pau', ['点心', '包子', 'dim sum', 'pau', '包点', '叉烧包', 'Char Siu Pau', 'char siew bao', 'bbq pork bun', '大包', 'Tai Pau', '大肉包', '生肉包', 'big bun', 'pau besar', 'pau ayam', '豆沙包', 'Pau Kacang', '红豆包', 'red bean bun', '莲蓉包', '咖椰包', 'pau kaya', '流沙包', 'Pau Telur Masin', '奶黄包', 'salted egg bun', 'custard bun', '馒头', 'Mantou', 'mantau', '花卷', 'steamed bun', '烧卖', 'Siu Mai', 'shumai', 'siew mai', '虾饺', 'Har Gow', '水晶虾饺', 'prawn dumpling', 'har gau', '糯米鸡', 'Lo Mai Gai', 'lor mai kai', '荷叶饭', 'glutinous rice chicken'], steamer + bun(50, 31, 1, pleat) + bun(32, 61, 1, pleat) + bun(68, 61, 1, pleat)],
  [98, '猪肠粉', 'Chee Cheong Fun', ['肠粉', 'ccf', '怡保猪肠粉', '槟城猪肠粉'], rooster + each([34, 46, 58, 70], (y) => r(50, y, 48, 10, '#d9d3c0', -6, 5) + r(50, y - 1, 48, 9, '#fffefa', -6, 4.5)) + p('M34 30q14-8 28 2 10 8 4 22 0 16-14 20-10-2-8-16-14-6-10-28z', '#8b2f1c', 'opacity=".9"') + spots('#f7e6b4', [44, 38, 1.5], [54, 36, 1.5], [50, 46, 1.5], [58, 50, 1.5], [52, 60, 1.5], [46, 32, 1.5], [54, 68, 1.5])],
  [99, '酿豆腐', 'Yong Tau Foo', ['yong tau fu', '酿料', 'ytf', '安邦酿豆腐'], bowl(BLUE, '#ecd9a8') + r(38, 38, 17, 15, '#fffdf4', -10, 3) + e(38, 38, 5.5, 4, '#e7a98b') + e(62, 38, 11, 6, '#4f9a45', 25) + e(62, 38, 6.5, 2.8, '#f3d9c8', 25) + chiliStuffed(40, 60) + puff(62, 60, 12) + ball(50, 50, 5.5)],

  // Chinese rice, porridge and stews
  [100, '粥', 'Bubur', ['白粥', 'Bubur Putih', 'plain porridge', '潮州粥', 'congee', 'teochew porridge', '鸡肉粥', 'Bubur Ayam', '鸡粥', 'chicken porridge', 'bubur nasi', '斋戒月香料粥', 'Bubur Lambuk', '兰卜粥', '绿豆粥', 'Bubur Kacang Hijau', '绿豆汤', 'bubur kacang', '绿豆椰浆粥', '皮蛋瘦肉粥', 'Bubur Telur Pitan', 'century egg porridge', '瘦肉粥', '猪肉粥', '猪杂粥', 'pork porridge', '鱼片粥', 'Bubur Ikan', 'fish porridge', '鱼粥'], porridge(BLUE, '#fffdf4', '') + l('M42 30q8 4 16 0', '#ece5d2', 3) + at(74, 74, 0, 1, c(0, 0, 14, '#fff') + c(0, 0, 11, '#e9f0ec') + halfEgg(-3, -1, 30) + p('M4 2q5-3 6 2-3 4-6-2z', '#6d7a2c'))],
  [103, '肉骨茶', 'Bak Kut Teh', ['bkt', '巴生肉骨茶'], c(50, 50, 48, '#3a2a22') + c(50, 50, 40, '#6a4a38') + c(50, 50, 36, '#4a2412') + at(42, 42, -20, 1, r(0, 0, 26, 14, '#8b4a2c', 0, 5) + l('M-6-3h12', '#c08a60', 2.4) + c(14, 0, 4.5, '#f4ead6')) + at(60, 56, 25, 1, r(0, 0, 26, 14, '#94502f', 0, 5) + l('M-6-3h12', '#c08a60', 2.4) + c(-14, 0, 4.5, '#f4ead6')) + e(40, 64, 7, 6, '#fff6e0') + l('M37 64h6M40 61v6', '#d9c9a0', 1.3) + puff(62, 36, 10) + spots(RED, [50, 70, 2.2], [32, 54, 2.2], [52, 30, 2.2])],
  [104, '客家擂茶', 'Lei Cha', ['擂茶饭', 'thunder tea rice', 'lui cha'], c(50, 50, 48, JADE) + c(50, 50, 40, '#fff') + c(50, 50, 38, '#fffef6') + each(['#3e9a4a', '#a9632b', '#e8d9a8', '#7dbb3c', '#e06a2c', '#2f6b34'], (f, i) => { const a = i * Math.PI / 3, b = a + Math.PI / 3; return p(`M50 50L${50 + 37 * Math.cos(a)} ${50 + 37 * Math.sin(a)}A37 37 0 0 1 ${50 + 37 * Math.cos(b)} ${50 + 37 * Math.sin(b)}z`, f, 'stroke="#fffef6" stroke-width="2"'); }) + c(50, 50, 15, '#fff') + c(50, 50, 12.5, '#8fb36a') + l('M43 50q4-4 7 0t7 0', '#c4dba6', 2)],

  // Fried and savoury Chinese snacks
  [105, '油条', 'Cakoi', ['油炸鬼', 'yau char kwai', 'char kway', '油炸桧', '咸煎饼', 'Ham Chim Peng', '马蹄酥', '豆沙煎饼', 'hum jin pang'], rooster + crullers(48, 38, -24, 1.25) + crullers(54, 62, -24, 1.25)],
  [111, '粽子', 'Bak Chang', ['肉粽', 'zongzi', '娘惹粽', 'nyonya chang', 'rice dumpling'], rooster + p('M46 12L80 66 14 66z', '#5d7a35', 'stroke="#445c24" stroke-width="2" stroke-linejoin="round"') + l('M46 14L36 65M46 14l14 51M22 54l48-6', '#445c24', 1.5) + l('M30 40l34 4M34 32l24 6', '#e8d9a8', 2) + mound(64, 66, 17, '#d9a86a', '#8b5a26') + meat(62, 62, 10) + c(70, 70, 4.5, YOLK)],
  [112, '薄饼', 'Popiah', ['popia', '润饼', 'popiah basah'], rooster + each([[50, 36, -8], [50, 60, -8]], (x, y, a) => at(x, y, a, 1, r(0, 0, 54, 17, '#d9b98a', 0, 8) + r(0, -1, 53, 15, '#fbeed6', 0, 7.5) + l('M-14-8v15M4-8v15M18-7v14', '#d9b98a', 1.6) + p('M20-8q8 0 8 8t-8 8z', '#e8a24a') + spots(GREEN, [23, -3, 1.6]) + spots('#fff', [24, 3, 1.6]) + l('M-20-3h38', '#8b2f1c', 2.4)))],
  [113, '豆腐花', 'Tau Foo Fah', ['tau fu fa', '豆花', 'soya beancurd', '豆浆'], bowl(JADE, '#c98434') + p('M22 48q6-20 28-20t28 20q0 24-28 26-26-2-28-26z', '#fffdf4') + l('M30 44q9-7 18 0t22-2M32 56q9-7 18 0t18-2', '#ece3cb', 2.6) + p('M44 62q14-6 26 2-8 10-20 10-6-4-6-12z', '#a5641d', 'opacity=".75"')],
  [114, '罗惹', 'Rojak', ['印度罗惹', 'rojak buah', 'pasembur', '巴生罗惹'], plate(ORANGE, '#ffe9cf') + r(38, 38, 13, 11, '#f7d35e', 15, 3) + r(54, 36, 13, 10, '#cfe8b0', -10, 3) + puff(64, 48, 10) + r(36, 54, 13, 11, '#e88a2a', -15, 3) + cucumber(50, 52, 7) + r(62, 64, 13, 10, '#f7d35e', 20, 3) + r(44, 68, 12, 10, '#c98434', 0, 3) + p('M34 44q10-6 16 2t18 4q0 12-12 12T40 70q-10-10-6-26z', '#4a1f12', 'opacity=".72"') + spots('#f0cd8d', [42, 50, 1.8], [52, 56, 1.8], [58, 52, 1.8], [46, 62, 1.8], [40, 58, 1.6])],

  // Kuih: every kind counts as one dish
  [120, '糕点', 'Kuih', ['咖喱角', 'Karipap', 'curry puff', 'epok-epok', '咖喱卜', '烤糯米卷', 'Pulut Panggang', '烤糯米', 'rempah udang', '煎堆', 'Kuih Bom', '芝麻球', 'jian dui', 'sesame ball', '炒萝卜糕', 'Char Kuih Kak', '菜头粿', 'chai tow kway', 'carrot cake', 'fried radish cake', '炒粿角', '萝卜糕', '芋头糕', 'Kuih Keladi', '芋头粿', 'yam cake', 'or kueh', '芋糕', '水粿', 'Chwee Kueh', 'chwee kuih', '水粄', '碗仔粿', '碗糕', '炸香蕉', 'Pisang Goreng', 'goreng pisang', '炸芭蕉', 'cekodok pisang', '香蕉球', 'banana fritter', '炸虾饼', 'Cucur Udang', 'cucur', '虾饼', 'prawn fritter', 'cokodok', 'jemput-jemput', '娘惹糕', 'Kuih Lapis', '九层糕', 'nyonya kuih', '千层糕', 'kuih talam', '娘惹糕点', '蓝花糯米糕', 'Pulut Tai Tai', 'pulut tekan', '加央糯米糕', '蓝糯米糕', '香兰糯米糕', 'Seri Muka', 'kuih seri muka', 'kuih salat', '香兰糕', 'putri salat', '椰糖糯米丸', 'Onde-Onde', 'ondeh ondeh', 'buah melaka', '椰丝球', '椰糖丸子', '椰丝卷', 'Kuih Ketayap', 'kuih dadar', 'kuih gulung', '香兰椰丝卷', 'kuih tayap', '红龟粿', 'Ang Ku Kuih', 'ang koo kueh', '红龟糕', 'kuih angku', '木薯糕', 'Kuih Bingka', 'kuih bingka ubi', '烤木薯糕', 'bengka', 'bingka ubi', '发糕', 'Apam', 'huat kueh', '阿邦糕', 'apam gula hangus', '蒸发糕', '曼煎粿', 'Apam Balik', 'apom balik', '曼煎糕', '花生煎饼', 'peanut pancake', 'ban chang kuih', '面煎粿', '网状煎饼', 'Roti Jala', 'roti kirai', '网饼', 'net crepe', '椰香煎饼', 'Lempeng Kelapa', 'lempeng', '椰丝煎饼', 'pancake', '松饼', '班戟', '马来甜甜圈', 'Kuih Keria', '番薯甜甜圈', 'donat', '甜甜圈', 'donut', '蒸木薯番薯', 'Ubi Rebus', 'ubi kayu', '木薯', '番薯', 'keledek', 'sweet potato', '沙巴UFO糕', 'Kuih Pinjaram', 'kuih cincin', 'penyaram', 'ufo糕', '沙巴糕点'], leafPlate + slab(34, 36, -10, 20, 24, ['#e87a9a', '#fff', '#e87a9a', '#fff', '#d8431f']) + each([[58, 28], [72, 40]], (x, y) => c(x, y, 9.5, '#3f8f3a') + c(x, y, 8, '#6cb85a') + l(`M${x - 5} ${y - 2}l4-2M${x + 1} ${y - 5}l4 2M${x - 2} ${y + 4}l4 1`, '#fff', 1.8)) + at(38, 66, -12, .78, p('M-24 8Q-22-18 0-18T24 8Q0 16-24 8z', '#c47a2a') + p('M-19 5Q-17-14 0-14T19 5Q0 11-19 5z', '#e8a94f') + l('M-22 7l4-3M-22-1l5 0M-17-10l4 4M-8-16l2 5M2-17l0 5M11-14l-2 5M18-8l-4 3M23 0l-5 1M22 7l-4-2', '#8f5216', 1.7)) + at(68, 64, 14, 1, e(0, 0, 13, 11, '#a3231c') + e(0, -.5, 11, 9, '#e2502f') + p('M-5-4h10l4 4-4 5H-5l-4-5z', 'none', 'stroke="#a3231c" stroke-width="1.600"') + l('M-5 0h10M0-4v9', '#a3231c', 1.4)) + r(52, 48, 15, 13, '#fffdf4', 8, 2) + r(52, 45, 15, 6, '#5b7fd1', 8, 2)],
];

function chiliStuffed(x, y) {
  return at(x, y, -20, 1, p('M-13 0q2-8 13-7 11 0 14 6-5 8-14 8-11 0-13-7z', RED) + p('M-8 0q3-4 9-3 6 0 8 3-4 4-9 4-6 0-8-4z', '#f3d9c8') + l('M13-1l5-3', GREEN, 2.6));
}

const ART = new Map(CATALOG.map(([id, , , , art]) => [id, art]));
const RIMS = [RED, JADE, BLUE, '#e59a1a', '#7c3f8c'];

export function dishSvg(food) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('aria-hidden', 'true');
  if (ART.has(food.id)) {
    svg.innerHTML = ART.get(food.id);
  } else { // a dish someone typed in: a plate with its first character
    svg.innerHTML = plate(RIMS[food.id % RIMS.length], '#fff') + '<text x="50" y="62" text-anchor="middle" font-size="34" font-weight="600" fill="#1d2b26"></text>';
    svg.querySelector('text').textContent = [...food.name.trim()][0]?.toUpperCase() ?? '?';
  }
  return svg;
}
