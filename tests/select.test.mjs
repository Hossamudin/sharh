// node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

new vm.Script(fs.readFileSync(new URL('../extension/select.js', import.meta.url), 'utf8')).runInThisContext();
const { hits, take, under, carry, scale, fit, place } = globalThis.SharhSelect;
const ids = l => l.map(m => m.id).join(), box = (x, y, w, h) => ({ x, y, w, h });

test('the nearest mark comes first, and a thick line is easier to reach', () => {
  const two = [{ id: 'a', half: 2, line: [[0, 0], [100, 0]] }, { id: 'b', half: 2, line: [[0, 20], [100, 20]] }];
  assert.equal(ids(hits(two, 50, 6)), 'a,b'); assert.equal(ids(hits(two, 50, 15)), 'b,a'); assert.equal(ids(hits(two, 50, 45)), '');
  assert.equal(ids(hits([{ id: 'a', half: 15, line: [[0, 0], [100, 0]] }], 50, 30)), 'a');
  assert.equal(ids(hits(two.slice(0, 1), 50, 26)), ''); assert.equal(ids(hits(two.slice(0, 1), 50, 26, 28)), 'a');
});
test('lines beat the areas under them, and the inside of a box comes last', () => {
  const all = [{ id: 'big', ring: box(0, 0, 400, 400) }, { id: 'small', ring: box(100, 100, 200, 200) }, { id: 'hide', fill: [box(150, 150, 60, 60)] }, { id: 'line', line: [[100, 185], [300, 185]] }];
  assert.equal(ids(hits(all, 180, 180)), 'line,hide,small,big'); assert.equal(ids(hits(all, 180, 165)), 'hide,small,big'); assert.equal(ids(hits(all, 100, 250)), 'small,big');
});
test('the one drawn last is on top', () => assert.equal(ids(hits([{ id: 'a', solid: box(0, 0, 50, 50) }, { id: 'b', solid: box(20, 20, 50, 50) }], 30, 30)), 'b,a'));
test('a press stays with the chosen mark only when it is about as near, or was chosen right here', () => {
  const s = hits([{ id: 'ring', ring: box(0, 0, 200, 200) }, { id: 'line', line: [[0, 100], [200, 100]] }], 100, 100);
  assert.equal(take(s, null), 'line'); assert.equal(take(s, 'ring'), 'line'); assert.equal(take(s, 'ring', true), 'ring'); assert.equal(take(s, 'gone', true), 'line'); assert.equal(take([], 'ring', true), null);
});
test('clicking again goes through everything, then round', () => {
  const s = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]; assert.equal(under(s, ['a']), 'b'); assert.equal(under(s, ['a', 'b']), 'c'); assert.equal(under(s, ['a', 'b', 'c']), 'a'); assert.equal(under([{ id: 'a' }], ['a']), null);
});
test('whatever follows x and y in a point is kept', () => {
  assert.deepEqual(scale([[10, 10, 0.4, 'later'], [20, 30]], [10, 10], 2, 3), [[10, 10, 0.4, 'later'], [30, 70]]);
  assert.deepEqual(carry([[1, 2], [3, 4]], [[9, 9, 0.5], [9, 9]]), [[1, 2, 0.5], [3, 4]]); assert.deepEqual(carry([[1, 2, 0.7]], [[9, 9, 0.5]]), [[1, 2, 0.7]]); assert.deepEqual(carry([[1, 2]], undefined), [[1, 2]]);
});
test('resizing keeps the opposite corner, never turns inside out, and copes with flat drawings', () => {
  const r = box(100, 100, 200, 100);
  assert.deepEqual(fit(r, 3, 50, 20), { o: [100, 100], sx: 1.25, sy: 1.2 }); assert.deepEqual(fit(r, 0, 50, 20), { o: [300, 200], sx: 0.75, sy: 0.8 });
  const e = fit(r, 3, 200, 100, true); assert.equal(e.sx, 2); assert.equal(e.sy, 2);
  for (const even of [true, false]) { const far = fit(r, 3, -900, -900, even); assert.ok(far.sx > 0 && far.sy > 0); }
  const flat = fit(box(0, 0, 100, 0), 3, 50, 0, true); assert.ok(flat.sx > 1.4 && Number.isFinite(flat.sy)); assert.equal(fit(box(0, 0, 100, 0), 3, 50, 9).sy, 1); assert.ok(Number.isFinite(fit(box(0, 0, 0, 0), 3, 5, 5, true).sx));
});
test('the small bar stays on screen, off the mark and off the tools', () => {
  const view = box(0, 0, 1000, 700), tools = box(200, 620, 600, 60), size = { w: 250, h: 44 }, cut = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  for (const b of [box(400, 300, 100, 50), box(0, 0, 60, 40), box(940, 660, 60, 40), box(300, 560, 400, 50), box(0, 100, 1000, 300), box(400, -300, 80, 80), box(20, 0, 60, 690)]) {
    const p = { ...place(size, b, view, { blocked: [tools] }), ...size }; assert.ok(p.x >= 8 && p.y >= 8 && p.x + p.w <= 992 && p.y + p.h <= 692, JSON.stringify([b, p])); assert.ok(!cut(p, tools) && !cut(p, b), JSON.stringify([b, p]));
  }
  const line = Array.from({ length: 200 }, (_, i) => [i * 5, 350 + 330 * Math.sin(i / 25)]), p = place(size, box(0, 0, 1000, 700), view, { ink: line, blocked: [tools] }); assert.ok(!line.some(([x, y]) => x > p.x && x < p.x + 250 && y > p.y && y < p.y + 44));
});
