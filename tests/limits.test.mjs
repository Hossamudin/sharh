import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { make, Sharh, SharhLimits as L } from '../scripts/limits.mjs';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const items = L.GROUPS.flatMap(g => g.items), ids = [...L.GROUPS.map(g => g.id), ...items.map(i => i.id)];
const pairs = [...Object.values(L.TEXT), ...L.GROUPS.flatMap(g => [g.name, ...(g.note ? [g.note] : [])]), ...items.flatMap(i => [i.what, i.why, ...i.try, ...(i.note ? [i.note] : [])])];

test('docs/limits.md says the same as the page', () => assert.equal(read('docs/limits.md'), make(), 'run: node scripts/limits.mjs'));

test('limits: every text is there in English and in Arabic, with the same keys and buttons', () => {
  const names = (s, re) => (s.match(re) || []).sort().join();
  for (const p of pairs) {
    assert.equal(p.length, 2, p[0]); assert.ok(!/[\u0600-\u06ff]/.test(p[0]), p[0]); assert.match(p[1], /[\u0600-\u06ff]/, p[0]);
    for (const re of [/\{\w+\}/g, /<[^>]+>/g]) assert.equal(names(p[0], re), names(p[1], re), p[0]);
  }
});

test('limits: the buttons it names are in shared.js', () => {
  for (const [, k] of pairs.flat().join(' ').matchAll(/\{([a-zA-Z_]\w*)\}/g)) for (const lang of ['en', 'ar']) { Sharh.lang = lang; assert.notEqual(Sharh.t(k), k, k); }
});

test('limits: names for links are unique, and every link to one leads somewhere', () => {
  assert.equal(new Set(ids).size, ids.length); for (const id of ids) assert.match(id, /^[a-z][a-z0-9-]*$/);
  const page = read('extension/limits.html'); for (const id of ids) assert.ok(!page.includes(`id="${id}"`), id + ' is already used in limits.html');
  let n = 0; const check = (id, f) => { n++; assert.ok(ids.includes(id), `${f}: #${id}`); };
  for (const f of fs.readdirSync(new URL('../extension/', import.meta.url)).filter(f => /\.(js|html)$/.test(f))) for (const [, id] of read('extension/' + f).matchAll(/limits\.html#([\w-]+)/g)) check(id, f);
  for (const [, id] of read('extension/tabs.js').match(/WHY = \{(.*?)\}/)[1].matchAll(/'([\w-]+)'/g)) check(id, 'tabs.js');
  for (const [, id] of read('extension/overlay.js').matchAll(/type: 'limits', at: '#([\w-]+)'/g)) check(id, 'overlay.js');
  assert.ok(n >= 7, n + ' links');
  const md = read('docs/limits.md'), anchors = new Set([...md.matchAll(/<a id="([\w-]+)">/g)].map(m => m[1]));
  for (const [, id] of md.matchAll(/\]\(#([\w-]+)\)/g)) assert.ok(anchors.has(id), id);
  for (const id of ids) assert.ok(anchors.has(id) && anchors.has('ar-' + id), id);
  assert.match(read('README.md'), /\(docs\/limits\.md\)/); assert.match(read('README.ar.md'), /\(docs\/limits\.md#ar\)/); assert.ok(anchors.has('ar'));
});

test('limits: what can show private details comes first', () => {
  assert.equal(L.GROUPS[0].id, 'hiding');
  for (const g of L.GROUPS) { const leaks = L.items().filter(i => i.group === g.id).map(i => i.leak); assert.deepEqual([...leaks], [...leaks].sort((a, b) => b - a), g.id); }
});
