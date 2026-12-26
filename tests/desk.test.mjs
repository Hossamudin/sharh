// node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const heard = {};
globalThis.chrome = { runtime: { onConnect: { addListener: f => { heard.connect = f; } }, lastError: null } };
for (const f of ['shared.js', 'desk.js']) new vm.Script(fs.readFileSync(new URL('../extension/' + f, import.meta.url), 'utf8')).runInThisContext();
const D = globalThis.SharhDesk, box = (left, top, width, height) => ({ left, top, width, height });

test('focus goes back only when the page would not cover the window', () => {
  assert.equal(D.meets(box(-8, -8, 1936, 1056), box(1920, 0, 620, 860)), false);   // filling the first screen, next to it
  assert.equal(D.meets(box(-8, -8, 1936, 1056), box(1400, 200, 420, 640)), true);   // one screen, on top
  assert.equal(D.meets(box(0, 0, 1000, 900), box(1000, 0, 420, 640)), false);        // side by side
  assert.equal(D.meets(box(0, 0, 1920, 1080), box(400, 1080, 620, 700)), false);     // a screen below
});

test('keys that belong to the page, and keys that do not', () => {
  const k = (code, more) => ({ code, ...more }), idle = { presenting: false, tool: 'arrow' }, on = { presenting: true, tool: 'cursor' };
  for (const c of ['KeyA', 'KeyH', 'Digit3', 'Numpad3', 'Escape', 'Enter', 'Delete', 'KeyX', 'KeyM']) assert.ok(D.passes(k(c), idle), c);
  for (const c of ['KeyN', 'KeyS', 'Tab', 'F5', 'F12', 'ArrowDown', 'Space', 'PageDown']) assert.ok(!D.passes(k(c), idle), c);
  for (const c of ['ArrowRight', 'Space', 'PageUp', 'Digit6']) assert.ok(D.passes(k(c), on), c);
  assert.ok(D.passes(k('ArrowUp'), { tool: 'edit' }));
  assert.ok(D.passes(k('KeyZ', { ctrlKey: true }), idle)); assert.ok(D.passes(k('KeyY', { metaKey: true }), idle));
  for (const c of ['KeyC', 'KeyV', 'KeyA', 'KeyW', 'KeyT']) assert.ok(!D.passes(k(c, { ctrlKey: true }), idle), 'Ctrl+' + c);
  assert.ok(!D.passes(k('KeyZ', { ctrlKey: true }), on)); assert.ok(D.passes(k('KeyA', { altKey: true }), idle)); assert.ok(!D.passes(k('KeyD', { altKey: true }), idle));
});

const port = (name = 'sharh-desk:7') => { const p = { name, out: [], on: {}, postMessage: m => p.out.push(m), onMessage: { addListener: f => { p.on.message = f; } }, onDisconnect: { addListener: f => { p.on.end = f; } } }; return p; };
function page() {
  const log = [], d = D({ icons: () => ({}), state: () => ({ open: true }), ui: () => log.push('ui'), focus: () => log.push('focus'), speak() {}, pop: id => log.push('pop ' + id), run: m => log.push(m.cmd) });
  return { d, log, join: heard.connect };
}

test('the toolbar is away only while a window that asks for it is connected', () => {
  const { d, join, log } = page(), p = port(), q = port();
  assert.equal(d.away, false); join(p); assert.equal(d.away, false); p.on.message({ hide: true, focus: true }); assert.equal(d.away, true); assert.equal(d.front, true);
  join(q); q.on.message({ hide: false, focus: false }); assert.equal(d.away, true);
  p.on.end(); assert.equal(d.away, false); assert.equal(d.linked, true); assert.equal(log.at(-1), 'ui'); q.on.end(); assert.equal(d.linked, false);
  join(port('something else')); assert.equal(d.linked, false);
});

test('M always gives the toolbar back, and closing the window forgets that', () => {
  const { d, join } = page(), p = port(); assert.equal(d.flip(), false);
  join(p); p.on.message({ hide: true }); assert.equal(d.flip(), true); assert.equal(d.away, false); assert.equal(d.flip(), true); assert.equal(d.away, true);
  d.flip(); p.on.end(); const n = port(); join(n); n.on.message({ hide: true }); assert.equal(d.away, true); n.on.end();
});

test('panels and messages stay off the page', () => {
  const { d, join, log } = page(), p = port(); assert.equal(d.pop('save'), false); assert.equal(d.toast('x'), false);
  join(p); p.on.message({ hide: true }); assert.equal(d.pop('cursor'), true); assert.deepEqual(p.out.at(-1), { open: 'cursor' });
  assert.equal(d.pop('save'), true); const { toast } = p.out.at(-1); assert.ok(toast.label); assert.ok(!log.includes('pop save'));
  p.on.message({ cmd: 'act', id: toast.id - 1 }); assert.ok(!log.includes('pop save'), 'an old message cannot be pressed'); p.on.message({ cmd: 'act', id: toast.id }); assert.ok(log.includes('pop save')); assert.equal(d.away, false); p.on.end();
});

test('a page that is about to be found waits without a toolbar, but not for ever', async () => {
  const { d } = page(); globalThis.__sharhDesk = true; d.open(); assert.equal(d.away, true); await new Promise(r => setTimeout(r, 1700)); assert.equal(d.away, false); d.open(); assert.equal(d.away, false);
});
