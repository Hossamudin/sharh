// The video page: watch the guide as a video, change what you want, then make the file. Nothing here runs unless this page is open.
const $ = id => document.getElementById(id), T = Sharh.t, Core = GuideCore, Plan = VideoPlan;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(Boolean)); return e; };
let g = null, settings = null, v = Plan.settings(), plan = null, show = null, steps = [], on = 'title', at = 0, playing = null, take = null, job = null, msgT;
const say = (text, keep) => { $('msg').textContent = text; clearTimeout(msgT); if (text && !keep) msgT = setTimeout(() => say(''), 12000); };
const load = async name => (name === 'logo' ? Store.kept('logo') : (await Store.shot(name))?.blob);
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, num = s => String(Math.round(s * 10) / 10);

/* ---- what you choose, kept with the guide ---- */
let past = [], lastKey = '', saveT, unsaved = false;
async function flush() { clearTimeout(saveT); if (!unsaved) return; unsaved = false; const keep = structuredClone(v); await Store.editGuide(g.id, x => { x.video = keep; }); }
// key: typing in the same box counts as one change
function change(fn, key = '') {
  if (!key || key !== lastKey) { past.push(JSON.stringify(v)); if (past.length > 60) past.shift(); } lastKey = key;
  fn(v); for (const [id, o] of Object.entries(v.steps)) { for (const k in o) if (o[k] === undefined || o[k] === false && k === 'off') delete o[k]; if (!Object.keys(o).length) delete v.steps[id]; }
  unsaved = true; clearTimeout(saveT); saveT = setTimeout(flush, 400); $('undo').disabled = false; build(!key);
}
const own = (id, fn, key) => change(x => { fn(x.steps[id] ??= {}); }, key);
$('undo').onclick = () => { if (!past.length || take) return; v = Plan.settings(JSON.parse(past.pop())); lastKey = ''; unsaved = true; flush(); $('undo').disabled = !past.length; build(true); };
addEventListener('pagehide', flush);
addEventListener('beforeunload', e => { if (job || take) e.preventDefault(); });

/* ---- the plan and the list ---- */
const covering = () => settings.guard.on || settings.guard.every, kinds = { email: true, phone: true, card: true, secret: true, person: true };
function read() {
  const raw = g.steps.filter(s => !s.off), hide = covering() || g.steps.some(s => s.hid), guide = Core.build(g, { hide, clean: SharhGuard.redact, find: t => SharhGuard.find(t, kinds) });
  steps = guide.steps.map((s, i) => ({ id: raw[i].id, title: s.title, text: s.text, shot: raw[i].shot, size: s.size, marks: s.marks })); return { ...guide, title: g.title.trim() ? guide.title : '', steps };
}
let guide = null; const signed = () => (v.name ?? settings.sign).trim();
function build(rows) {
  plan = Plan.make(guide, v, { name: signed(), logo: !!logo }); const was = show; show = null; fresh(was); at = Math.min(at, plan.total);
  if (rows) list(); else meta(); panel(); draw(); if (playing) play(at);
}
// The preview is as large as you see it, no larger.
function fresh(was) {
  const box = $('screen').getBoundingClientRect(), k = Math.min(box.width / plan.W, box.height / plan.H) * devicePixelRatio, w = Math.max(64, Math.round(plan.W * k)), h = Math.max(36, Math.round(plan.H * k));
  const c = $('view'); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; c.style.width = w / devicePixelRatio + 'px'; c.style.height = h / devicePixelRatio + 'px'; }
  show = new VideoDraw.Show({ ...plan, w, h, k: w / plan.W }, load); was?.close();
}
let sizeT; new ResizeObserver(() => { clearTimeout(sizeT); sizeT = setTimeout(() => { if (plan) { fresh(show); draw(); } }, 120); }).observe($('screen'));

const ICON = { up: 'M6 14l6-6 6 6', down: 'M6 10l6 6 6-6', eye: 'M2.5 12c1-2 4.500-6 9.500-6s8.500 4 9.500 6c-1 2-4.500 6-9.500 6s-8.500-4-9.500-6zM12 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z', shut: 'M3 3l18 18M10.6 6.2A9.5 9.5 0 0 1 12 6c5 0 8.5 4 9.5 6-.4.8-1.200 2-2.500 3.200M6.500 7.700C4.400 9 3 11 2.500 12c1 2 4.500 6 9.500 6 1.600 0 3-.4 4.200-1', play: 'M8 5.500v13l10.500-6.500z', pause: 'M8 6h2v12H8zM14 6h2v12h-2z' };
const icon = (name, label, onclick, disabled) => { const b = el('button', { type: 'button', className: 'quiet icon', title: label, disabled, onclick }), s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', ICON[name]); s.append(p); b.append(s); b.setAttribute('aria-label', label); return b; };
const seen = new IntersectionObserver(all => { for (const e of all) if (e.isIntersecting && !e.target.drawn) { e.target.drawn = true; thumb(e.target); } }, { root: null, rootMargin: '300px' });
const thumbs = new Map();
async function thumb(c) {
  const s = steps.find(x => x.id === c.dataset.id); if (!s?.size) return; let b = thumbs.get(s.id);
  if (!b) { const blob = await load(s.shot); if (!blob) { c.classList.add('none'); return; } b = await createImageBitmap(blob, { resizeWidth: 320, resizeQuality: 'high' }).catch(() => null); if (!b) return; thumbs.set(s.id, b); }
  c.width = b.width; c.height = b.height; const x = c.getContext('2d'); x.drawImage(b, 0, 0); GuideDraw.marks(x, s.marks.map(m => Core.scale(m, b.width / s.size[0])));
}
const all = () => [{ id: 'title', title: guide.title, text: guide.intro }, ...Plan.rows(steps, v), { id: 'end', title: '', text: '' }];
const scene = id => plan.scenes.find(s => s.id === id), isCard = id => id === 'title' || id === 'end';
function metaOf(s) { const x = scene(s.id); if (!x) return T(v.steps[s.id]?.off ? 'vd_skipped' : 'vd_empty'); return T('vd_sec', num(x.dur)) + (x.voice ? ' · ' + T('vd_voice') : ''); }
const nameOf = s => (isCard(s.id) ? T(s.id === 'title' ? 'vd_first' : 'vd_last') : Plan.words(s, v.steps[s.id]).title || T('vd_noWords'));
// While you type, only the small lines change, so the box you are in stays as it is.
function meta() { for (const r of $('rows').children) { const s = all().find(x => x.id === r.dataset.id); if (!s) continue; r.querySelector('small').textContent = metaOf(s); r.querySelector('.open span').textContent = nameOf(s); const n = r.querySelector('input[type=number]'), x = scene(s.id); if (n && x && document.activeElement !== n) n.value = num(x.dur); } }
function list() {
  const items = all(), focus = document.activeElement?.closest?.('.row') && document.activeElement.dataset.k, y = document.querySelector('nav').scrollTop; seen.disconnect();
  $('rows').replaceChildren(...items.map((s, i) => row(s, i, items.length))); document.querySelector('nav').scrollTop = y; if (focus) $('rows').querySelector(`.on [data-k="${focus}"]`)?.focus({ preventScroll: true });
}
function row(s, i, n) {
  const card = isCard(s.id), o = v.steps[s.id] || {}, x = scene(s.id), sel = on === s.id, canvas = el('canvas', { width: 80, height: 45, className: s.size ? '' : 'none' }); canvas.dataset.id = s.id; if (s.size) seen.observe(canvas);
  const badge = el('b', { className: card ? 'plain' : '', textContent: card ? (s.id === 'title' ? '▸' : '■') : x?.n ?? '–', draggable: !card, title: card ? '' : T('gd_drag'), ondragstart: e => { e.dataTransfer.setData('text/sharh-row', s.id); e.dataTransfer.effectAllowed = 'move'; } }); badge.ariaHidden = card;
  const open = el('button', { type: 'button', className: 'open' }, el('span', { textContent: nameOf(s), dir: 'auto' }), el('small', { textContent: metaOf(s) })); open.dataset.k = 'open'; open.setAttribute('aria-expanded', sel);
  const eye = icon(o.off ? 'shut' : 'eye', T(o.off ? 'gd_putBack' : 'gd_leaveOut'), e => { e.stopPropagation(); own(s.id, k => { k.off = !k.off; }); }); eye.dataset.k = 'eye';
  const li = el('li', { className: `row${sel ? ' on' : ''}${o.off ? ' off' : ''}` }, el('div', { className: 'head', onclick: () => choose(s.id) }, badge, canvas, open, eye), sel && !o.off && more(s, i, n, o, x)); li.dataset.id = s.id;
  if (!card) { li.ondragover = e => { if (e.dataTransfer.types.includes('text/sharh-row')) { e.preventDefault(); li.classList.add('over'); } }; li.ondragleave = () => li.classList.remove('over'); li.ondrop = e => { const id = e.dataTransfer.getData('text/sharh-row'); if (!id) return; e.preventDefault(); move(id, i - 1); }; }
  return li;
}
function more(s, i, n, o, x) {
  const card = isCard(s.id), w = Plan.words(s, o), key = (e, k, label) => { e.dataset.k = k; if (label) e.setAttribute('aria-label', label); return e; };
  const write = (f, tag, label, props) => { const e = key(el(tag, { value: w[f], dir: 'auto', autocomplete: 'off', placeholder: label, ...props, oninput: () => own(s.id, k => { k[f] = e.value === (s[f] || '') ? undefined : e.value; }, f + s.id) }), f, label); return e; };
  const sec = key(el('input', { type: 'number', min: 1, max: 600, step: 0.5, value: x ? num(x.dur) : '', onchange: () => { const q = +sec.value; own(s.id, k => { k.sec = q >= 1 ? Math.min(600, q) : undefined; }); } }), 'sec', T('vd_seconds'));
  const zoom = key(el('input', { type: 'checkbox', checked: o.zoom !== false, onchange: () => own(s.id, k => { k.zoom = zoom.checked ? undefined : false; }) }), 'zoom'), marked = Plan.mine(s.marks).length > 0;
  const btn = (k, text, fn, cls = '') => key(el('button', { type: 'button', className: cls, textContent: text, onclick: fn }), k);
  return el('div', { className: 'more' }, s.id === 'end' ? null : write('title', 'input', T(card ? 'gd_title' : 'gd_stepTitle'), { type: 'text', maxLength: 300 }), write('text', 'textarea', T(s.id === 'end' ? 'vd_endPh' : card ? 'gd_intro' : 'vd_textPh'), { rows: 1 }),
    x ? el('div', { className: 'line' }, el('label', {}, sec, el('span', { textContent: T('vd_seconds') })), o.sec ? btn('auto', T('vd_auto'), () => own(s.id, k => { k.sec = undefined; }), 'quiet') : el('p', { textContent: T(x.voice ? 'vd_byVoice' : 'vd_byText') })) : null,
    marked ? el('label', {}, zoom, el('span', { textContent: T('vd_zoom') })) : null,
    x ? el('div', { className: 'line' }, el('div', { className: 'line' }, ...(o.voice ? [btn('hear', T('vd_hear'), () => play(x.at)), btn('again', T('vd_again'), () => record(s.id)), btn('mute', T('vd_unvoice'), () => { own(s.id, k => { k.voice = undefined; }); say(T('vd_gone')); }, 'quiet')] : [btn('rec', T('vd_rec'), () => record(s.id)), btn('file', T('vd_file'), () => addVoice(s.id))])),
      card ? null : el('div', {}, key(icon('up', T('up'), () => move(s.id, i - 2), i < 2), 'up'), key(icon('down', T('down'), () => move(s.id, i), i > n - 3), 'down'))) : null);
}
function move(id, to) { const ids = Plan.rows(steps, v).map(s => s.id), from = ids.indexOf(id); if (from < 0 || to < 0 || to >= ids.length || from === to) return; ids.splice(to, 0, ...ids.splice(from, 1)); on = id; change(x => { x.order = ids; }); go(scene(id)?.at ?? at); }
// Shows a step the way it looks when everything on it is drawn.
function choose(id) { if (take) return; pause(); on = id; list(); if (kindNow() === 'gif') guess(); const x = scene(id); if (x) go(x.at + Math.max(0, x.dur - 0.4)); }

/* ---- watching ---- */
let drawing = false, wanted = false;
async function draw() {
  if (drawing) { wanted = true; return; } drawing = true;
  do { wanted = false; const s = show, t = Math.min(at, plan.total - 0.001); await s.ready(t); if (s === show) s.frame($('view').getContext('2d', { alpha: false }), t); } while (wanted);
  drawing = false; if (document.activeElement !== $('seek') || playing) $('seek').value = at; $('seek').max = plan.total; $('seek').setAttribute('aria-valuetext', clock(at)); $('time').textContent = `${clock(at)} / ${clock(plan.total)}`;
}
const go = t => { at = t; draw(); };
const face = (on = !!playing) => { $('play').querySelector('path').setAttribute('d', ICON[on ? 'pause' : 'play']); $('play').title = T(on ? 'vd_pause' : 'vd_play'); $('play').setAttribute('aria-label', $('play').title); };
let ctx = null;
async function play(from = at) {
  playing?.end(); if (from >= plan.total - 0.05) from = 0; const me = playing = { end() { this.over = true; this.quiet?.(); } }; face();
  let time; const audible = plan.voices.length || plan.music;
  if (audible) { ctx ??= new AudioContext({ sampleRate: VideoSound.RATE }); await ctx.resume(); let zero = 0; me.quiet = await VideoSound.mix(ctx, plan, from, plan.total, () => (zero = ctx.currentTime + 0.06)); if (me.over) { me.quiet(); return; } time = () => from + Math.max(0, ctx.currentTime - zero - (ctx.outputLatency || 0)); }
  else { const zero = performance.now(); time = () => from + (performance.now() - zero) / 1000; }
  const tick = () => { if (me.over) return; at = Math.min(plan.total, time()); const s = plan.scenes[show.index(at)]; if (s.id !== on && !document.activeElement?.closest?.('.more')) { on = s.id; list(); $('rows').querySelector('.on')?.scrollIntoView({ block: 'nearest' }); } draw(); if (at >= plan.total) pause(); else requestAnimationFrame(tick); }; tick();
}
function pause() { if (!playing) return; playing.end(); playing = null; face(); }
$('play').onclick = () => (playing ? pause() : play()); $('seek').oninput = () => { const was = playing; pause(); go(+$('seek').value); if (was) $('seek').onchange = () => { $('seek').onchange = null; play(); }; };

/* ---- voice ---- */
const sound = id => `audio:${g.id}:${id}`;
async function keepSound(blob) { const key = sound(Store.id()); await Store.keep(key, blob); return key; }
const wrong = e => { console.warn(e); say(T(e?.name === 'NotAllowedError' ? 'vd_noMic' : e?.name === 'NotFoundError' ? 'vd_findMic' : e?.name === 'QuotaExceededError' ? 'full' : 'failed')); };
const pickFile = accept => new Promise(ok => { const i = $('pick'); i.accept = accept; i.value = ''; i.onchange = () => ok(i.files[0] || null); i.oncancel = () => ok(null); i.click(); });
// The length is read before the whole file is opened, because an hour of sound would fill the memory.
async function openSound(file) {
  const a = new Audio(), url = URL.createObjectURL(file), dur = await new Promise(ok => { a.onloadedmetadata = () => ok(a.duration); a.onerror = () => ok(0); a.src = url; }); URL.revokeObjectURL(url);
  if (dur > 1800 && Number.isFinite(dur)) { say(T('vd_long')); return null; }
  try { const buf = await VideoSound.decode(file), type = /^audio\/[\w.+-]+$/.test(file.type) ? file.type : 'audio/mpeg'; return { buf, blob: new Blob([file], { type }), name: file.name }; } catch { say(T('vd_badFile')); return null; }
}
const panes = open => { document.body.classList.toggle('taking', open); $('take').hidden = !open; $('bar').hidden = open; for (const e of [document.querySelector('nav'), $('sets'), document.querySelector('header')]) e.inert = open; };
/* Goes through the steps while you speak, or while a file plays. Next marks where the following step begins.
   ids: one step (its own recording) or all of them (one recording, cut where you pressed Next). */
async function run(ids, source, fileName) {
  pause(); const one = ids.length === 1, scenes = ids.map(scene), cuts = []; let i = 0, from = 0, over = false;
  panes(true); $('take').classList.toggle('file', !!fileName); $('takeHow').textContent = T(one ? 'vd_oneHow' : fileName ? 'vd_fileHow' : 'vd_allHow'); $('takeNext').hidden = one; go(scenes[0].at + (scenes[0].at ? Plan.FADE : 0));
  return new Promise(async done => {
    const finish = async () => { if (over) return; over = true; const end = source.now(); take = null; const blob = await source.stop(); panes(false); $('count').hidden = true; done({ blob, cuts, end }); };
    const next = () => { if (over || !cuts.length) return; if (i === scenes.length - 1) { finish(); return; } i++; from = source.now(); cuts.push(from); label(); };
    const label = () => { $('takeNext').textContent = T(i === scenes.length - 1 ? 'vd_stop' : 'vd_next'); $('takeStop').hidden = !one && i === scenes.length - 1; };
    take = { next: one ? finish : next, finish }; $('takeNext').onclick = next; $('takeStop').onclick = finish; label(); ($('takeNext').hidden ? $('takeStop') : $('takeNext')).focus();
    if (!one) for (const n of [3, 2, 1]) { $('count').hidden = false; $('count').textContent = n; await new Promise(r => setTimeout(r, 700)); if (over) return; } $('count').hidden = true;
    await source.start(finish); cuts.push(0); from = 0;
    const tick = () => { if (over) return; const s = scenes[i], now = source.now(); at = s.at + Math.min(now - from, s.dur - 0.05); $('takeAt').textContent = clock(now); draw(); requestAnimationFrame(tick); }; tick();
  });
}
const mic = () => VideoSound.listen(x => { $('meter').firstChild.style.width = x * 100 + '%'; });
async function record(id) {
  pause(); let m; try { m = await mic(); } catch (e) { wrong(e); return; }
  const { blob } = await run([id], m); if (!blob) return;
  try { const buf = await VideoSound.decode(blob), s = VideoSound.study(buf); if (s.silent) { say(T('vd_silent')); return; } const key = await keepSound(blob); own(id, k => { k.voice = { key, from: s.from, dur: Math.max(0.3, s.to - s.from), gain: s.gain }; }); say(T('vd_kept')); } catch (e) { wrong(e); }
}
async function addVoice(id) {
  const f = await pickFile('audio/*'), s = f && await openSound(f); if (!s) return;
  try { const key = await keepSound(s.blob), q = VideoSound.study(s.buf); own(id, k => { k.voice = { key, from: q.from, dur: Math.max(0.3, q.to - q.from), gain: q.gain, name: s.name.slice(0, 200) }; }); } catch (e) { wrong(e); }
}
function share(key, cuts, end, ids, gain, name) {
  change(x => { cuts.forEach((from, i) => { const dur = (cuts[i + 1] ?? end) - from, o = x.steps[ids[i]] ??= {}; o.sec = undefined; o.voice = dur > 0.4 ? { key, from, dur, gain, ...(name && { name }) } : undefined; }); });
}
const spoken = () => plan.scenes.map(s => s.id);
$('talk').onclick = async () => {
  pause(); let m; try { m = await mic(); } catch (e) { wrong(e); return; }
  const ids = spoken(), { blob, cuts, end } = await run(ids, m); if (!blob || !cuts.length || end < 0.5) { say(''); return; }
  try { const buf = await VideoSound.decode(blob), s = VideoSound.study(buf); if (s.silent) { say(T('vd_silent')); return; } share(await keepSound(blob), cuts, Math.min(end, buf.duration), ids, s.gain); say(T('vd_kept')); } catch (e) { wrong(e); }
};
// A voice made somewhere else, for example with an AI voice: listen once and press Next at each step.
$('talkFile').onclick = async () => {
  const f = await pickFile('audio/*'), s = f && await openSound(f); if (!s) return; const url = URL.createObjectURL(s.blob), a = new Audio(url);
  const { cuts, end } = await run(spoken(), { start: async done => { a.onended = done; await a.play(); }, now: () => a.currentTime, stop: async () => { a.pause(); URL.revokeObjectURL(url); return s.blob; } }, s.name); if (!cuts.length || end < 0.5) return;
  try { const last = cuts.length === plan.scenes.length ? s.buf.duration : Math.min(end, s.buf.duration); share(await keepSound(s.blob), cuts, last, spoken(), VideoSound.study(s.buf).gain, s.name.slice(0, 200)); say(T('vd_kept')); } catch (e) { wrong(e); }
};
$('talkOff').onclick = () => { change(x => { for (const o of Object.values(x.steps)) o.voice = undefined; }); say(T('vd_gone')); };
$('music').onclick = async () => { const f = await pickFile('audio/*'), s = f && await openSound(f); if (!s) return; try { const key = await keepSound(s.blob); change(x => { x.music = { key, name: s.name.slice(0, 200), dur: s.buf.duration, vol: x.music?.vol ?? 0.25 }; }); } catch (e) { wrong(e); } };
$('musicOff').onclick = () => { change(x => { x.music = null; }); say(T('vd_gone')); };
$('vol').oninput = () => change(x => { x.music.vol = $('vol').value / 100; }, 'vol');

/* ---- look ---- */
let logo = null;
const pressed = (id, value) => { for (const b of $(id).children) b.setAttribute('aria-pressed', b.dataset.v === String(value)); };
const kindNow = () => v.kind || 'mp4';
function panel() {
  pressed('shape', v.shape); pressed('res', v.res); pressed('kind', kindNow()); $('res').hidden = kindNow() === 'gif'; $('shapeHow').textContent = T('vd_' + v.shape); $('captions').checked = v.captions;
  if (document.activeElement !== $('sign')) $('sign').value = v.name ?? settings.sign; $('logoOff').hidden = $('logoNow').hidden = !logo; $('talkOff').hidden = !Object.values(v.steps).some(o => o.voice);
  $('musicNow').textContent = v.music?.name || ''; $('musicOff').hidden = $('volBox').hidden = $('volHow').hidden = !v.music; if (v.music) $('vol').value = v.music.vol * 100;
  $('kindHow').textContent = T('vd_' + kindNow()); $('make').textContent = T(kindNow() === 'gif' ? 'vd_makeGif' : 'vd_make'); $('make').disabled = !plan.scenes.length || !!job; $('play').disabled = !plan.scenes.length; face(); guess();
  const open = covering() ? g.steps.filter(s => s.shot && !s.hid && !s.off).length : 0; $('warn').hidden = !open; $('warn').textContent = open ? T('gd_openN', open) : '';
}
$('shape').onclick = e => { const x = e.target.dataset.v; if (x) change(o => { o.shape = x; }); }; $('res').onclick = e => { const x = e.target.dataset.v; if (x) change(o => { o.res = +x; }); }; $('kind').onclick = e => { const x = e.target.dataset.v; if (x) change(o => { o.kind = x; }); };
$('captions').onchange = () => change(o => { o.captions = $('captions').checked; }); $('sign').oninput = () => change(o => { o.name = $('sign').value === settings.sign ? null : $('sign').value; }, 'sign');
// Any picture is kept as a PNG of a sensible size, so an SVG works too.
$('logo').onclick = async () => {
  const f = await pickFile('image/*'); if (!f) return; const i = new Image(), url = URL.createObjectURL(f); i.src = url;
  try { await i.decode(); const w = i.naturalWidth || 400, h = i.naturalHeight || 400, k = Math.min(1, 800 / Math.max(w, h)), c = new OffscreenCanvas(Math.max(1, w * k | 0), Math.max(1, h * k | 0)), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, c.width, c.height); await Store.keep('logo', await c.convertToBlob()); await logoRead(); build(true); } catch { say(T('badType')); } URL.revokeObjectURL(url);
};
$('logoOff').onclick = async () => { await Store.keep('logo', null); await logoRead(); build(true); };
async function logoRead() { logo = await Store.kept('logo') || null; if (!logo) return; const b = await createImageBitmap(logo).catch(() => null); if (!b) { logo = null; return; } const c = $('logoNow'); c.width = b.width; c.height = b.height; c.getContext('2d').drawImage(b, 0, 0); }

/* ---- making the file ---- */
const hash = () => `${kindNow()}-${plan.w}x${plan.h}`; let speeds = {}, testing = null;
const waitText = s => (s < 8 ? T('vd_fewSec') : s < 90 ? T('vd_nSec', Math.ceil(s / 5) * 5) : T('vd_nMin', Math.round(s / 30) / 2));
const moving = () => plan.scenes.reduce((n, s) => n + Math.min(s.dur, s.kind === 'step' ? (Plan.times(s.marks, s.dur, s.zoom, s.size?.[0]).at(-1)?.[1] || 0.6) : 1.6), 0);
const expect = q => (moving() * q.moving + Math.max(0, plan.total - moving()) * q.still) * Plan.FPS / 1000 * (q.fix || 1) + 0.5;
let guessT;
function guess() {
  clearTimeout(guessT); if (!plan.scenes.length) { $('guess').textContent = ''; return; }
  const long = T('vd_lasts', clock(plan.total)), q = speeds[hash()], gif = kindNow() === 'gif'; if (gif) { $('guess').textContent = T('vd_gifFrom', nameOf(all().find(s => s.id === on) || all()[0])); return; }
  $('guess').textContent = q ? `${long} ${T('vd_wait', waitText(expect(q)))}` : long; if (!q && !job && !take) guessT = setTimeout(test, 900);
}
// The first time, half a second of real work shows how quick this computer is. After that, what the last video took.
async function test() {
  if (testing || playing || job || document.hidden || !plan.scenes.some(s => s.kind === 'step')) return; const id = hash(), w = testing = new Worker('video-worker.js'), plain = plan;
  w.onmessage = async e => { w.terminate(); testing = null; if (e.data.speed) { speeds[id] = e.data.speed; await Store.keep('video-speed', speeds); } if (e.data.speed && !job) guess(); }; w.onerror = () => { testing = null; }; w.postMessage({ test: true, plan: plain, kind: id.split('-')[0] });
}
const TYPE = { mp4: ['video/mp4', '.mp4'], webm: ['video/webm', '.webm'], gif: ['image/gif', '.gif'] };
$('make').onclick = async () => {
  if (job || take) return; pause(); clearTimeout(guessT); testing?.terminate(); testing = null; const kind = kindNow(), [type, ext] = TYPE[kind], name = Core.safeName(guide.title, T('guideB')) + ext, id = hash(), q = speeds[id]; let file = null, empty = false;
  // Straight to the file you choose, so that a long video never has to fit in memory.
  if (window.showSaveFilePicker) try { file = await showSaveFilePicker({ suggestedName: name, id: 'sharh-video', startIn: 'videos', types: [{ description: ext.slice(1).toUpperCase(), accept: { [type]: [ext] } }] }); empty = !(await file.getFile()).size; } catch (e) { if (e.name === 'AbortError') return; file = null; }
  flush(); const mine = plan, started = performance.now(), w = new Worker('video-worker.js'), from = scene(on)?.at || 0; job = { w, stop: () => w.postMessage({ type: 'stop' }) };
  $('work').hidden = false; $('watch').hidden = true; $('make').disabled = true; $('done').value = 0; $('left').textContent = q && kind !== 'gif' ? T('vd_left', waitText(expect(q))) : T('vd_begin'); $('stop').focus(); say('');
  const end = async (text, blob) => {
    w.terminate(); job = null; $('work').hidden = true; if (blob === undefined && file && empty) await file.remove?.().catch(() => {});
    say(text, blob !== undefined); panel(); if (blob === undefined) return; result = blob || await file.getFile(); $('watch').hidden = false; $('watch').focus(); if (blob) { const a = el('a', { href: URL.createObjectURL(blob), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
  };
  w.onerror = e => { console.warn(e.message); end(T('failed')); };
  w.onmessage = async ({ data: m }) => {
    if (m.type === 'sound') { try { const d = await VideoSound.piece(mine, m.n); w.postMessage({ type: 'sound', data: d }, [d.buffer]); } catch (e) { console.warn(e); end(T('failed')); } }
    else if (m.type === 'progress') { const part = m.n / m.of, t = (performance.now() - started) / 1000; $('done').value = part; if (t > 1.5 && part > 0.04) $('left').textContent = T('vd_left', waitText(t / part - t)); }
    else if (m.type === 'error') { console.warn(m.name, m.message); end(T(m.name === 'AbortError' ? 'vd_stopped' : m.name === 'QuotaExceededError' ? 'full' : m.name === 'NotAllowedError' ? 'gd_noFolder' : m.name === 'NotSupportedError' ? 'vd_noCodec' : 'failed')); }
    else if (m.type === 'done') { const took = (performance.now() - started) / 1000; if (q && kind !== 'gif' && plan === mine) { q.fix = Math.min(6, Math.max(0.2, (q.fix || 1) * took / expect(q))); Store.keep('video-speed', speeds); } const size = m.blob ? m.blob.size : (await file.getFile()).size; end(T(m.blob ? 'vd_down' : 'vd_done', m.blob ? name : file.name, num(size / 1048576)), m.blob); }
  };
  w.postMessage({ plan: mine, kind, file, sound: !!(mine.voices.length || mine.music), from: from ? from + Plan.FADE : 0, len: 15 });
};
$('stop').onclick = () => job?.stop();
let result = null; $('watch').onclick = () => { const x = $('show').querySelector('video'), gif = result.type === 'image/gif', url = URL.createObjectURL(result); $('show').querySelector('img')?.remove(); x.hidden = gif; if (gif) $('show').append(el('img', { src: url, alt: '' })); else x.src = url; $('show').showModal(); };
$('show').onclose = () => { const x = $('show').querySelector('video'); x.pause(); x.removeAttribute('src'); x.load(); }; $('show').querySelector('button').onclick = () => $('show').close();

/* ---- keys and start ---- */
addEventListener('keydown', e => {
  const box = e.target.matches('input:not([type=checkbox],[type=range]),textarea');
  if (take) { if (e.key === 'Escape') { e.preventDefault(); take.finish(); } else if ([' ', 'Enter', 'ArrowRight', 'ArrowLeft'].includes(e.key) && !e.repeat) { e.preventDefault(); if (e.target === $('takeStop')) take.finish(); else take.next(); } return; }
  if (box || $('show').open) return; if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ' && !e.shiftKey) { e.preventDefault(); $('undo').click(); } else if (e.key === ' ' && !e.target.closest('button,input,summary')) { e.preventDefault(); $('play').click(); }
});
$('back').onclick = async () => { await flush(); location.href = 'guide.html#' + g.id; };
async function open() {
  g = await Store.guide(location.hash.slice(1)); if (!g) { location.href = 'library.html'; return; }
  v = Plan.settings(g.video); past = []; $('undo').disabled = true; for (const b of thumbs.values()) b.close(); thumbs.clear(); at = 0;
  const used = JSON.stringify(g.video || {}); for (const k of await Store.keptIds(sound(''))) if (!used.includes(k)) await Store.unkeep(k);   // sounds you removed last time
  fill(); const first = plan.scenes[0]; if (first) { on = first.id; list(); go(first.kind === 'step' ? first.at + 0.6 : Math.min(first.dur, 2)); }
}
function fill() { guide = read(); $('name').textContent = guide.title || T('guideB'); document.title = 'Sharh · ' + (guide.title || T('guideB')); build(true); }
const speak = () => { Sharh.pickLang(settings); Sharh.apply(); };
chrome.runtime.onMessage.addListener(m => { if (m.type !== 'guide-changed' || m.id !== g?.id || take) return; Store.guide(g.id).then(x => { if (x) { g = x; fill(); } }); });
chrome.storage.local.onChanged.addListener(c => { if (!c.settings || !g) return; settings = Sharh.merge(c.settings.newValue); SharhGuard.words(settings.guard.words); if (settings.lang && Sharh.lang !== settings.lang) speak(); fill(); });
addEventListener('hashchange', async () => { await flush(); open(); });
Sharh.settings().then(async s => { settings = s; SharhGuard.words(s.guard.words); speak(); await logoRead(); speeds = await Store.kept('video-speed') || {}; open(); });
