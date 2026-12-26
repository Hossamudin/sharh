import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const src = f => readFileSync(new URL('../extension/' + f, import.meta.url), 'utf8');
for (const f of ['guide-core.js', 'pen.js', 'guide-draw.js', 'video-plan.js', 'video-files.js']) (0, eval)(src(f));
const { VideoPlan: P, VideoFiles: F, GuideCore: G, GuideDraw: D } = globalThis;
const step = (id, x = {}) => ({ id, title: 'Click Save', text: '', shot: 's', size: [1600, 900], marks: [], ...x }), guide = (...steps) => ({ title: 'How to', intro: '', lang: 'en', dir: 'ltr', steps });
const voice = (key, from, dur) => ({ voice: { key, from, dur, gain: 1 } }), make = (g, v, o) => P.make(g, P.settings(v), o), ids = p => p.scenes.map(s => s.id).join();
const ring = (x, y, w, h) => ({ type: 'ring', rect: { x, y, w, h }, width: 4 });

test('order, steps left out, and a step added to the guide later', () => {
  const g = guide(step('a'), step('b'), step('c'));
  assert.equal(ids(make(g, {})), 'title,a,b,c'); assert.equal(ids(make(g, {}, { name: 'Me' })), 'title,a,b,c,end');
  assert.equal(ids(make(g, { order: ['c', 'a'], steps: { title: { off: true } } })), 'c,a,b');
  const p = make(g, { steps: { b: { off: true } } }); assert.equal(ids(p), 'title,a,c'); assert.deepEqual(p.scenes.map(s => s.n), [undefined, 1, 2]);
  assert.equal(ids(make(guide(step('a')), { order: ['gone', 'a'] })), 'title,a'); assert.equal(make({ ...guide(), title: '' }, {}).scenes.length, 0);
});
test('scenes follow each other without a gap, on whole frames', () => {
  const p = make(guide(step('a', { text: 'x'.repeat(200) }), step('b'), step('c', { marks: [ring(1, 1, 9, 9), ring(9, 9, 9, 9)] })), { steps: { b: { sec: 7.21 } } }); let at = 0;
  for (const s of p.scenes) { assert.ok(Math.abs(s.at - at) < 1e-9); assert.ok(Math.abs(s.dur * 30 - Math.round(s.dur * 30)) < 1e-6); at += s.dur; }
  assert.equal(p.frames, Math.round(at * 30)); assert.ok(Math.abs(p.scenes[2].dur - 7.2) < 0.04); assert.ok(p.scenes[1].dur > p.scenes[3].dur);
});
test('a step lasts as long as the voice, and one recording cut into parts has no holes', () => {
  const g = guide(step('a'), step('b'), step('c')), p = make(g, { steps: { title: voice('k', 0, 3), a: voice('k', 3, 9), b: voice('k', 12, 4), c: voice('other', 0, 5) } });
  assert.equal(p.voices.length, 2); const [v, w] = p.voices; assert.ok(Math.abs(v.dur - 16) < 1e-6); assert.equal(v.from, 0);
  for (const [i, from] of [[1, 3], [2, 12]]) assert.ok(Math.abs(p.scenes[i].at - (v.at + from)) < 0.034, 'the picture changes when that part is heard');
  assert.ok(w.at >= p.scenes[3].at + 0.3 && w.at + w.dur < p.total); assert.ok(v.at + v.dur <= w.at);
  const longer = make(g, { steps: { a: { ...voice('k', 0, 3), sec: 10 }, b: voice('k', 3, 3) } }); assert.ok(Math.abs(longer.scenes[1].dur - 10) < 0.04); assert.equal(longer.voices.length, 2);
  assert.equal(make(g, { order: ['b', 'a'], steps: { a: voice('k', 0, 3), b: voice('k', 3, 3) } }).voices.length, 2);
});
test('music comes in, goes down under the voice and goes out', () => {
  const line = P.duck([{ at: 10, dur: 5 }, { at: 16, dur: 4 }], 40, 0.5), l = t => P.level(line, t);
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' is not ' + b); near(l(0), 0); near(l(5), 0.5); assert.ok(l(12) < 0.12); assert.ok(l(15.5) < 0.12, 'stays down in a short pause'); near(l(30), 0.5); near(l(40), 0);
});
test('marks draw one after another and are done before the step ends', () => {
  const marks = [ring(1, 1, 9, 9), { type: 'arrow', from: [0, 0], to: [9, 9], width: 4 }, { ...ring(5, 5, 9, 9), earlier: true }, ring(5, 5, 9, 9)], t = P.times(marks, 8, true);
  assert.equal(t.length, 3); t.forEach(([a, b], i) => { assert.ok(b > a); if (i) assert.ok(a >= t[i - 1][1]); }); assert.ok(P.times(marks, 2, true).at(-1)[1] <= 1.5 + 1e-9);
});
test('the camera keeps the marked place inside the picture area, at every moment', () => {
  for (const [shape, stage] of [['wide', { w: 1920, h: 850 }], ['tall', { w: 1080, h: 1200 }], ['square', { w: 1080, h: 720 }]]) for (const size of [[1600, 900], [430, 860], [3200, 1800]]) for (const [fx, fy] of [[0, 0], [0.9, 0], [0.5, 0.5], [0, 0.94], [0.88, 0.93]]) {
    const r = { x: size[0] * fx, y: size[1] * fy, w: size[0] * 0.1, h: size[1] * 0.05 }, c = P.camera(size, [ring(r.x, r.y, r.w, r.h)], stage, 24, shape); assert.ok(c.close && c.close.s > c.wide.s, shape + size);
    for (let e = 0; e <= 1; e += 0.1) { const v = P.between(c.wide, c.close, e, stage), a = [v.x + r.x * v.s, v.y + r.y * v.s], b = [a[0] + r.w * v.s, a[1] + r.h * v.s]; assert.ok(a[0] > -1 && a[1] > -1 && b[0] < stage.w + 1 && b[1] < stage.h + 1, [shape, size, fx, fy, e].join()); }
  }
  assert.equal(P.camera([1600, 900], [], { w: 1920, h: 850 }, 24, 'wide').close, null); assert.equal(P.camera([1600, 900], [ring(9, 9, 99, 99)], { w: 1920, h: 850 }, 24, 'wide', false).close, null);
});
test('the length of a path without a page', () => { assert.ok(Math.abs(D.measure('M0 0L30 40L30 100') - 110) < 0.5); assert.ok(Math.abs(D.measure('M0 0Q50 0 100 0') - 100) < 0.5); });

/* ---- files ---- */
const pack = async (Kind, frames, audio) => {
  const out = new Kind(new F.Sink(null), { w: 64, h: 36, fps: 30, frames, groups: Math.ceil(frames / 10), lang: 'ar', audio: audio && { rate: 48000, channels: 2, skip: 312 } });
  out.videoConfig = { description: new Uint8Array([1, 100, 0, 40]), colorSpace: { primaries: 'bt709', transfer: 'bt709', matrix: 'bt709', fullRange: false } }; out.audioConfig = { description: new Uint8Array([17, 144]) };
  for (let i = 0; i < frames; i++) out.video({ data: new Uint8Array(20 + i).fill(i), t: Math.round(i * 1e6 / 30), key: i % 10 === 0 });
  if (audio) for (let i = 0; i * 1024 < frames * 1600; i++) out.sound({ data: new Uint8Array(7).fill(200), t: Math.round(i * 1024 / 48000 * 1e6) });
  await out.group(); return new Uint8Array(await (await out.end()).arrayBuffer());
};
const boxes = (b, from = 0, to = b.length) => { const d = new DataView(b.buffer, b.byteOffset), out = []; while (from < to) { let n = d.getUint32(from), head = 8; const type = String.fromCharCode(...b.slice(from + 4, from + 8)); if (n === 1) { n = Number(d.getBigUint64(from + 8)); head = 16; } assert.ok(n >= head && from + n <= to, type); out.push({ type, at: from + head, end: from + n }); from += n; } return out; };
test('MP4: the index comes first and points at the right bytes', async () => {
  const b = await pack(F.Mp4, 35, true), top = boxes(b); assert.deepEqual(top.map(x => x.type), ['ftyp', 'moov', 'free', 'mdat']);
  const d = new DataView(b.buffer), into = (x, ...path) => path.reduce((p, t) => boxes(b, p.at, p.end).find(q => q.type === t), x), traks = boxes(b, top[1].at, top[1].end).filter(x => x.type === 'trak'); assert.equal(traks.length, 2);
  const st = into(traks[0], 'mdia', 'minf', 'stbl'), sizes = into(st, 'stsz'), at = into(st, 'stco'); assert.equal(d.getUint32(sizes.at + 8), 35); assert.equal(d.getUint32(sizes.at + 12), 20);
  const first = d.getUint32(at.at + 8); assert.ok(first >= top[3].at); assert.deepEqual([...b.slice(first + 20, first + 23)], [1, 1, 1]); assert.equal(d.getUint32(into(st, 'stss').at + 4), 4);
});
test('WebM: header, room for the index, clusters', async () => {
  for (const audio of [false, true]) { const b = await pack(F.Webm, 35, audio), hex = Buffer.from(b).toString('hex'); assert.ok(hex.startsWith('1a45dfa3')); assert.equal(hex.split('1f43b675').length, 5); assert.ok(hex.indexOf('1c53bb6b') < hex.indexOf('1f43b675')); assert.equal(hex.includes(Buffer.from('A_OPUS').toString('hex')), audio); }
});
const unlzw = b => { let at = 1, buf = [], out = []; while (b[at]) { buf.push(...b.slice(at + 1, at + 1 + b[at])); at += b[at] + 1; } let bits = 0, have = 0, i = 0, wide = 9, dict, was = null; const reset = () => { dict = Array.from({ length: 258 }, (_, k) => [k]); wide = 9; was = null; }; reset();
  for (;;) { while (have < wide) { bits |= buf[i++] << have; have += 8; } const c = bits & (1 << wide) - 1; bits >>>= wide; have -= wide; if (c === 256) { reset(); continue; } if (c === 257) break; const e = dict[c] || [...was, was[0]]; for (const v of e) out.push(v); if (was && dict.length < 4096) dict.push([...was, e[0]]); if (dict.length === 1 << wide && wide < 12) wide++; was = e; } return out; };
test('GIF packing comes out as it went in', () => {
  let r = 7; const noise = Uint8Array.from({ length: 60000 }, () => (r = (r * 1103515245 + 12345) & 0x7fffffff) >> 16 & 255);
  for (const px of [new Uint8Array(9000), noise, Uint8Array.from({ length: 5000 }, (_, i) => i % 7), new Uint8Array([3])]) assert.ok(Buffer.from(unlzw([8, ...F.lzw(px)])).equals(Buffer.from(px)), 'length ' + px.length);
});

/* ---- what is kept with the guide ---- */
test('video choices from a backup are checked, and get the new names', () => {
  const raw = { title: 'T', steps: [{ id: 'a' }], video: { shape: 'round', res: 9, kind: 'exe', name: 5, order: ['a', 3], music: { key: 'm', name: 'song', dur: 5, vol: 9 }, steps: { a: { sec: 1e9, off: 'yes', title: 'Mine', zoom: false, evil: 1, voice: { key: 'k', from: -4, dur: 3, gain: 99 } }, end: { voice: { key: 'lost', from: 0, dur: 1 } }, b: null } } }, v = G.checked(raw).video;
  assert.equal(v.shape, 'wide'); assert.equal(v.res, 1080); assert.equal(v.kind, undefined); assert.equal(v.name, null); assert.equal(v.music.vol, 1); assert.deepEqual(v.steps.a, { zoom: false, sec: 600, title: 'Mine', voice: { key: 'k', from: 0, dur: 3, gain: 8 } }); assert.deepEqual(v.steps.b, {});
  assert.deepEqual(G.soundsOf(v), ['m', 'k', 'lost']); const n = G.renamed(v, new Map([['a', 'A'], ['k', 'K'], ['m', 'M']]));
  assert.deepEqual(n.order, ['A']); assert.equal(n.music.key, 'M'); assert.equal(n.steps.A.voice.key, 'K'); assert.equal(n.steps.end.voice, undefined); assert.ok(!('b' in n.steps));
  assert.ok(!('video' in G.checked({ title: 'T', steps: [] })), 'a guide from before has none'); assert.equal(G.renamed(undefined, new Map()), undefined);
});
