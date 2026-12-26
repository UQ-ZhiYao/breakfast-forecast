// Copies the catalogue names from dishes.js into data/breakfast.json.
// Records, hidden flags and dishes typed in by users are kept.
import fs from 'node:fs';
import { CATALOG } from '../dishes.js';
import { norm } from '../names.js';

const file = new URL('../data/breakfast.json', import.meta.url);
const data = JSON.parse(fs.readFileSync(file, 'utf8'));
const old = new Map(data.menu.map((f) => [f.id, f]));
const seen = new Map();
const menu = CATALOG.map(([id, name, local, alias]) => {
  for (const n of new Set([name, local, ...alias].map(norm))) {
    if (seen.has(n)) throw new Error(`"${n}" is used by both ${seen.get(n)} and ${name}`);
    seen.set(n, name);
  }
  return { id, name, local, alias, ...(old.get(id)?.hidden && { hidden: true }) };
});
const known = new Set(menu.map((f) => f.id));
data.menu = [...menu, ...data.menu.filter((f) => !known.has(f.id))];
const body = data.menu.map((f) => '    ' + JSON.stringify(f)).join(',\n');
fs.writeFileSync(file, `{\n  "menu": [\n${body}\n  ],\n  "log": ${JSON.stringify(data.log, null, 2).replace(/\n/g, '\n  ')}\n}\n`);
console.log(data.menu.length, 'dishes');
