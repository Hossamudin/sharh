// node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

new vm.Script(fs.readFileSync(new URL('../extension/pen.js', import.meta.url), 'utf8')).runInThisContext();
const { EVEN, thick, thin, line, trail, outline, turns, each, erasing } = globalThis.SharhPen;
const draw = pts => { const l = line(...pts[0]); for (const p of pts.slice(1)) l.add(...p); return l.points(); };
const toLine = (q, x, y) => { let best = Infinity; for (let i = 1; i < q.length; i++) { const [a, b] = q[i - 1], [c, d] = q[i], l = (c - a) ** 2 + (d - b) ** 2, t = l ? Math.min(1, Math.max(0, ((x - a) * (c - a) + (y - b) * (d - b)) / l)) : 0; best = Math.min(best, Math.hypot(x - a - t * (c - a), y - b - t * (d - b))); } return best; };
const wave = (n, step) => Array.from({ length: n }, (_, i) => [i * step, 80 * Math.sin(i * step / 45), 0.5 + 0.4 * Math.sin(i / 30)]);

test('thickness grows with pressure, and normal writing gives the chosen thickness', () => {
  let was = 0; for (let p = 0; p <= 1; p += 0.05) { assert.ok(thick(p) > was); was = thick(p); }
  assert.ok(Math.abs(thick(EVEN) - 1) < 0.02); assert.ok(thick(0) >= 0.25 && thick(1) <= 1.75 && thick(9) === thick(1));
});
test('a long line is stored with far fewer points and stays where the hand was', () => {
  for (const step of [1.5, 3, 8, 16]) {
    const raw = wave(1200, step), got = draw(raw), q = trail(got, 5);
    assert.ok(got.length < raw.length * (step < 5 ? 0.4 : 1.01), `${step}: ${got.length} of ${raw.length}`);
    const off = Math.max(...raw.map(([x, y]) => toLine(q, x, y))); assert.ok(off < 0.7, `${step}: off by ${off}`);
    assert.deepEqual(got[0].slice(0, 2), raw[0].slice(0, 2)); assert.deepEqual(got.at(-1).slice(0, 2), raw.at(-1).slice(0, 2));
  }
});
test('finishing a long line in parts does not change its shape', () => {
  const l = line(0, 0, 0.5), raw = wave(400, 3); raw.slice(1, 300).forEach(p => l.add(...p)); const early = l.points().slice(0, 40); l.shape(5); raw.slice(300).forEach(p => l.add(...p));
  assert.deepEqual(l.points().slice(0, 40), early);
  const [a, b] = l.shape(5), all = outline(l.points(), 5), n = d => (d.match(/[ML]/g) || []).length; assert.ok(a.length > b.length && a.length > 1000); assert.ok(Math.abs(n(a) + n(b) - n(all)) < 40);
});
test('a still pen makes one dot as big as the hardest press', () => { const l = line(5, 5, 0.1); l.add(5.3, 5, 0.6); l.add(5, 5.2, 0.3); assert.deepEqual(l.points(), [[5, 5, 0.6]]); assert.match(outline(l.points(), 5), /^M.*Z$/); });
test('the drawing grows from its start to the whole line', () => {
  const pts = draw(wave(200, 3)), far = d => Math.max(...[...d.matchAll(/[ML]([-\d.]+) /g)].map(m => +m[1]));
  assert.ok(far(outline(pts, 5, 0.3)) < 250); assert.ok(far(outline(pts, 5, 0.3)) > 60); assert.equal(outline(pts, 5, 1), outline(pts, 5)); assert.doesNotMatch(outline(pts, 5, 0), /NaN/); assert.doesNotMatch(outline([[1, 1, 0.5], [1, 1, 0.5]], 5), /NaN/);
});
test('thin keeps corners and changes of pressure', () => {
  const l = Array.from({ length: 41 }, (_, i) => [i < 20 ? i : 20, i < 20 ? 0 : i - 20, 0.5]); assert.ok(thin(l).some(([x, y]) => x === 20 && y === 0)); assert.equal(thin(l).length, 3);
  assert.ok(thin(Array.from({ length: 21 }, (_, i) => [i, 0, i === 10 ? 0.9 : 0.4])).some(p => p[2] === 0.9));
});
test('a resting hand is ignored near the pen, fingers work without one, and two fingers scroll', () => {
  let t = 0, dropped = 0; const moved = [], T = turns({ drop: () => dropped++, hold: () => ({ scrollBy: a => moved.push(a) }), now: () => t });
  const ev = (pointerType, pointerId, clientX = 0, clientY = 0, isPrimary = true) => ({ pointerType, pointerId, clientX, clientY, isPrimary });
  assert.ok(T.down(ev('touch', 1))); assert.ok(T.move(ev('touch', 1, 5))); assert.ok(T.up(ev('touch', 1)));
  t = 10000; assert.ok(T.down(ev('touch', 2))); assert.ok(T.down(ev('pen', 3))); assert.equal(dropped, 1); assert.equal(T.move(ev('touch', 2)), false); assert.ok(T.move(ev('pen', 3))); assert.equal(T.down(ev('touch', 4, 0, 0, false)), false); assert.ok(T.up(ev('pen', 3)));
  t += 1000; assert.equal(T.down(ev('touch', 5)), false); T.up(ev('touch', 5)); t += 3000; assert.ok(T.down(ev('touch', 6, 0, 100)));
  assert.equal(T.down(ev('touch', 7, 100, 100, false)), false); assert.equal(T.move(ev('touch', 6, 0, 80)), false); assert.deepEqual([moved.at(-1).left, moved.at(-1).top], [0, 10]); T.up(ev('touch', 6)); T.up(ev('touch', 7));
  assert.ok(T.down(ev('mouse', 1))); assert.ok(T.up(ev('mouse', 1)));
  T.down(ev('pen', 8)); t += 5000; assert.equal(T.down(ev('touch', 9)), false); T.up(ev('touch', 9)); t += 6000; assert.ok(T.down(ev('touch', 10)));   // a pen whose lift was never seen does not block fingers for good
});
test('the eraser end, and events without readings in between', () => {
  assert.ok(erasing({ pointerType: 'pen', button: 5, buttons: 32 })); assert.ok(erasing({ pointerType: 'pen', button: -1, buttons: 32 })); assert.ok(!erasing({ pointerType: 'pen', button: 0, buttons: 1 })); assert.ok(!erasing({ pointerType: 'mouse', button: 5, buttons: 32 }));
  const e = { getCoalescedEvents: () => [] }; assert.deepEqual(each(e), [e]); assert.deepEqual(each({}), [{}]);
});
