// A guide as a video, planned: what is on screen when, where the camera looks, what is heard. Numbers only, so it runs in the page, in the worker and in node.
// What you choose for a video is kept in guide.video:
//   { shape: 'wide'|'tall'|'square', res: 1080|720, captions, name: null|text (null: your name from the settings), order: [step ids], music: null|{ key, name, dur, vol },
//     steps: { [step id | 'title' | 'end']: { off, sec, title, text, zoom: false, voice: { key, from, dur, gain, name } } } }
// `key` names a sound in the Library's `kept` store. A recording made in one go is one sound, and each step has its own part of it.
globalThis.VideoPlan ??= (() => {
  const FPS = 30, SHAPES = { wide: [1920, 1080], tall: [1080, 1920], square: [1080, 1080] };
  const FADE = 0.5, MOVE = 0.95, LEAD = 0.4, TAIL = 0.6, LONGEST = 120;
  const settings = v => ({ shape: 'wide', res: 1080, captions: true, name: null, music: null, ...v, order: [...(v?.order || [])], steps: { ...v?.steps } });
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), round = v => Math.round(v * FPS) / FPS;

  // Your order. A step that was added to the guide later goes after the one it follows there.
  function rows(steps, v) {
    const at = new Map(v.order.map((id, i) => [id, i])), out = steps.filter(s => at.has(s.id)).sort((a, b) => at.get(a.id) - at.get(b.id));
    steps.forEach((s, i) => { if (!at.has(s.id)) out.splice(i ? out.findIndex(x => x.id === steps[i - 1].id) + 1 : 0, 0, s); });
    return out;
  }
  const words = (s, own) => ({ title: own?.title ?? s.title ?? '', text: own?.text ?? s.text ?? '' });

  /* ---- time ---- */
  const TAKES = { highlight: (m, w) => 0.35 + Math.min(0.6, m.lines.reduce((n, l) => n + l.w, 0) / w), box: () => 0.65, arrow: () => 0.55, pen: m => clamp(m.pts.length / 60, 0.4, 1.2), text: () => 0.3, focus: () => 0.5, ring: () => 0.5 };
  const mine = marks => (marks || []).filter(m => !m.earlier && TAKES[m.type]);
  // When each mark of a step draws itself: one after another, once the camera is nearly there. All of it is quicker in a short step.
  function times(marks, dur, moves, width = 1920) {
    let t = moves ? 1.3 : 0.65; const out = mine(marks).map(m => { const a = t; t += TAKES[m.type](m, width); const b = t; t += 0.12; return [a, b]; });
    const k = Math.min(1, Math.max(0.2, dur - 0.5) / t); return k < 1 ? out.map(([a, b]) => [a * k, b * k]) : out;
  }
  const reading = (text, lang) => [...text].length / (lang === 'ar' ? 13 : 15);
  function auto(s, lang) {
    if (s.kind === 'title') return clamp(2.2 + reading(s.title + s.text, lang) * 0.8, 3, 12);
    if (s.kind === 'end') return clamp(2 + reading(s.text, lang) * 0.8, 3, 10);
    const last = times(s.marks, 1e3, s.zoom, s.size?.[0]).at(-1)?.[1] || 0;
    return clamp(Math.max(last + 1.3, 1.6 + reading(s.title + s.text, lang)), 3.5, LONGEST);
  }
  const follows = (a, b) => !!a && !!b && a.key === b.key && Math.abs(a.from + a.dur - b.from) < 0.005;

  /* guide: { title, intro, lang, dir, steps: [{ id, title, text, shot, size, marks }] }, the words already cleaned. name, logo: for the first and last card */
  function make(guide, v, { name = '', logo = false } = {}) {
    const scenes = [], add = s => { const own = v.steps[s.id]; if (!own?.off) scenes.push({ ...s, ...words(s, own), zoom: own?.zoom !== false, sec: own?.sec, voice: own?.voice }); };
    add({ kind: 'title', id: 'title', title: guide.title, text: guide.intro });
    if (scenes.length && !scenes[0].title.trim() && !scenes[0].text.trim()) scenes.pop();
    for (const s of rows(guide.steps, v)) add({ kind: 'step', ...s });
    let n = 0; for (const s of scenes) if (s.kind === 'step') s.n = ++n;
    const end = v.steps.end; if (n && !end?.off && (name || logo || end?.text?.trim() || end?.voice)) add({ kind: 'end', id: 'end', title: '', text: '' });
    // With a voice, a step lasts as long as you speak. Parts of one recording stay joined, so your speech has no holes.
    let at = 0; const voices = [];
    scenes.forEach((s, i) => {
      const p = scenes[i - 1], x = scenes[i + 1], long = q => q.sec > q.voice?.dur + 0.05, joined = p && follows(p.voice, s.voice) && !long(p), goes = x && follows(s.voice, x.voice) && !long(s);
      s.auto = auto(s, guide.lang); let len = s.sec || s.auto;
      if (s.voice) {
        const lead = joined ? 0 : i ? LEAD : 0.25, last = voices.at(-1), from = joined ? last.at + last.dur : at + lead; len = Math.max(s.sec || 0, from - at + s.voice.dur + (goes ? 0 : TAIL));
        s.auto = from - at + s.voice.dur + (goes ? 0 : TAIL); if (joined) last.dur += s.voice.dur; else voices.push({ key: s.voice.key, from: s.voice.from, dur: s.voice.dur, gain: s.voice.gain || 1, at: from });
      }
      const next = Math.max(at + 10 / FPS, round(at + len)); Object.assign(s, { at, dur: next - at }); at = next;
    });
    const [w, h] = SHAPES[v.shape] || SHAPES.wide, k = v.res === 720 ? 2 / 3 : 1;
    return { w: Math.round(w * k), h: Math.round(h * k), k, W: w, H: h, shape: SHAPES[v.shape] ? v.shape : 'wide', fps: FPS, frames: Math.round(at * FPS), total: at, scenes, voices, lang: guide.lang, dir: guide.dir, captions: v.captions !== false, name, logo, music: v.music && { ...v.music, line: duck(voices, at, v.music.vol) } };
  }

  /* ---- sound ---- */
  // How loud the music is over the whole video, as [time, level] with straight lines between: in, down while you speak, out.
  function duck(voices, total, vol) {
    const spans = []; for (const s of voices) { const a = s.at, b = s.at + s.dur, l = spans.at(-1); if (l && a - l[1] < 1.6) l[1] = Math.max(l[1], b); else spans.push([a, b]); }
    const edge = Math.min(1.8, total / 4), dip = t => { let q = 1; for (const [a, b] of spans) q = Math.min(q, 1 - 0.78 * clamp(Math.min((t - a + 0.35) / 0.35, (b + 0.7 - t) / 0.7))); return q; };
    const level = t => vol * clamp(Math.min(t / Math.min(0.8, edge), (total - t) / edge)) * dip(t);
    const pts = [0, Math.min(0.8, edge), total - edge, total, ...spans.flatMap(([a, b]) => [a - 0.35, a, b, b + 0.7])].filter(t => t >= 0 && t <= total);
    return [...new Set(pts)].sort((a, b) => a - b).map(t => [t, level(t)]);
  }
  function level(line, t) { if (t <= line[0][0]) return line[0][1]; for (let i = 1; i < line.length; i++) if (t <= line[i][0]) { const [a, x] = line[i - 1], [b, y] = line[i]; return x + (y - x) * (t - a) / (b - a); } return line.at(-1)[1]; }

  /* ---- camera: { s, x, y }, the size of the picture and where its corner goes, inside a stage ---- */
  function target(marks, [w, h]) {
    let a = [Infinity, Infinity, -Infinity, -Infinity]; const add = (x, y, p = 0) => { a = [Math.min(a[0], x - p), Math.min(a[1], y - p), Math.max(a[2], x + p), Math.max(a[3], y + p)]; };
    for (const m of mine(marks)) {
      if (m.type === 'arrow') { add(...m.from, m.width); add(...m.to, Math.max(m.width * 7, w * 0.18)); } else if (m.type === 'pen') for (const p of m.pts) add(p[0], p[1], m.width);
      else if (m.type === 'text') { const long = m.text.split('\n').map(l => l.length * 12), lines = long.reduce((n, l) => n + Math.max(1, Math.ceil(l / 492)), 0); add(...m.at); add(m.at[0] + (Math.min(492, Math.max(...long)) + 28) * m.scale, m.at[1] + (lines * 30 + 14) * m.scale); }
      else for (const r of m.lines || [m.rect]) { add(r.x, r.y); add(r.x + r.w, r.y + r.h); }
    }
    const x = clamp(a[0], 0, w), y = clamp(a[1], 0, h), r = { x, y, w: clamp(a[2], 0, w) - x, h: clamp(a[3], 0, h) - y }; return r.w > 2 && r.h > 2 ? r : null;
  }
  const NEAR = { wide: 2, tall: 3.4, square: 2.7 };
  function place(s, [w, h], stage, pad, cx, cy) {
    const one = (len, room, c) => (len * s <= room - pad * 2 + 1 ? (room - len * s) / 2 : clamp(room / 2 - c * s, room - pad - len * s, pad)); return { s, x: Math.round(one(w, stage.w, cx)), y: Math.round(one(h, stage.h, cy)) };
  }
  function camera(size, marks, stage, pad, shape, zoom = true) {
    const [w, h] = size, s = Math.min((stage.w - pad * 2) / w, (stage.h - pad * 2) / h), wide = place(s, size, stage, pad, w / 2, h / 2), t = zoom && target(marks, size); if (!t) return { wide, close: null };
    // Close enough to read on a phone, never so close that the picture turns soft or the marked place touches the edge.
    const near = Math.min(stage.w * (shape === 'wide' ? 0.74 : 0.86) / t.w, stage.h * 0.7 / t.h, s * NEAR[shape], Math.max(2, s)); if (near < s * 1.14) return { wide, close: null };
    return { wide, close: place(near, size, stage, pad, t.x + t.w / 2, t.y + t.h / 2) };
  }
  // Between two camera places in one straight move, without the swing you get when size and place change apart.
  function between(a, b, e, stage) {
    if (e <= 0) return a; if (e >= 1) return b;
    const s = a.s * (b.s / a.s) ** e, u = Math.abs(b.s - a.s) < 1e-4 ? e : (1 / s - 1 / a.s) / (1 / b.s - 1 / a.s), mid = (q, room, v) => (room / 2 - q) / v, go = (p, room) => { const c = mid(a[p], room, a.s), d = mid(b[p], room, b.s); return room / 2 - (c + (d - c) * u) * s; };
    return { s, x: go('x', stage.w), y: go('y', stage.h) };
  }
  return { FPS, FADE, MOVE, SHAPES, settings, rows, words, make, times, mine, auto, duck, level, target, camera, between, clamp, follows };
})();
