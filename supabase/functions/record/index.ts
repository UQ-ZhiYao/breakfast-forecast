// Lets visitors record breakfasts without signing in. The GitHub token stays
// here as a secret; visitors can only send the few changes checked below.
//
// Secrets: GITHUB_TOKEN  fine-grained token for this repository, Contents: Read and write
//          GITHUB_REPO   owner/name
//          SITE_ORIGIN   e.g. https://owner.github.io
const env = (name) => Deno.env.get(name) ?? '';

const cors = () => ({
  'Access-Control-Allow-Origin': env('SITE_ORIGIN'),
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'content-type',
  'Content-Type': 'application/json; charset=utf-8',
  Vary: 'Origin',
});
const reply = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: cors() });

async function github(file, options = {}) {
  const res = await fetch(`https://api.github.com/repos/${env('GITHUB_REPO')}/contents/data/${file}`, {
    ...options,
    headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${env('GITHUB_TOKEN')}`, 'User-Agent': 'breakfast-forecast' },
  });
  if (!res.ok) throw Object.assign(new Error(`GitHub ${res.status}`), { status: res.status });
  return res.json();
}
const decode = (b64) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), (c) => c.charCodeAt(0))));
const encode = (text) => btoa(Array.from(new TextEncoder().encode(text), (b) => String.fromCharCode(b)).join(''));

// Applies one change, or returns false if it is not allowed.
function applyOp(data, op) {
  const known = data.menu.find((f) => f.id === op?.id);
  if (op?.t === 'meal') {
    const time = /^\d{4}-\d{2}-\d{2}$/.test(op.date) ? Date.parse(op.date + 'T00:00:00Z') : NaN;
    if (!(time <= Date.now() + 864e5) || time < Date.parse('2020-01-01')) return false;
    if (op.id === null) delete data.log[op.date];
    else if (known) data.log[op.date] = op.id;
    else return false;
    return true;
  }
  if (op?.t === 'food') {
    const name = typeof op.name === 'string' ? op.name.trim() : '';
    if (known) return true;
    if (!Number.isSafeInteger(op.id) || op.id < 0 || !name || name.length > 40 || data.menu.length >= 500) return false;
    data.menu.push({ id: op.id, name });
    return true;
  }
  if (op?.t === 'remove') { // only typed-in dishes (large ids) that were never recorded
    if (!known || op.id < 1e6 || Object.values(data.log).includes(op.id)) return false;
    data.menu.splice(data.menu.indexOf(known), 1);
    return true;
  }
  if (op?.t === 'hide' && known) {
    if (op.hidden) known.hidden = true; else delete known.hidden;
    return true;
  }
  return false;
}

async function record(ops) {
  for (let attempt = 0; ; attempt++) {
    const file = await github('breakfast.json');
    const data = decode(file.content);
    const before = JSON.stringify(data);
    const accepted = ops.filter((op) => applyOp(data, op)).length;
    data.log = Object.fromEntries(Object.entries(data.log).sort(([a], [b]) => (a < b ? -1 : 1)));
    if (JSON.stringify(data) === before) return data;
    try {
      const last = ops[ops.length - 1];
      const message = accepted === 1 && last.t === 'meal' ? `记录 ${last.date} 早餐` : `记录 ${accepted} 项早餐更改`;
      await github('breakfast.json', { method: 'PUT', body: JSON.stringify({ message, sha: file.sha, content: encode(JSON.stringify(data, null, 2) + '\n') }) });
      return data;
    } catch (e) {
      if (![409, 422].includes(e.status) || attempt >= 3) throw e;
      await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
    }
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors() });
  try {
    let data;
    if (req.method === 'POST') {
      const text = await req.text();
      let ops;
      try { ops = JSON.parse(text).ops; } catch { /* handled below */ }
      if (text.length > 60_000 || !Array.isArray(ops) || !ops.length || ops.length > 500) return reply({ error: 'bad request' }, 400);
      data = await record(ops);
    } else if (req.method === 'GET') {
      data = decode((await github('breakfast.json')).content);
    } else {
      return reply({ error: 'method not allowed' }, 405);
    }
    return reply({ data, model: decode((await github('model.json')).content) });
  } catch (e) {
    console.error(e);
    return reply({ error: 'could not reach GitHub' }, 502);
  }
});
