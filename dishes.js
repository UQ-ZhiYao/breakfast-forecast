// Dishes drawn from above on a 100x100 board. Added dishes get a lettered plate.
const rim = (a, b) => `<circle cx="50" cy="50" r="48" fill="${a}"/><circle cx="50" cy="50" r="38" fill="${b}"/>`;
const ART = {
  0: rim('#fff', '#e9f0ec') + `
    <circle cx="50" cy="50" r="43.5" fill="none" stroke="#c9341f" stroke-width="1.6"/>
    <g transform="rotate(-14 37 40)"><rect x="19" y="24" width="33" height="33" rx="6" fill="#8a4b22"/><rect x="22" y="27" width="27" height="27" rx="4" fill="#e0a04f"/><path d="M26 34h19M26 40.500h19M26 47h19" stroke="#8a4b22" stroke-width="2.600" stroke-linecap="round"/><rect x="30" y="35" width="10" height="10" rx="1.500" fill="#ffe48a"/></g>
    <circle cx="62" cy="62" r="22" fill="#2f8f78"/><circle cx="62" cy="62" r="18.500" fill="#fffdf4"/>
    <circle cx="57" cy="58" r="7.500" fill="#f6a81c"/><circle cx="68" cy="66" r="7" fill="#f6a81c"/><circle cx="55" cy="56" r="2" fill="#ffd77a"/><circle cx="66" cy="64" r="1.900" fill="#ffd77a"/>
    <path d="M58 70q3 3 7 4" stroke="#4a2411" stroke-width="2" fill="none" stroke-linecap="round"/>`,
  1: rim('#c3ccc9', '#dfe6e3') + `
    <path d="M22 34q12-13 30-10 17 0 21 13 6 14-3 25-9 11-25 8-19 1-24-13-5-13 1-23z" fill="#e6ac57"/>
    <path d="M30 38q11-9 23-5 12 3 11 14-2 13-16 13-14 0-17-9-1-7 4-9 8-4 13 2 3 6-3 7" fill="none" stroke="#b56d25" stroke-width="2.600" stroke-linecap="round"/>
    <g fill="#9a571b"><circle cx="31" cy="58" r="2.500"/><circle cx="64" cy="31" r="2.200"/><circle cx="68" cy="52" r="2.700"/><circle cx="42" cy="28" r="1.800"/></g>
    <circle cx="69" cy="70" r="16.500" fill="#f7faf9"/><circle cx="69" cy="70" r="13" fill="#d98a1a"/><path d="M61 68q5-5 9 0t8 0" stroke="#f3b84a" stroke-width="2.200" fill="none" stroke-linecap="round"/><circle cx="66" cy="75" r="2" fill="#c9341f"/>`,
  2: `<circle cx="50" cy="50" r="48" fill="#a86a2c"/><circle cx="50" cy="50" r="42.500" fill="#d9a35b"/><circle cx="50" cy="50" r="39" fill="#efcf97"/>
    <path d="M14 38h72M11 50h78M14 62h72M22 26h56M22 74h56" stroke="#d3a666" stroke-width="2"/>
    ${[[50, 31], [32, 61], [68, 61]].map(([x, y]) => `<circle cx="${x}" cy="${y + 1.5}" r="17" fill="#c9985a"/><circle cx="${x}" cy="${y}" r="16.500" fill="#fffefa"/><path d="M${x} ${y}q-1-8 3-11M${x} ${y}q7-4 11-1M${x} ${y}q7 4 7 9M${x} ${y}q0 7-5 10M${x} ${y}q-7 4-11 1M${x} ${y}q-7-3-8-8" stroke="#d5cdbd" stroke-width="1.800" fill="none" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="2.400" fill="#c9341f"/>`).join('')}`,
  3: rim('#fff', '#e9f0ec') + `
    <path d="M12 44Q28 10 62 13q26 8 27 36-3 29-32 38Q22 86 12 44z" fill="#2e8b4e"/><path d="M15 45Q50 48 86 50M30 24l10 22M52 14l2 33M74 22l-4 26M28 74l12-27M54 86l0-38M78 72l-9-23" stroke="#1f6b3a" stroke-width="1.500" fill="none"/>
    <circle cx="47" cy="47" r="18" fill="#fffefa"/><g stroke="#ddd9cc" stroke-width="1.600" stroke-linecap="round"><path d="M38 42l3 2M46 37l3 1M54 44l-3 2M41 53l3-1M50 54l3 2M46 46l3 1M36 49l2 2"/></g>
    <path d="M58 27q10-5 17 3 3 9-5 12-10 1-13-6-2-6 1-9z" fill="#b3241a"/><path d="M62 31q5-2 8 2" stroke="#e8674d" stroke-width="2" fill="none" stroke-linecap="round"/>
    <ellipse cx="71" cy="60" rx="9.500" ry="12" transform="rotate(24 71 60)" fill="#fff"/><circle cx="71" cy="61" r="5.600" fill="#f6b21f"/>
    <g fill="#8fc46a" stroke="#4e8a38" stroke-width="1.400"><circle cx="31" cy="66" r="6"/><circle cx="40" cy="72" r="6"/></g>
    <g fill="#a9632b"><ellipse cx="54" cy="74" rx="3.200" ry="2.200"/><ellipse cx="60" cy="78" rx="3.200" ry="2.200"/><ellipse cx="52" cy="80" rx="3.200" ry="2.200"/></g>`,
  4: rim('#f08a2c', '#ffe9cf') + `
    <circle cx="50" cy="51" r="30" fill="#c8641b"/>
    <g fill="none" stroke-linecap="round" stroke-width="3.600"><path d="M25 44q12-18 27-8t23 2" stroke="#f0a236"/><path d="M24 55q14-14 28-3t24-3" stroke="#e08a22"/><path d="M29 66q12-14 24-3t20-3" stroke="#f0a236"/><path d="M35 32q9 10 2 21t6 23" stroke="#e8952b"/><path d="M58 24q-9 12 2 24t-2 29" stroke="#f3b04b"/><path d="M71 36q-9 8-5 18t-7 17" stroke="#e08a22"/></g>
    <path d="M34 38l9-4M62 70l8-6M29 58l7 4" stroke="#3e9a4a" stroke-width="3.400" stroke-linecap="round"/><path d="M50 40l8 3M42 66l7 2M66 46l5 5" stroke="#c9341f" stroke-width="3.400" stroke-linecap="round"/>
    <path d="M66 25a10 10 0 0 1 14 14z" fill="#7dbb3c" stroke="#e6f3c8" stroke-width="2"/>`,
  5: rim('#2b5fa8', '#fff') + `
    <circle cx="50" cy="50" r="43" fill="none" stroke="#fff" stroke-width="1.600" stroke-dasharray="5 4"/>
    <circle cx="50" cy="50" r="34.500" fill="#e9c98c"/><circle cx="50" cy="50" r="34.500" fill="none" stroke="#d8b06a" stroke-width="2"/>
    <g fill="none" stroke="#fff6dc" stroke-width="3.400" stroke-linecap="round"><path d="M24 50q9-11 18 0t18 0 16-1"/><path d="M25 58q9-11 18 0t18 0 13-1"/><path d="M29 66q8-10 16 0t16 0 8-1"/><path d="M28 42q8-10 16 0t16 0"/></g>
    <circle cx="62" cy="35" r="11" fill="#fff"/><circle cx="62" cy="35" r="6" fill="#f39a1e"/>
    <path d="M29 34q3-9 13-10l4 12q-9 4-17-2z" fill="#a65f45"/><path d="M33 33q4-4 10-4" stroke="#e8c0ae" stroke-width="2" fill="none" stroke-linecap="round"/>
    <g fill="none" stroke="#3e9a4a" stroke-width="2.200"><circle cx="70" cy="56" r="2.600"/><circle cx="63" cy="68" r="2.600"/><circle cx="39" cy="72" r="2.600"/><circle cx="50" cy="28" r="2.200"/></g>`,
};
const RIMS = ['#c9341f', '#2f8f78', '#2b5fa8', '#e59a1a', '#7c3f8c'];

export function dishSvg(food) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('aria-hidden', 'true');
  if (ART[food.id]) {
    svg.innerHTML = ART[food.id];
  } else {
    svg.innerHTML = rim(RIMS[food.id % RIMS.length], '#fff') +
      '<text x="50" y="62" text-anchor="middle" font-size="34" font-weight="600" fill="#1d2b26"></text>';
    svg.querySelector('text').textContent = [...food.name.trim()][0]?.toUpperCase() ?? '?';
  }
  return svg;
}
