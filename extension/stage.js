// The Stage: X posts, snapshots, images and clips on one page, with the same overlay on top.
const T = Sharh.t;
let projectId = null, myTab = null;
const $ = id => document.getElementById(id);
const overlay = globalThis.__sharh;
const X_WIDTH = 550;
let items = [], current = null, media = null;
const urls = new Map();
const urlOf = it => { if (!urls.has(it.id)) urls.set(it.id, URL.createObjectURL(it.blob)); return urls.get(it.id); };
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const say = text => { $('msg').textContent = text; };

async function refresh(selectId = location.hash.slice(1)) {
  const before = new Set(items.map(i => i.id));
  items = (await Store.items(projectId)).filter(i => i.type !== 'page');
  const fresh = items.find(i => !before.has(i.id));
  const id = before.size && fresh && selectId === current?.id ? fresh.id : selectId || current?.id;
  const target = items.find(i => i.id === id) || items[0] || null;
  if (target?.id !== current?.id || !target) await show(target);
  drawList();
}

function drawList() {
  $('list').replaceChildren(...items.map((it, i) => {
    const thumb = el('div', { className: 'thumb' });
    if (it.type === 'image') thumb.append(el('img', { src: urlOf(it), alt: '' }));
    else if (it.type === 'video') thumb.append(el('video', { src: urlOf(it) + '#t=0.5', muted: true, preload: 'metadata' }));
    else thumb.textContent = '𝕏';
    const act = (label, text, fn, disabled) => el('button', { type: 'button', title: label, ariaLabel: label, textContent: text, disabled, onclick: e => { e.stopPropagation(); fn(); } });
    const li = el('li', { onclick: () => show(it) }, thumb,
      el('button', { type: 'button', className: 'cap', dir: 'auto', textContent: `${i + 1}. ${it.title || ''}`, title: it.title || '' }),
      el('div', { className: 'acts' },
        act(T('up'), '↑', () => swap(i, i - 1), i === 0), act(T('down'), '↓', () => swap(i, i + 1), i === items.length - 1),
        act(T('remove'), '✕', () => removeItem(it))));
    li.setAttribute('aria-current', it.id === current?.id);
    return li;
  }));
}
async function swap(a, b) {
  const x = items[a], y = items[b];
  [x.order, y.order] = [y.order, x.order];
  await Store.put(x); await Store.put(y);
  refresh();
}
async function removeItem(it) {
  if (!confirm(T('removeAsk', it.title || ''))) return;
  await Store.remove(it);
  if (urls.has(it.id)) { URL.revokeObjectURL(urls.get(it.id)); urls.delete(it.id); }
  history.replaceState(null, '', location.search); refresh('');
}

const slides = new Map();                             // items kept loaded: the current one and its neighbours
function slide(it) {
  let s = slides.get(it.id);
  if (s) return s;
  const theme = document.documentElement.classList.contains('light') ? 'light' : 'dark';
  const m = it.type === 'x' ? el('iframe', { scrolling: 'no', title: it.title || 'X post', allow: 'autoplay; fullscreen; encrypted-media; picture-in-picture', src: `https://platform.twitter.com/embed/Tweet.html?id=${it.xid}&theme=${theme}&dnt=true&conversation=none` })
    : it.type === 'video' ? el('video', { src: urlOf(it), controls: true, playsInline: true, preload: 'auto' }) : el('img', { src: urlOf(it), alt: it.title || '' });
  s = { media: m, wrap: el('div', { className: 'slide off' }, it.type === 'x' ? el('div', { className: 'xwrap' }, m) : m), height: 600, type: it.type };
  $('canvas').querySelector('.empty')?.remove();
  slides.set(it.id, s); $('canvas').append(s.wrap);
  return s;
}
async function show(it, atEnd = false) {
  current = it; if (it) history.replaceState(null, '', location.search + '#' + it.id); media = null;
  const canvas = $('canvas');
  if (!it) {
    if (overlay.open) overlay.toggle();
    slides.clear(); canvas.replaceChildren(el('div', { className: 'empty' },
      el('h2', { textContent: T('emptyP') }),
      el('p', { textContent: T('emptyP1') }),
      el('p', { textContent: T('emptyP2') })));
    return;
  }
  const s = slide(it);
  for (const o of slides.values()) if (o !== s) { o.wrap.classList.add('off'); o.media.removeAttribute('id'); if (o.media.tagName === 'VIDEO') o.media.pause(); }
  s.wrap.classList.remove('off'); s.media.id = 'media'; media = s.media;
  const at = items.findIndex(i => i.id === it.id), near = [items[at + 1], items[at - 1]].filter(Boolean);
  for (const [id, o] of slides) if (id !== it.id && !near.some(n => n.id === id)) { o.wrap.remove(); slides.delete(id); }
  for (const n of near) slide(n).wrap.classList.add('off');      // ready before you get there, so nothing loads on camera
  fit(); drawList();
  await overlay.setPage('stage:' + it.id, atEnd);
  if (!overlay.open) overlay.toggle();
}
// X renders posts at 550px wide; scale the post up so it fills the frame.
function fit() {
  const c = $('canvas'), beside = !document.documentElement.classList.contains('presenting') && /left|right/.test(document.documentElement.dataset.bar) ? 240 : 48, room = c.clientHeight - (document.documentElement.classList.contains('presenting') ? 48 : 160);
  for (const s of slides.values()) {
    if (s.type !== 'x') continue;
    const k = Math.max(0.5, Math.min(room / s.height, (c.clientWidth - beside) / X_WIDTH, 2.4));
    Object.assign(s.media.style, { width: X_WIDTH + 'px', height: s.height + 'px', transform: `scale(${k})` });
    Object.assign(s.media.parentElement.style, { width: X_WIDTH * k + 'px', height: s.height * k + 'px' });
  }
}
addEventListener('resize', fit);
addEventListener('message', e => {
  if (e.origin !== 'https://platform.twitter.com') return;
  const s = [...slides.values()].find(o => o.media.contentWindow === e.source), m = e.data?.['twttr.embed'];
  if (s && m?.method === 'twttr.private.resize' && m.params?.[0]?.height) { s.height = m.params[0].height; fit(); }
});

overlay.setGutter($('rail').offsetWidth);
overlay.hooks.present = on => { document.documentElement.classList.toggle('presenting', on); fit(); };
overlay.hooks.side = side => { const d = document.documentElement.dataset; if (d.bar !== side) { d.bar = side; fit(); } };   // the picture leaves room for the toolbar
overlay.hooks.state = () => current?.title;
overlay.hooks.end = dir => {
  const next = items[items.findIndex(i => i.id === current?.id) + dir];
  if (next) show(next, dir < 0);
};

/* ---- adding things ---- */
async function addText(text) {
  const it = await Store.addLink(projectId, text);
  if (!it) { say(T('badLink')); return false; }
  say('');
  if (it.type === 'page') { chrome.runtime.sendMessage({ type: 'library' }); return true; }   // pages open in their own tab, from the Library
  await refresh(it.id);
  return true;
}
async function addFiles(files) {
  try {
    const { last, skipped } = await Store.addFiles(projectId, files);
    say(skipped ? T('badType') : '');
    if (last) refresh(last.id);
  } catch (e) { say(T(e?.name === 'QuotaExceededError' ? 'full' : 'failed')); }
}
$('add').onsubmit = async e => { e.preventDefault(); if (await addText($('link').value)) $('link').value = ''; };
$('pick').onclick = () => $('files').click();
$('files').onchange = e => { addFiles([...e.target.files]); e.target.value = ''; };
addEventListener('paste', e => {
  if (overlay.presenting) return;
  if (e.composedPath()[0].isContentEditable) return;
  if (e.clipboardData.files.length) { e.preventDefault(); addFiles([...e.clipboardData.files]); }
  else if (e.target.id !== 'link') addText(e.clipboardData.getData('text'));
});
addEventListener('dragover', e => { e.preventDefault(); document.documentElement.classList.add('drop'); });
addEventListener('dragleave', e => { if (!e.relatedTarget) document.documentElement.classList.remove('drop'); });
addEventListener('drop', e => {
  e.preventDefault(); document.documentElement.classList.remove('drop');
  if (e.dataTransfer.files.length) addFiles([...e.dataTransfer.files]); else addText(e.dataTransfer.getData('text'));
});
$('bg').onclick = () => {
  const light = document.documentElement.classList.toggle('light');
  localStorage.light = light ? '1' : ''; label();
  for (const [id, s] of slides) if (s.type === 'x') { s.wrap.remove(); slides.delete(id); }
  if (current) show(current);
};
const label = () => { $('bg').textContent = document.documentElement.classList.contains('light') ? T('darkBg') : T('lightBg'); };
document.documentElement.classList.toggle('light', !!localStorage.light);
$('back').onclick = () => chrome.runtime.sendMessage({ type: 'library' });
async function enter(m) {
  const it = items.find(i => i.id === m.item);
  if (it && it.id !== current?.id) await show(it, m.dir < 0);
  overlay.hear({ type: 'enter', dir: m.dir });
}
chrome.runtime.onMessage.addListener(m => {
  if (m.type === 'library-changed') { refresh(current?.id); return; }
  if (m.to !== myTab) return;
  if (m.type === 'toggle') { if (current) overlay.toggle(); } else if (m.type === 'enter') enter(m); else overlay.hear(m);
});
addEventListener('hashchange', () => { if (location.hash.slice(1) !== current?.id) refresh(); });
chrome.storage.local.onChanged.addListener(c => { if (c.settings && c.settings.newValue?.lang !== c.settings.oldValue?.lang) words(c.settings.newValue); });
function words(s) { Sharh.pickLang(s); Sharh.apply(); label(); }
(async () => {
  myTab = (await chrome.tabs.getCurrent()).id;
  words(await Sharh.settings());
  projectId = new URLSearchParams(location.search).get('p') || (await chrome.storage.local.get('lastProject')).lastProject;
  let p = projectId && await Store.project(projectId);
  if (!p) p = (await Store.projects())[0] || await Store.addProject(T('first'));
  projectId = p.id; $('project').textContent = p.name || T('untitled'); document.title = 'Sharh · ' + (p.name || T('untitled'));
  await refresh();
  const hi = await chrome.runtime.sendMessage({ type: 'hello-stage' }).catch(() => null);
  if (hi?.run) enter({ item: hi.item || current?.id, dir: hi.dir || 1 });
})();
