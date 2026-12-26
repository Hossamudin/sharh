const $ = id => document.getElementById(id);
const T = Sharh.t, LOOSE = 'loose';
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(Boolean)); return e; };
const send = m => chrome.runtime.sendMessage(m).catch(() => null);
let projects = [], items = [], guides = [], marks = {}, here = decodeURIComponent(location.hash.slice(1)), query = '', msgT;
const urls = new Map();
const urlOf = (key, blob) => { const old = urls.get(key); if (old?.size === blob.size) return old.url; if (old) URL.revokeObjectURL(old.url); const url = URL.createObjectURL(blob); urls.set(key, { url, size: blob.size }); return url; };
const say = text => { $('msg').textContent = text; clearTimeout(msgT); if (text) msgT = setTimeout(() => { $('msg').textContent = ''; }, 8000); };
const nameOf = p => p.name || T('untitled');
const stepsOf = it => marks[it.key || Store.marksKey(it)]?.marks || [];
const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
const count = list => { const n = list.filter((m, i) => !m.group || !i).length; return !n ? T('noSteps') : n === 1 ? T('oneStep') : T('nSteps', n); };

/* ---- data ---- */
async function refresh() {
  [projects, items, guides] = await Promise.all([Store.projects(), Store.allItems(), Store.guides()]);
  marks = Object.fromEntries(Object.entries(await chrome.storage.local.get()).filter(([k]) => /^(page|stage):/.test(k)));
  if (here !== LOOSE && !projects.some(p => p.id === here)) here = projects[0]?.id || LOOSE;
  render();
}
function loose() {
  const kept = new Set(items.filter(i => i.type === 'page').map(i => Store.marksKey(i)));
  return Object.entries(marks).filter(([k]) => k.startsWith('page:') && !kept.has(k)).sort((a, b) => b[1].at - a[1].at)
    .map(([key, e]) => ({ id: key, key, type: 'page', loose: true, url: e.url || key.slice(5), title: e.title || key.slice(5) }));
}
const current = () => projects.find(p => p.id === here);
const mine = () => items.filter(i => i.projectId === here);

/* ---- screen ---- */
function render() {
  const p = current(), found = query ? [...items, ...loose()].filter(i => [i.title, i.url, ...stepsOf(i).flatMap(m => [m.text, m.note, m.target?.full])].some(x => x?.toLowerCase().includes(query))) : null;
  const other = loose(), list = found || (p ? mine() : other), inProject = !!p && !found;
  const nav = (id, text, n) => { const b = el('button', { type: 'button', onclick: () => go(id) }, el('span', { textContent: text, dir: 'auto' }), el('span', { textContent: n || '' })); b.setAttribute('aria-current', id === here && !found); return b; };
  $('list').replaceChildren(...projects.map(x => nav(x.id, nameOf(x), items.filter(i => i.projectId === x.id).length)), projects.length ? el('hr') : '', nav(LOOSE, T('loose'), other.length));
  for (const id of ['name', 'add', 'notes', 'openAll', 'present', 'copy', 'guide', 'export', 'del']) $(id).hidden = !inProject;
  $('title').hidden = inProject; $('title').textContent = found ? `${T('search')}: ${query}` : T('loose');
  $('hint').hidden = inProject || !!found || !other.length; $('hint').textContent = T('looseHint');
  if (inProject) {
    if (document.activeElement !== $('name')) $('name').value = p.name;
    if (document.activeElement !== $('notes')) $('notes').value = p.notes;
    for (const id of ['openAll', 'present', 'copy']) $(id).disabled = !list.length;
  }
  $('grid').replaceChildren(...list.map((it, i) => card(it, i, list, inProject)));
  // Guides are made from the steps, and open on a page of their own.
  const books = found ? guides.filter(g => g.title.toLowerCase().includes(query)) : inProject ? guides.filter(g => g.projectId === p.id) : [];
  $('guides').hidden = !books.length; $('guides').replaceChildren(el('h2', { textContent: T('gd_list') }), ...books.map(g => {
    const x = el('button', { type: 'button', className: 'quiet', textContent: '✕', title: T('del'), onclick: async () => { if (confirm(T('gd_delAsk', g.title || T('guideB')))) { await Store.removeGuide(g.id); refresh(); } } }); x.setAttribute('aria-label', T('del'));
    return el('div', {}, el('a', { className: 'btn', href: 'guide.html#' + g.id, dir: 'auto' }, el('span', { textContent: g.title || T('guideB') }), el('small', { textContent: count(g.steps.filter(s => !s.off)) })), x);
  }));
  $('empty').hidden = !!list.length || !!books.length;
  if (!list.length) $('empty').replaceChildren(...(found ? [el('h2', { textContent: T('noHits', query) })] : p
    ? [el('h2', { textContent: T('emptyP') }), el('p', { textContent: T('emptyP1') }), el('p', { textContent: T('emptyP2') })]
    : [el('p', { textContent: T('looseNone') }), el('p', { textContent: T('emptyP2') })]));
}
function card(it, i, list, inProject) {
  const steps = stepsOf(it), pic = el('button', { type: 'button', className: 'thumb', onclick: () => openOne(it) });
  pic.setAttribute('aria-label', it.title || '');
  if (it.thumb) pic.append(el('img', { src: urlOf(it.id + 't', it.thumb), alt: '' }));
  else if (it.type === 'image') pic.append(el('img', { src: urlOf(it.id, it.blob), alt: '' }));
  else if (it.type === 'video') pic.append(el('video', { src: urlOf(it.id, it.blob) + '#t=0.5', muted: true, preload: 'metadata' }));
  else pic.append(el('b', { textContent: it.type === 'x' ? '𝕏' : (host(it.url)[0] || '?').toUpperCase() }));
  const act = (label, text, fn, disabled) => { const b = el('button', { type: 'button', title: label, textContent: text, disabled, onclick: fn }); b.setAttribute('aria-label', label); return b; };
  const acts = el('div', { className: 'acts' });
  if (inProject) acts.append(act(T('earlier'), '‹', () => shift(i, i - 1), !i), act(T('later'), '›', () => shift(i, i + 1), i === list.length - 1), act(T('remove'), '✕', () => drop(it)));
  else if (it.loose) {
    if (projects.length) { const sel = el('select', { onchange: () => adopt(it, sel.value) }, el('option', { value: '', textContent: T('moveTo') }), ...projects.map(p => el('option', { value: p.id, textContent: nameOf(p) }))); acts.append(sel); }
    acts.append(act(T('forget'), '✕', async () => { if (confirm(T('removeAsk', it.title))) { await chrome.storage.local.remove(it.key); refresh(); } }));
  }
  const kind = it.type === 'x' ? 'X' : it.type === 'page' ? host(it.url) : '';
  const li = el('li', { className: 'card' }, pic, el('div', { className: 'about' }, el('span', { className: 'no', textContent: inProject ? i + 1 : '' }),
    el('span', { className: 'name', textContent: it.title || '', title: it.title || '', dir: 'auto' }), el('span', { className: 'info', textContent: [kind, count(steps)].filter(Boolean).join(' · ') })), acts);
  if (inProject) {
    li.draggable = true;
    li.ondragstart = e => { e.dataTransfer.setData('text/sharh', i); e.dataTransfer.effectAllowed = 'move'; li.classList.add('lift'); };
    li.ondragend = () => li.classList.remove('lift');
    li.ondragover = e => { if (e.dataTransfer.types.includes('text/sharh')) { e.preventDefault(); li.classList.add('over'); } };
    li.ondragleave = () => li.classList.remove('over');
    li.ondrop = e => { if (!e.dataTransfer.types.includes('text/sharh')) return; e.preventDefault(); e.stopPropagation(); shift(+e.dataTransfer.getData('text/sharh'), i); };
  }
  return li;
}
function go(id) { here = id; query = ''; $('search').value = ''; say(''); history.replaceState(null, '', '#' + id); if (id !== LOOSE) chrome.storage.local.set({ lastProject: id }); render(); }
async function shift(from, to) {
  const list = mine(); if (from === to || !list[from] || !list[to]) return;
  list.splice(to, 0, ...list.splice(from, 1));
  const orders = list.map(i => i.order).sort((a, b) => a - b);
  for (const [n, it] of list.entries()) { const o = n && orders[n] <= orders[n - 1] ? (orders[n] = orders[n - 1] + 1) : orders[n]; if (it.order !== o) await Store.put({ ...it, order: o }); }
  refresh();
}
async function drop(it) {
  if (it.type !== 'page' && !confirm(T('removeAsk', it.title))) return;   // a page keeps its marks, so removing it loses nothing
  await Store.remove(it); refresh();
}
async function adopt(it, projectId) { if (!projectId) return; await Store.add(projectId, { type: 'page', url: it.url, title: it.title }); refresh(); }

/* ---- opening pages with their marks already on them ---- */
// Ask only for the sites in question. Must run straight from the click, before any waiting.
function allow(list) {
  const hosts = new Set(list.filter(i => i.type === 'page').map(i => new URL(i.url)).map(u => (/^[\d.]+$|^localhost$/.test(u.hostname) ? u.hostname : '*.' + u.hostname.replace(/^www\./, ''))));
  if (!hosts.size) return Promise.resolve(true);
  return chrome.permissions.request({ origins: [...hosts].map(h => `*://${h}/*`) }).catch(() => false);
}
async function openOne(it) {
  const ok = await allow([it]);
  if (it.loose) { chrome.tabs.create({ url: it.url }).then(t => ok && send({ type: 'watch', tab: t.id })); } else send({ type: 'open', id: it.id });
  if (!ok) say(T('denied'));
}
async function run(present) { const ok = await allow(mine()); send({ type: 'run', projectId: here, present }); if (!ok) say(T('denied')); }
$('openAll').onclick = () => run(false);
$('present').onclick = () => run(true);

/* ---- adding ---- */
const full = e => say(e?.name === 'QuotaExceededError' ? T('full') : T('failed'));
async function addText(text) { const it = await Store.addLink(here, text); say(it ? '' : T('badLink')); if (it) refresh(); return !!it; }
async function addFiles(files) {
  if (here === LOOSE) { here = (await Store.addProject('')).id; }
  try { const { skipped } = await Store.addFiles(here, files); say(skipped ? T('badType') : ''); } catch (e) { full(e); }
  refresh();
}
$('new').onclick = async () => { const p = await Store.addProject(''); go(p.id); await refresh(); $('name').focus(); };
$('add').onsubmit = async e => { e.preventDefault(); if ($('link').value.trim() && await addText($('link').value)) $('link').value = ''; };
$('pick').onclick = () => $('files').click();
$('files').onchange = e => { addFiles([...e.target.files]); e.target.value = ''; };
addEventListener('paste', e => {
  if (e.clipboardData.files.length) { e.preventDefault(); addFiles([...e.clipboardData.files]); }
  else if (!/^(INPUT|TEXTAREA)$/.test(e.target.tagName) && current()) addText(e.clipboardData.getData('text'));
});
addEventListener('dragover', e => { if (!e.dataTransfer.types.includes('text/sharh')) { e.preventDefault(); document.documentElement.classList.add('drop'); } });
addEventListener('dragleave', e => { if (!e.relatedTarget) document.documentElement.classList.remove('drop'); });
addEventListener('drop', e => {
  e.preventDefault(); document.documentElement.classList.remove('drop');
  const files = [...e.dataTransfer.files], pack = files.find(f => /\.sharh$/i.test(f.name));
  if (pack) bring(pack); else if (files.length) addFiles(files); else if (current() && e.dataTransfer.getData('text')) addText(e.dataTransfer.getData('text'));
});

/* ---- project details ---- */
let saveT;
const saveSoon = () => { const id = here; clearTimeout(saveT); saveT = setTimeout(async () => { const p = await Store.project(id); if (p && id === here) { await Store.putProject({ ...p, name: $('name').value.trim(), notes: $('notes').value }); refresh(); } }, 350); };
$('name').oninput = $('notes').oninput = saveSoon;
$('name').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
$('search').oninput = e => { query = e.target.value.trim().toLowerCase(); render(); };
$('del').onclick = async () => { const p = current(); if (confirm(T('delAsk', nameOf(p)))) { await Store.removeProject(p.id); here = ''; refresh(); } };
$('guide').onclick = () => { location.href = 'guide.html?new=' + here; };
$('copy').onclick = async () => {
  const text = mine().map(it => {
    const lines = stepsOf(it).filter(m => m.target?.kind === 'text' || m.type === 'text' || m.note).map(m => `- ${(m.target?.full || m.text || T('s_' + m.type)).replace(/\s+/g, ' ').trim()}${m.note ? ` (${m.note.trim()})` : ''}`);
    return lines.length ? `${it.title}\n${it.url || ''}\n${lines.join('\n')}` : '';
  }).filter(Boolean).join('\n\n');
  if (!text) { say(T('noText')); return; }
  await navigator.clipboard.writeText(text); say(T('copied'));
};
const download = (blob, name) => { const a = el('a', { href: URL.createObjectURL(blob), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); };
$('export').onclick = async () => download(await Store.pack([here]), `${nameOf(current()).replace(/[\\/:*?"<>|]+/g, ' ')}.sharh`);
$('backup').onclick = async () => download(await Store.pack(), `Sharh backup ${new Date().toISOString().slice(0, 10)}.sharh`);
async function bring(f) {
  try { const names = await Store.unpack(await f.text()); await refresh(); say(T('imported', names.join(', ') || '0')); } catch (e) { if (e?.name === 'QuotaExceededError') full(e); else say(T('badFile')); }
}
$('import').onclick = () => $('file').click();
$('file').onchange = e => { if (e.target.files[0]) bring(e.target.files[0]); e.target.value = ''; };
$('help').onclick = () => chrome.tabs.create({ url: 'welcome.html' });
$('practice').onclick = $('newGo').onclick = () => chrome.runtime.sendMessage({ type: 'icon-practice' });
// One quiet line for people who had Sharh before there was a practice page.
$('newNo').onclick = () => { chrome.storage.local.set({ news: 'seen' }); $('search').focus(); };
const news = () => chrome.storage.local.get('news').then(g => { $('news').hidden = g.news !== 'practice'; }); news();
$('keys').onclick = () => chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
$('lang').onclick = async () => { const s = await Sharh.settings(); s.lang = Sharh.lang === 'ar' ? 'en' : 'ar'; await chrome.storage.local.set({ settings: s }); words(s); render(); };
const words = s => { Sharh.pickLang(s); Sharh.apply(); document.title = 'Sharh · ' + T('library'); };

let calm;
const later = () => { clearTimeout(calm); calm = setTimeout(refresh, 150); };
chrome.runtime.onMessage.addListener(m => { if (m.type === 'library-changed') later(); });
chrome.storage.local.onChanged.addListener(c => { if (c.news) news(); if (Object.keys(c).some(k => /^(page|stage):/.test(k))) later(); });
addEventListener('hashchange', () => { here = location.hash.slice(1); refresh(); });
Sharh.settings().then(s => { words(s); refresh(); });
