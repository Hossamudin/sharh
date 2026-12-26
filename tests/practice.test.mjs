// The practice page: its texts, what it remembers, and that it never writes over someone's own settings.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = f => fs.readFileSync(new URL('../extension/' + f, import.meta.url), 'utf8');
function world(stored = {}) {
  const heard = [], real = structuredClone(stored);
  const local = {
    get: async k => Object.fromEntries([].concat(k).filter(x => x in real).map(x => [x, structuredClone(real[x])])),
    set: async o => { const c = {}; for (const [k, v] of Object.entries(o)) { c[k] = { oldValue: real[k], newValue: v }; real[k] = structuredClone(v); } heard.forEach(f => f(c)); },
    remove: async k => { for (const x of [].concat(k)) delete real[x]; }, onChanged: { addListener: f => heard.push(f), removeListener: f => heard.splice(heard.indexOf(f), 1) },
  };
  const w = vm.createContext({ chrome: { storage: { local }, i18n: { getUILanguage: () => 'en' } }, navigator: { language: 'en' }, structuredClone, URL });
  for (const f of ['shared.js', 'practice-text.js', 'practice-store.js']) vm.runInContext(read(f), w);
  return { real, P: w.SharhPractice, S: w.Sharh, store: w.__sharhStore, js: v => JSON.parse(JSON.stringify(v)) };
}

test('practice: every text is there in English and Arabic, with the same keys, pictures and names', () => {
  const { P, S } = world(), say = Object.values(P.TEXT).concat(Object.values(P.SHOP), P.LESSONS.flatMap(l => [l.name, l.tip, ...l.steps.flatMap(s => [s.do, s.why, s.help])]), P.FIRST.do, P.FIRST.why);
  const all = say.filter(Array.isArray), sorted = (s, re) => (s.match(re) || []).sort().join();
  const pairs = all.filter(p => typeof p[0] === 'string'); assert.ok(pairs.length > 150, pairs.length);
  for (const p of pairs) { assert.equal(p.length, 2, p[0]); assert.ok(!/[\u0600-\u06ff]/.test(p[0]), p[0]); assert.match(p[1], /[\u0600-\u06ff]/, p[0]); for (const re of [/<[^>]+>/g, /\[[a-z]+\]/g, /\{\w+\}/g]) assert.equal(sorted(p[0], re), sorted(p[1], re), p[0]); }
  const text = pairs.flat().join(' '), icons = read('overlay.js').match(/const ICONS = \{([\s\S]*?)\n  \};/)[1];
  for (const [, k] of text.matchAll(/\{([a-zA-Z_]\w*)\}/g)) assert.notEqual(S.t(k), k); for (const [, k] of text.matchAll(/\[([a-z]+)\]/g)) assert.match(icons, new RegExp(`\\b${k}: '`), k);
});

test('practice: every step has a check, and the page has every text and target it asks for', () => {
  const { P } = world(), js = read('practice.js'), html = read('practice.html'), rules = js.slice(js.indexOf('const STEPS'), js.indexOf('const BEGIN'));
  for (const l of P.LESSONS) for (const s of l.steps) assert.match(rules, new RegExp(`\\b${s.id}: \\{[^\\n]*\\bok: `), s.id);
  for (const [, k] of html.matchAll(/data-s="(\w+)"/g)) assert.ok(P.SHOP[k], k); for (const [, k] of html.matchAll(/data-x="(\w+)"/g)) assert.ok(P.TEXT[k], k);
  for (const [, k] of js.matchAll(/\bX\('(\w+)'/g)) assert.ok(P.TEXT[k], k); for (const [, k] of js.matchAll(/'(x_\w+)'/g)) assert.ok(k === 'x_live' || P.TEXT[k], k);
  for (const [, list] of rules.matchAll(/at: \[([^\]]+)\]/g)) for (const [, id] of list.matchAll(/'(\w+)'/g)) assert.ok(html.includes(`id="${id}"`), id);
  assert.ok(!/@(?!example\.com)/.test(html.replace(/@media/g, '')), 'only example.com addresses'); assert.match(html, /202 555 01\d\d/);
});

test('practice: what comes next, and broken memory does no harm', () => {
  const { P, js } = world();
  assert.equal(P.next('mark', { mark: 1 }), 'menu'); assert.equal(P.next('guide', { guide: 1 }), 'mark', 'a skipped basic one comes before the others');
  const basics = Object.fromEntries(P.LESSONS.filter(l => !l.more).map(l => [l.id, 1])); assert.equal(P.next('guide', basics), 'fix'); assert.equal(P.basicsDone(basics), true); assert.equal(P.basicsDone({ mark: 1 }), false);
  assert.equal(P.next('screen', Object.fromEntries(P.ids.map(i => [i, 1]))), null);
  for (const bad of [null, undefined, 5, 'x', {}, { done: 3, at: 'gone', guides: 'x', made: 7 }]) { const c = js(P.clean(bad)); assert.equal(c.at, 'mark'); assert.deepEqual(c.done, {}); assert.deepEqual(c.guides, []); assert.deepEqual(c.made.mark, []); }
  assert.deepEqual(js(P.clean({ done: { mark: true, evil: true }, at: 'hide', guides: ['a', 4] })).done, { mark: true });
});

test('practice: lessons read and write a copy, and only the language is shared', async () => {
  const mine = { lang: 'ar', color: '#111111', look: 'laser', guard: { on: true, words: 'secret' } }, page = { marks: [{ id: 'a' }] }, was = { settings: mine, dock: { side: 'left' }, 'page:https://a.com/': page, ai: { state: 'ready' } };
  const { real, store, js } = world(was), got = js(await store.get(['x', 'settings', 'ai', 'dock']));
  assert.equal(got.settings.lang, 'ar'); assert.equal(got.settings.look, 'normal'); assert.equal(got.settings.guard.on, false); assert.equal(got.settings.guard.words, ''); assert.equal(got.dock, undefined); assert.deepEqual(got.ai, { state: 'ready' });
  let told = null; store.onChanged.addListener(c => { told = c; });
  await store.set({ settings: { ...got.settings, look: 'hand' }, dock: { side: 'top' }, x: { marks: [1] } });
  assert.deepEqual(js(real.settings), mine); assert.deepEqual(js(real.dock), { side: 'left' }); assert.deepEqual(js(real['page:https://a.com/']), page);
  assert.equal(real['practice:dock'].side, 'top'); assert.deepEqual(js(Object.keys(told)).sort(), ['dock', 'settings']); assert.equal((await store.get('settings')).settings.look, 'hand'); assert.deepEqual(js(await store.get('x')), { x: { marks: [1] } });
  await store.set({ settings: { ...got.settings, lang: 'en' } }); assert.deepEqual(js(real.settings), { ...mine, lang: 'en' });
  await store.clear(); assert.deepEqual(Object.keys(real).sort(), Object.keys(was).sort());
});
