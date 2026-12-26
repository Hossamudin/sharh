// The guide page: read through the steps, fix the words, then take the guide out as a folder, PDF, article or text for an AI.
const $ = id => document.getElementById(id), T = Sharh.t, Core = GuideCore;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(Boolean)); return e; };
const send = m => chrome.runtime.sendMessage(m).catch(() => null), wait = ms => new Promise(r => setTimeout(r, ms));
let g = null, settings = null, msgT;
const say = (text, keep) => { $('msg').textContent = text; $('undo').hidden = true; clearTimeout(msgT); if (text && !keep) msgT = setTimeout(() => say(''), 12000); };

/* ---- reading and changing ---- */
const edit = async fn => { const got = await Store.editGuide(g.id, fn); if (got) g = got; return got; };
const editStep = (id, fn) => edit(x => { const s = x.steps.find(k => k.id === id); if (s) fn(s); });
let typing = null, typeT;
const flush = async () => { clearTimeout(typeT); const f = typing; typing = null; if (f) await f(); };
function later(key, fn) { if (typing && typing.key !== key) flush(); typing = Object.assign(fn, { key }); clearTimeout(typeT); typeT = setTimeout(flush, 300); }
addEventListener('pagehide', flush);
// When hiding is on now, or was on when a picture was taken, texts from the pages are cleaned once more.
const covering = () => settings.guard.on || settings.guard.every;
const hide = () => covering() || g.steps.some(s => s.hid), kinds = { email: true, phone: true, card: true, secret: true, person: true };
const how = () => ({ hide: hide(), clean: SharhGuard.redact, find: t => SharhGuard.find(t, kinds) });
const ready = async () => { await flush(); return Core.build(g, how()); };
const shown = s => Core.build({ ...g, steps: [{ ...s, off: false }] }, how()).steps[0];

/* ---- pictures ---- */
const ordered = () => g.steps.filter(s => !s.off);
async function draw(s, { max = 1e5, clean = false, onto } = {}) {
  const shot = s.shot && await Store.shot(s.shot); if (!shot) return null;
  const bmp = await createImageBitmap(shot.blob), k = Math.min(1, max / bmp.width), c = onto || new OffscreenCanvas(1, 1); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(bmp, 0, 0, c.width, c.height); bmp.close();
  if (!clean) GuideDraw.marks(x, Core.marksOf(s, g).map(m => Core.scale(m, c.width / s.view[0])));
  return c;
}
const png = async (s, clean) => { const shot = await Store.shot(s.shot); return (clean || !Core.marksOf(s, g).length) && shot.blob.type === 'image/png' ? shot.blob : (await draw(s, { clean })).convertToBlob({ type: 'image/png' }); };
const dataUrl = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(blob); });
// Every picture once, one after another, so that a long guide does not fill the memory.
async function pics(guide, max, type, quality, link) {
  const out = new Map(), from = ordered();
  for (const s of guide.steps) if (s.picture) { say(T('gd_working', s.n, guide.steps.length), true); out.set(s.n, await link(await (await draw(from[s.n - 1], { max })).convertToBlob({ type, quality }))); }
  return s => out.get(s.n);
}
// All files of the guide, [path, blob], one at a time.
async function* files(guide) {
  const from = ordered(), text = (t, type) => new Blob([t], { type });
  yield ['guide.html', text(Core.page(guide, await pics(guide, 1600, 'image/webp', 0.9, dataUrl)), 'text/html')];
  yield ['guide.md', text(Core.markdown(guide), 'text/markdown')]; yield ['for-ai.md', text(Core.forAi(guide), 'text/markdown')]; yield ['steps.json', text(JSON.stringify(guide, null, 2), 'application/json')];
  for (const s of guide.steps) if (s.picture) { say(T('gd_working', s.n, guide.steps.length), true); yield [s.picture, await png(from[s.n - 1])]; yield [s.pictureClean, await png(from[s.n - 1], true)]; }
}

/* ---- screen ---- */
const ICON = { up: 'M6 14l6-6 6 6', down: 'M6 10l6 6 6-6', eye: 'M2.5 12c1-2 4.500-6 9.500-6s8.500 4 9.500 6c-1 2-4.500 6-9.500 6s-8.500-4-9.500-6zM12 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z', shut: 'M3 3l18 18M10.6 6.2A9.5 9.5 0 0 1 12 6c5 0 8.5 4 9.5 6-.4.8-1.200 2-2.500 3.200M6.500 7.700C4.400 9 3 11 2.500 12c1 2 4.500 6 9.500 6 1.600 0 3-.4 4.200-1', trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13' };
const act = (name, label, onclick, disabled) => { const b = el('button', { type: 'button', className: 'quiet', title: label, disabled, onclick }), v = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); v.setAttribute('viewBox', '0 0 24 24'); v.setAttribute('aria-hidden', 'true'); p.setAttribute('d', ICON[name]); v.append(p); b.append(v); b.setAttribute('aria-label', label); return b; };
const seen = new IntersectionObserver(list => { for (const e of list) { const c = e.target, s = g?.steps.find(k => k.id === c.dataset.id); if (!s) continue; if (e.isIntersecting) { if (!c.drawn) { c.drawn = true; draw(s, { max: Math.min(1600, Math.round((c.clientWidth || 800) * devicePixelRatio)), onto: c, clean: s.plain }); } } else if (c.drawn) { c.drawn = false; c.width = c.width; } } }, { rootMargin: '600px' });
function card(s, i, n) {
  const now = shown(s), redraw = () => { const c = li.querySelector('canvas'); if (c) { c.drawn = false; seen.unobserve(c); seen.observe(c); } };
  const label = (e, key) => { e.setAttribute('aria-label', T(key)); return e; };
  const name = label(el('input', { type: 'text', className: 'name', value: now.title, dir: 'auto', maxLength: 300, autocomplete: 'off', oninput: () => { const v = name.value; later('t' + s.id, () => editStep(s.id, k => { k.title = v.trim() ? v : undefined; })); }, onblur: async () => { await flush(); if (!name.value.trim()) name.value = shown(g.steps.find(k => k.id === s.id) || s).title; } }), 'gd_stepTitle');
  const text = label(el('textarea', { value: now.text, dir: 'auto', rows: 1, placeholder: T('gd_stepText'), oninput: () => { const v = text.value; later('x' + s.id, () => editStep(s.id, k => { k.text = v; })); } }), 'gd_stepText');
  const pageText = label(el('textarea', { value: now.pageText, dir: 'auto', rows: 2, oninput: () => { const v = pageText.value; later('p' + s.id, () => editStep(s.id, k => { k.pageText = v; })); } }), 'gd_pageText');
  const url = label(el('input', { type: 'text', value: now.url, dir: 'ltr', autocomplete: 'off', oninput: () => { const v = url.value; later('u' + s.id, () => editStep(s.id, k => { k.url = v; })); } }), 'gd_link');
  const b = el('b', { textContent: s.off ? '–' : n, title: T('gd_drag'), draggable: true, ondragstart: e => { e.dataTransfer.setData('text/sharh-step', String(i)); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setDragImage(li, 20, 20); } });
  const canvas = el('canvas', { width: 16, height: 9 }); canvas.dataset.id = s.id; if (s.w) canvas.style.aspectRatio = `${s.w} / ${s.h}`;
  const pick = (plain, key) => { const x = el('button', { type: 'button', textContent: T(key), onclick: async () => { await editStep(s.id, k => { k.plain = plain; }); s.plain = plain; for (const y of x.parentNode.children) y.setAttribute('aria-pressed', y === x); redraw(); } }); x.setAttribute('aria-pressed', !!s.plain === plain); return x; };
  const big = el('button', { type: 'button', className: 'shot', onclick: () => enlarge(s.id) }, canvas); big.setAttribute('aria-label', T('gd_big'));
  const li = el('li', { className: 'card' + (s.off ? ' off' : '') },
    el('div', { className: 'no' }, b, act('up', T('up'), () => shift(i, i - 1), !i), act('down', T('down'), () => shift(i, i + 1), i === g.steps.length - 1), act(s.off ? 'shut' : 'eye', T(s.off ? 'gd_putBack' : 'gd_leaveOut'), async () => { await flush(); await editStep(s.id, k => { k.off = !k.off; }); render(); }), act('trash', T('del'), () => drop(s.id))),
    name, text, el('div', { className: 'pic' }, s.shot ? big : el('p', { className: 'nopic', textContent: T(s.lost ? 'gd_lost' : 'gd_noPic') })),
    s.shot && el('div', { className: 'under' }, s.marks?.length ? el('div', { className: 'seg', role: 'group' }, pick(false, 'gd_marked'), pick(true, 'gd_plain')) : null, s.late ? el('p', { textContent: T('gd_late') }) : null, covering() && !s.hid ? el('p', { textContent: T('gd_open') }) : null),
    el('details', {}, el('summary', { textContent: T('gd_pageText') }), el('p', { textContent: T('gd_pageTextHow') }), pageText, url));
  li.ondragover = e => { if (e.dataTransfer.types.includes('text/sharh-step')) { e.preventDefault(); li.classList.add('over'); } };
  li.ondragleave = () => li.classList.remove('over');
  li.ondrop = e => { if (!e.dataTransfer.types.includes('text/sharh-step')) return; e.preventDefault(); shift(+e.dataTransfer.getData('text/sharh-step'), i); };
  if (s.shot) seen.observe(canvas);
  return li;
}
function render() {
  if (!g) return;
  document.title = 'Sharh · ' + (g.title || T('guideB'));
  if (document.activeElement !== $('title')) $('title').value = g.title; if (document.activeElement !== $('intro')) $('intro').value = g.intro;
  for (const b of document.querySelectorAll('[data-lang]')) b.setAttribute('aria-pressed', b.dataset.lang === g.lang);
  $('earlier').checked = g.earlier !== false; $('earlierBox').hidden = !g.steps.some(s => s.marks?.some(m => m.earlier));
  seen.disconnect(); let n = 0; const y = scrollY;
  $('steps').replaceChildren(...g.steps.map((s, i) => card(s, i, s.off ? 0 : ++n))); scrollTo(0, y);
  const open = covering() ? g.steps.filter(s => s.shot && !s.hid && !s.off).length : 0, notes = [open && T('gd_openN', open), g.missed && T('gd_missed')].filter(Boolean);
  $('warn').hidden = !notes.length; $('warn').replaceChildren(...notes.map(t => el('p', { textContent: t })));
  for (const id of ['folder', 'video', 'pdf', 'ai', 'article', 'web', 'zip', 'hook']) $(id).disabled = !n;
  if (!g.steps.length) $('more').open = true;
}
async function shift(from, to) { await flush(); if (from === to || to < 0 || to >= g.steps.length) return; await edit(x => { x.steps.splice(to, 0, ...x.steps.splice(from, 1)); }); render(); $('steps').children[to]?.querySelector('.no button:not(:disabled)')?.focus({ preventScroll: true }); $('steps').children[to]?.scrollIntoView({ block: 'nearest' }); }
async function drop(id) {
  await flush(); const at = g.steps.findIndex(s => s.id === id), was = g.steps[at]; if (!was) return;
  await edit(x => { x.steps = x.steps.filter(s => s.id !== id); }); render(); say(T('gd_removed'));
  $('undo').hidden = false; $('undo').onclick = async () => { await edit(x => { x.steps.splice(at, 0, was); }); say(''); render(); };
}
async function enlarge(id) { const s = g.steps.find(k => k.id === id); await draw(s, { onto: $('big').querySelector('canvas') }); $('big').showModal(); }
$('big').onclick = () => $('big').close();
$('title').oninput = () => { const v = $('title').value; later('title', () => edit(x => { x.title = v; })); };
$('intro').oninput = () => { const v = $('intro').value; later('intro', () => edit(x => { x.intro = v; })); };
for (const b of document.querySelectorAll('[data-lang]')) b.onclick = async () => { await flush(); await edit(x => { x.lang = b.dataset.lang; }); render(); };
$('earlier').onchange = async () => { await flush(); await edit(x => { x.earlier = $('earlier').checked; }); render(); };
$('back').onclick = async () => { await flush(); location.href = 'library.html#' + g.projectId; };

/* ---- taking it out ---- */
const busy = fn => async () => { if (document.body.classList.contains('busy')) return; document.body.classList.add('busy'); try { await fn(); } catch (e) { if (e?.name === 'AbortError') say(''); else { console.warn(e); say(T(e?.name === 'QuotaExceededError' ? 'full' : e?.name === 'NotAllowedError' ? 'gd_noFolder' : 'failed')); } } finally { document.body.classList.remove('busy'); } };
const nameNow = guide => Core.safeName(guide.title, T('guideB'));
const download = (blob, name) => { const a = el('a', { href: URL.createObjectURL(blob), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };
$('zip').onclick = busy(async () => {
  const guide = await ready(), top = nameNow(guide), list = [];
  for await (const [path, blob] of files(guide)) list.push([`${top}/${path}`, new Uint8Array(await blob.arrayBuffer())]);
  download(Sharh.zip(list), top + '.zip'); say(T('gd_down', top + '.zip'));
});
$('video').onclick = async () => { await flush(); location.href = 'video.html#' + g.id; };
$('web').onclick = busy(async () => { const guide = await ready(), top = nameNow(guide); download(new Blob([Core.page(guide, await pics(guide, 1600, 'image/webp', 0.9, dataUrl))], { type: 'text/html' }), top + '.html'); say(T('gd_down', top + '.html')); });
$('ai').onclick = busy(async () => { await navigator.clipboard.writeText(Core.forAi(await ready(), false)); say(T('gd_aiDone')); });
$('article').onclick = busy(async () => {
  const guide = await ready(); let size = 0;
  const html = (async () => { const pic = await pics(guide, 1200, 'image/jpeg', 0.86, dataUrl), b = new Blob([`<div lang="${guide.lang}" dir="${guide.dir}">${Core.article(guide, pic, true)}</div>`], { type: 'text/html' }); size = b.size; return b; })();
  await navigator.clipboard.write([new ClipboardItem({ 'text/html': html, 'text/plain': new Blob([Core.markdown(guide)], { type: 'text/plain' }) })]); say(T('gd_articleDone'));
});
$('pdf').onclick = busy(async () => {
  const guide = await ready(), urls = [], was = document.title, box = $('print');
  const pic = await pics(guide, 1800, 'image/jpeg', 0.92, b => { const u = URL.createObjectURL(b); urls.push(u); return u; });
  const css = el('style', { textContent: Core.CSS }), body = el('div', { className: 'guide', lang: guide.lang, dir: guide.dir }); body.innerHTML = Core.article(guide, pic); box.replaceChildren(css, body);
  await Promise.all([...body.querySelectorAll('img')].map(i => i.decode().catch(() => {})));
  document.title = nameNow(guide); say(T('gd_pdfNow'), true);      // Chrome offers this as the file name
  await new Promise(done => { addEventListener('afterprint', done, { once: true }); print(); });
  document.title = was; box.replaceChildren(); urls.forEach(u => URL.revokeObjectURL(u)); say('');
});

/* The folder. What Sharh wrote is remembered (size and time of each file). If you changed or replaced any of it, nothing there is touched and the new version goes beside it. */
const RW = { mode: 'readwrite' };
const dirFor = async (root, path, create) => { let d = root; for (const p of path.split('/').slice(0, -1)) d = await d.getDirectoryHandle(p, { create }); return d; };
const stamp = async (root, path) => { try { const f = await (await (await dirFor(root, path)).getFileHandle(path.split('/').at(-1))).getFile(); return [f.size, f.lastModified]; } catch { return null; } };
async function place(root, guide) {
  const name = nameNow(guide), have = []; for await (const k of root.keys()) have.push(k);
  const old = g.folder?.base === name ? g.folder : null, there = old && have.find(k => k === old.name);
  if (there) {
    const dir = await root.getDirectoryHandle(there), changed = []; let same = 0;
    for (const [path, [size, time]] of Object.entries(old.files)) { const now = await stamp(dir, path); if (!now) continue; if (now[0] === size && now[1] === time) same++; else changed.push(path); }
    if (same && !changed.length) return { dir, name: there, base: name, old: old.files, changed };
    return { name: Core.freeName(name, have), base: name, old: {}, changed };
  }
  return { name: Core.freeName(name, have), base: name, old: {}, changed: [] };
}
async function saveFolder(pick) {
  let dir = pick ? null : await Store.kept('folder');
  if (dir && await dir.queryPermission(RW) !== 'granted' && await dir.requestPermission(RW) !== 'granted') { say(T('gd_noFolder')); return; }
  if (dir) try { for await (const _ of dir.keys()) break; } catch { dir = null; }      // moved, renamed or on a drive that is not here
  if (!dir) { dir = await showDirectoryPicker({ id: 'sharh', startIn: 'documents', ...RW }); await Store.keep('folder', dir); }
  const guide = await ready(), root = /^(sharh|شرح)$/i.test(dir.name) ? dir : await dir.getDirectoryHandle('Sharh', { create: true });
  const to = await place(root, guide), into = to.dir || await root.getDirectoryHandle(to.name, { create: true }), wrote = { ...to.old };
  const note = () => edit(x => { x.folder = { base: to.base, name: to.name, files: wrote }; });
  try {
    const fresh = new Set();
    for await (const [path, blob] of files(guide)) {
      const f = await (await dirFor(into, path, true)).getFileHandle(path.split('/').at(-1), { create: true }), w = await f.createWritable(); await w.write(blob); await w.close(); const got = await f.getFile(); wrote[path] = [got.size, got.lastModified]; fresh.add(path);
    }
    for (const path of Object.keys(to.old)) if (!fresh.has(path)) { await (await dirFor(into, path)).removeEntry(path.split('/').at(-1)).catch(() => {}); delete wrote[path]; }   // pictures of steps that are gone
  } finally { await note(); }
  const where = `${root === dir ? dir.name : dir.name + ' › Sharh'} › ${to.name}`;
  say(to.changed.length ? T('gd_beside', to.changed.slice(0, 3).join(', '), where) : T('gd_saved', where)); folderLine();
}
async function folderLine() { const d = await Store.kept('folder'); $('folderNow').textContent = d ? T('gd_folderNow', d.name) : T('gd_folderHow'); $('folderPick').hidden = !d; }
$('folder').onclick = busy(() => saveFolder(false)); $('folderPick').onclick = busy(() => saveFolder(true));

/* ---- steps from the pages of the project ---- */
let items = [];
const groups = marks => { const out = []; for (const m of marks) if (m.group && out.length) out.at(-1).push(m); else out.push([m]); return out; };
async function pagesList() {
  items = await Store.items(g.projectId); const all = await chrome.storage.local.get(items.map(i => Store.marksKey(i))); for (const i of items) i.marks = all[Store.marksKey(i)]?.marks || [];
  $('pages').replaceChildren(...items.map(it => { const n = groups(it.marks).length; return el('label', {}, el('input', { type: 'checkbox', value: it.id, checked: true }), el('span', { dir: 'auto', textContent: it.title || it.url || '' }), el('small', { textContent: !n ? T('noSteps') : n === 1 ? T('oneStep') : T('nSteps', n) })); }));
  $('collect').hidden = !items.length; if (!items.length) $('pages').textContent = T('gd_noPages');
}
// Pictures in the Library are already here, so their marks only need their places worked out.
async function fromPicture(it) {
  const bmp = await createImageBitmap(it.blob), w = bmp.width, h = bmp.height, view = [1200, 1200 * h / w], k = w / 1200, at = p => [p[0] * view[0], p[1] * view[1], ...p.slice(2)];
  const rectOf = m => { const p = m.target?.pts?.map(at); if (!p) return { x: 0, y: 0, w: view[0], h: view[1] }; const x = Math.min(...p.map(q => q[0])), y = Math.min(...p.map(q => q[1])); return { x, y, w: Math.max(...p.map(q => q[0])) - x, h: Math.max(...p.map(q => q[1])) - y }; };
  const data = (m, earlier) => { const o = { id: m.id, type: m.type, color: m.color, width: 5 * (m.th || 1), ...(earlier && { earlier }) }, p = m.target?.pts?.map(at); if (m.target?.frac === false) return null;
    return m.type === 'highlight' ? { ...o, lines: [rectOf(m)], dark: false } : m.type === 'arrow' ? { ...o, from: p[0], to: p[1] } : m.type === 'pen' ? { ...o, pts: p } : m.type === 'text' ? { ...o, at: p[0], text: m.text, scale: m.fs || 1 } : m.type === 'box' ? { ...o, rect: rectOf(m) } : /^(focus|zoom)$/.test(m.type) ? (earlier ? null : { ...o, type: 'focus', rect: rectOf(m), radius: 14, dim: settings.dim / 100, blur: m.type === 'zoom' ? 0 : settings.blur }) : null; };
  const c = new OffscreenCanvas(w, h), x = c.getContext('2d'); x.drawImage(bmp, 0, 0); const covers = it.marks.filter(m => m.type === 'blur' && !m.shown).map(rectOf); GuideDraw.cover(x, bmp, covers, k); bmp.close();
  const shot = Store.id(); await Store.putShot({ id: shot, guideId: g.id, blob: covers.length ? await c.convertToBlob({ type: 'image/png' }) : it.blob });
  const list = groups(it.marks), base = { shot, w, h, view, url: it.url || '', pageTitle: it.title || '', pageText: '', hid: false }, before = [];
  const steps = (list.length ? list : [[]]).map(batch => { const lead = batch.find(m => m.type === 'text') || batch[0], was = before.map(m => data(m, true)).filter(Boolean); before.push(...batch);
    return { ...base, id: Store.id(), auto: { act: lead ? (lead.type === 'text' ? 'said' : lead.type) : 'look', label: lead ? lead.text || '' : it.title || '' }, note: batch.map(m => m.note?.trim()).filter(Boolean).join('\n\n'), off: !!batch.length && batch.every(m => m.type === 'reset' || (m.type === 'blur' && !m.shown)), marks: [...was, ...batch.map(m => data(m)).filter(Boolean)] }; });
  await edit(s => { s.steps.push(...steps); });
}
async function loaded(id) { for (let i = 0; i < 300; i++) { const t = await chrome.tabs.get(id).catch(() => null); if (!t) return false; if (t.status === 'complete' && !t.pendingUrl) return true; await wait(100); } return true; }
$('collect').onclick = busy(async () => {
  const want = new Set([...$('pages').querySelectorAll('input:checked')].map(i => i.value)), list = items.filter(i => want.has(i.id)); if (!list.length) return;
  // Chrome lets Sharh take pictures of pages it opens by itself only with this permission. Asked here, straight from the click.
  const may = !list.some(i => i.type === 'page') || await chrome.permissions.request({ origins: ['<all_urls>'] }).catch(() => false), me = await chrome.tabs.getCurrent(); let bad = 0;
  await flush();
  for (const [i, it] of list.entries()) {
    say(T('gd_working', i + 1, list.length), true);
    if (it.type === 'image') { await fromPicture(it); continue; }
    const words = async lost => { for (const b of groups(it.marks).length ? groups(it.marks) : [[]]) { const m = b[0]; await edit(x => { x.steps.push({ id: Store.id(), marks: [], view: [1, 1], lost, auto: { act: m ? (m.type === 'text' ? 'said' : m.type) : 'open', label: m ? m.text || m.target?.quote || '' : it.title || '', full: m?.target?.full || '' }, note: b.map(k => k.note?.trim()).filter(Boolean).join('\n\n'), url: Core.safeUrl(it.url, hide(), how().find), pageTitle: it.title || '', pageText: '', off: !!m && b.every(k => k.type === 'reset' || k.type === 'blur') }); }); } };
    if (it.type !== 'page' || !may) { await words(false); if (it.type === 'page') bad++; continue; }
    const tab = await chrome.tabs.create({ url: it.url, active: true, windowId: me.windowId }); let got = null;
    try {
      if (await loaded(tab.id)) {
        await send({ type: 'watch', tab: tab.id }); await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['shared.js', 'guard.js', 'guide-core.js', 'guide-page.js'] });
        [{ result: got }] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, args: [g.id], func: id => __sharhGuide.take(id) });
      }
    } catch (e) { console.warn(e); }
    await chrome.tabs.remove(tab.id).catch(() => {}); g = await Store.guide(g.id);
    if (got?.stopped) break; if (!got || got.error || !(got.n + got.lost)) { bad++; await words(true); }
  }
  await chrome.tabs.update(me.id, { active: true }); $('more').open = false; render(); say(bad ? T('gd_someBad', bad) : T('gd_look'));
});

/* ---- start ---- */
async function open() {
  const q = new URLSearchParams(location.search).get('new');
  if (q) { const p = await Store.project(q); if (p) { const made = await Store.addGuide(p.id, { title: p.name, lang: Sharh.lang }); history.replaceState(null, '', 'guide.html#' + made.id); announce(); } }
  g = await Store.guide(location.hash.slice(1)) || (await Store.guides())[0]; if (!g) { location.href = 'library.html'; return; }
  const used = new Set(g.steps.map(s => s.shot)); for (const id of await Store.shotIds(g.id)) if (!used.has(id)) await Store.run('shots', 'readwrite', s => s.delete(id));   // pictures of steps you removed
  render(); pagesList(); folderLine();
}
const announce = () => send({ type: 'library-changed', to: 'all' });
const speak = () => { Sharh.pickLang(settings); Sharh.apply(); $('back').textContent = T('gd_back'); };
let againT;
chrome.runtime.onMessage.addListener(m => { if (m.type !== 'guide-changed' || m.id !== g?.id || document.body.classList.contains('busy')) return; clearTimeout(againT); againT = setTimeout(async () => { await flush(); g = await Store.guide(g.id); render(); }, 200); });
chrome.storage.local.onChanged.addListener(c => { if (!c.settings) return; settings = Sharh.merge(c.settings.newValue); SharhGuard.words(settings.guard.words); if (Sharh.lang !== settings.lang && settings.lang) speak(); render(); });
addEventListener('hashchange', async () => { await flush(); open(); });
Sharh.settings().then(s => { settings = s; SharhGuard.words(s.guard.words); speak(); open(); });
