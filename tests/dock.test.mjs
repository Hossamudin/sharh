// The toolbar's place: always on screen, always the right side, and room for everything else.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

new vm.Script(fs.readFileSync(new URL('../extension/dock.js', import.meta.url), 'utf8')).runInThisContext();
const { SIDES, clean, spot, room, aim, beside, split, toward } = globalThis.SharhDock;
const plain = v => JSON.parse(JSON.stringify(v)), meet = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const inside = (r, a) => r.x >= a.x && r.y >= a.y && r.x + r.w <= a.x + a.w && r.y + r.h <= a.y + a.h;

test('people who had the toolbar at the top keep it there, and broken settings do no harm', () => {
  assert.deepEqual(plain(clean(undefined, true)), { side: 'top', at: 0.5, dot: null, small: false });
  assert.deepEqual(plain(clean(undefined, false)), { side: 'bottom', at: 0.5, dot: null, small: false });
  assert.deepEqual(plain(clean({ side: 'left', at: 0.2, small: true }, true)), { side: 'left', at: 0.2, dot: null, small: true });
  assert.deepEqual(plain(clean({ side: 'middle', at: 'x', dot: 7, small: 1 })), { side: 'bottom', at: 0.5, dot: null, small: false });
});

test('on screen on every side, at every place and in every window, and what opens never covers it', () => {
  for (const [w, h] of [[1920, 970], [1100, 700], [720, 405], [360, 400]]) for (const x of [0, 60]) for (const side of SIDES) for (const at of [0, 0.13, 0.5, 0.99, 1]) {
    const a = { x, y: 0, w: w - x, h }, up = side === 'left' || side === 'right', box = spot(side, at, up ? { w: 90, h: Math.min(600, h - 40) } : { w: Math.min(900, a.w - 40), h: 58 }, a), free = room(side, box, a);
    assert.ok(inside(box, a), `${w} ${side} ${at}`); assert.ok(inside(free, a) && !meet(free, box));
    for (const by of [{ x: box.x, y: box.y, w: 40, h: 40 }, { x: box.x + box.w - 40, y: box.y + box.h - 40, w: 40, h: 40 }]) {
      const size = { w: Math.min(300, free.w), h: Math.min(500, free.h) }; assert.ok(inside({ ...beside(side, size, by, free), ...size }, free));
    }
  }
});

test('the place you asked for comes back when the window grows again', () => {
  const size = { w: 900, h: 58 }, big = { x: 0, y: 0, w: 1600, h: 900 }, before = spot('bottom', 0.7, size, big);
  assert.equal(spot('bottom', 0.7, size, { x: 0, y: 0, w: 940, h: 600 }).x, 24); assert.deepEqual(spot('bottom', 0.7, size, big), before);
});

test('a drag lands on the nearest side, and sliding along its own side does not leave it', () => {
  const a = { x: 0, y: 0, w: 1440, h: 810 }, go = (x, y, now) => aim(x, y, a, 'bottom', now, 80);
  assert.equal(go(700, 780), 'bottom'); assert.equal(go(4, 790), 'bottom'); assert.equal(go(20, 400), 'left'); assert.equal(go(1420, 400), 'right'); assert.equal(go(700, 30), 'top');
  assert.equal(go(180, 220, 'top'), 'left'); assert.equal(go(200, 190, 'left'), 'left'); assert.equal(go(210, 200, 'top'), 'top');   // near the line between two sides it stays with the one shown
  assert.equal(aim(300, 400, { x: 280, y: 0, w: 1160, h: 810 }, 'bottom', null, 80), 'left');   // beside the list on the Stage
});

test('a panel stays clear of the list of steps when there is room', () => {
  const r = { x: 16, y: 16, w: 1300, h: 700 }, steps = { x: 996, y: 16, w: 320, h: 300 }, p = beside('right', { w: 300, h: 500 }, { x: 1330, y: 300, w: 40, h: 40 }, r, steps);
  assert.ok(!meet({ ...p, w: 300, h: 500 }, steps));
});

test('groups of buttons share as few lines as possible, evenly', () => {
  assert.deepEqual(plain(split([100, 100, 100], 10, 400, 1)), { brk: [false, false], wide: 320 });
  assert.equal(split([100, 100, 100], 10, 300, 1), null);
  assert.deepEqual(plain(split([300, 100, 100, 100], 10, 400, 2).brk), [true, false, false]);
  assert.deepEqual(plain(split([200, 100, 100, 200], 10, 450, 2).brk), [false, true, false]);
});

test('arrow keys go to the button that lies there, also over two lines', () => {
  const at = (x, y) => ({ x, y, w: 40, h: 40 }), all = [at(0, 0), at(42, 0), at(84, 0), at(0, 44), at(42, 44)];
  assert.equal(toward(all, 0, 1, 0), 1); assert.equal(toward(all, 1, -1, 0), 0); assert.equal(toward(all, 1, 0, 1), 4); assert.equal(toward(all, 4, 0, -1), 1); assert.equal(toward(all, 2, 1, 0), -1); assert.equal(toward(all, 0, 0, -1), -1);
});
