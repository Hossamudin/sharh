importScripts('shared.js', 'store.js');
const FILES = ['shared.js', 'guard.js', 'cursor.js', 'select.js', 'pen.js', 'quiet.js', 'freeze.js', 'dock.js', 'desk.js', 'overlay.js'];
const HOME = chrome.runtime.getURL('');
const LIB = HOME + 'library.html', STAGE = HOME + 'stage.html', NOTES = HOME + 'notes.html', WELCOME = HOME + 'welcome.html', PRACTICE = HOME + 'practice.html';

/* What is going on right now. Chrome stops this script when idle, so it is kept in session storage and changed one step at a time. */
let queue = Promise.resolve();
function change(fn) {
  const job = queue.then(async () => {
    const s = { open: [], tabs: {}, stage: null, run: null, rec: null, armed: null, fresh: {}, last: null, notes: null, cover: [], ...(await chrome.storage.session.get('s')).s };
    const out = await fn(s);
    await chrome.storage.session.set({ s });
    return out;
  });
  queue = job.catch(() => {});
  return job;
}
const alive = id => chrome.tabs.get(id).then(t => t, () => null);
const front = async id => { const t = await chrome.tabs.update(id, { active: true }); await chrome.windows.update(t.windowId, { focused: true }); return t; };
const announce = msg => chrome.runtime.sendMessage(msg).catch(() => {});
// Web pages hear tab messages; Sharh's own pages hear runtime messages addressed to their tab.
const tell = (tabId, msg) => Promise.all([chrome.tabs.sendMessage(tabId, msg).catch(() => {}), announce({ ...msg, to: tabId })]);

const lines = new Map();                               // one injection at a time per tab, so two can never cancel each other
function inject(tabId, auto) {
  const job = (lines.get(tabId) || Promise.resolve()).then(() => injectNow(tabId, auto));
  lines.set(tabId, job.catch(() => {}));
  return job;
}
async function injectNow(tabId, auto) {
  if (!auto && await Guides.key(tabId)) return;       // while steps are recorded, opening Sharh means stop
  const target = { tabId };
  if (auto) await chrome.scripting.executeScript({ target, func: () => { globalThis.__sharhAuto = true; } });
  // The toolbar stays off the page while the second window has it: say so first, or it would show for a moment.
  if ((await chrome.storage.local.get('barAway')).barAway && (await change(s => s.notes))) await chrome.scripting.executeScript({ target, func: () => { globalThis.__sharhDesk = true; } });
  await chrome.scripting.executeScript({ target, files: FILES });
}
async function openPage(url, find = url) {
  const [ctx] = (await chrome.runtime.getContexts({ contextTypes: ['TAB'] })).filter(c => c.documentUrl?.startsWith(find));
  if (ctx) { if (url !== find) await chrome.tabs.update(ctx.tabId, { url }); return front(ctx.tabId); }
  return chrome.tabs.create({ url });
}
const library = async projectId => openPage(LIB + (projectId ? '#' + projectId : ''), LIB);

/* ---- the current project ---- */
async function currentProject() {
  const { lastProject } = await chrome.storage.local.get('lastProject');
  const p = (lastProject && await Store.project(lastProject)) || (await Store.projects())[0];
  Sharh.pickLang(await Sharh.settings());
  return p || Store.addProject(Sharh.t('first'));
}
const useProject = id => chrome.storage.local.set({ lastProject: id });
async function capture(windowId, width) {
  const url = await chrome.tabs.captureVisibleTab(windowId, { format: 'png' });
  const blob = await (await fetch(url)).blob();
  if (!width) return { url, blob };
  const bmp = await createImageBitmap(blob), k = Math.min(1, width / bmp.width), c = new OffscreenCanvas(Math.round(bmp.width * k), Math.round(bmp.height * k));
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return { url, blob: await c.convertToBlob({ type: 'image/jpeg', quality: 0.82 }) };
}

/* ---- opening Sharh ---- */
async function openHere(tab) {
  const armed = await change(s => { const a = s.armed === tab.id; s.armed = null; return a; }), own = tab.url?.startsWith(HOME);
  if (armed) { if (own) announce({ type: 'armed', to: tab.id }); else tell(tab.id, { type: 'armed' }); return; }
  if (own) { if (!await Guides.key(tab.id)) announce({ type: 'toggle', to: tab.id }); return; }
  try { await inject(tab.id); }
  catch {                                             // the Web Store, PDFs from disk, browser pages
    if (/^(https?|file):/.test(tab.url || '')) try { await picture(tab); return; } catch { /* not allowed either */ }
    library();
  }
}
chrome.action.onClicked.addListener(openHere);           // only when the icon has no menu, see icon-back.js
async function picture(tab) {                         // cannot be marked directly: put a picture of it on the Stage instead
  const p = await currentProject(), { blob } = await capture(tab.windowId);
  const it = await Store.add(p.id, { type: 'image', blob, title: tab.title, url: tab.url });
  openPage(`${STAGE}?p=${p.id}#${it.id}`, STAGE);
}
chrome.commands.onCommand.addListener((c, tab) => { if (c === 'open-library') library(); else if (c === 'open-sharh') { Icon.settle(); if (tab) openHere(tab); } });
chrome.runtime.onInstalled.addListener(async ({ reason, previousVersion }) => {
  aiCheck();
  const now = await Sharh.settings(); Sharh.pickLang(now);
  syncSites().then(() => { if (now.guard.every) coverTabs(); });   // an update clears what was registered, and leaves open tabs with the old copy
  if (reason === 'install') { Practice.news(); chrome.tabs.create({ url: PRACTICE }); }
  else if (reason === 'update') Practice.news(previousVersion);
});
chrome.contextMenus.onClicked.addListener(i => (i.menuItemId === 'straight' ? Icon.choose(i.checked) : i.menuItemId === 'help' ? openPage(WELCOME) : library()));

// A reload wipes the page. If Sharh was open there, bring it back (Chrome allows this on the same site, or with permission).
chrome.tabs.onUpdated.addListener(async (tabId, info) => {
  if (!info.status) return;
  const open = await change(s => s.open.includes(tabId)); if (!open) return;
  if (info.status === 'complete') { inject(tabId, true).catch(() => {}); return; }
  // Hide private details as early as Chrome allows, before the rest of Sharh comes back.
  const settings = await Sharh.guard(); if (!settings.guard.on) return;
  const target = { tabId };
  chrome.scripting.executeScript({ target, files: ['guard.js'], injectImmediately: true })
    .then(() => chrome.scripting.executeScript({ target, injectImmediately: true, args: [settings], func: s => globalThis.SharhGuard.set(s) })).catch(() => {});
});
chrome.tabs.onRemoved.addListener(tabId => change(s => {
  s.open = s.open.filter(x => x !== tabId);
  for (const k in s.tabs) if (s.tabs[k] === tabId) delete s.tabs[k];
  if (s.stage === tabId) s.stage = null;
}));

/* ---- sites where private details are always hidden, from the first moment ---- */
const EVERY = '*://*/*', ALWAYS = ['shared.js', 'guard.js', 'always.js'], can = o => chrome.permissions.contains({ origins: [o] });
let syncing = Promise.resolve();
const syncSites = () => (syncing = syncing.then(syncNow, syncNow));
async function syncNow() {
  const { guard } = await Sharh.settings(), every = guard.every && await can(EVERY), matches = every ? [EVERY] : [];
  if (!every) for (const h of guard.sites) if (/^[\w.-]+$/.test(h) && await can(`*://${h}/*`)) matches.push(`*://${h}/*`);
  const have = (await chrome.scripting.getRegisteredContentScripts({ ids: ['always'] })).length;
  if (!matches.length) { if (have) await chrome.scripting.unregisterContentScripts({ ids: ['always'] }); return; }
  // Changed in one step, so a page that opens at this moment is not missed.
  await chrome.scripting[have ? 'updateContentScripts' : 'registerContentScripts']([{ id: 'always', matches, js: ALWAYS, runAt: 'document_start', allFrames: every, matchOriginAsFallback: every, persistAcrossSessions: true }]);
}
// Tabs that are already open: the ones on screen first. A tab that is asleep may never answer, so nothing waits for it.
const coverTab = tabId => chrome.scripting.executeScript({ target: { tabId, allFrames: true }, files: ALWAYS, injectImmediately: true }).catch(() => {});
async function coverTabs() {
  const tabs = (await chrome.tabs.query({})).filter(t => !t.discarded), soon = list => Promise.race([Promise.all(list.map(t => coverTab(t.id))), new Promise(r => setTimeout(r, 1500))]);
  await soon(tabs.filter(t => t.active)); await soon(tabs.filter(t => !t.active));
}
// Going back can bring a page out of memory exactly as it was before hiding was switched on.
chrome.tabs.onUpdated.addListener(async (tabId, info) => {
  if (info.status !== 'complete' || !(await Sharh.settings()).guard.every) return;
  const [got] = await chrome.scripting.executeScript({ target: { tabId }, func: () => !!globalThis.SharhGuard?.awake }).catch(() => []);
  if (got && !got.result) coverTab(tabId);
});
// Taken back in Chrome's own settings: the switch must not go on saying it works.
chrome.permissions.onRemoved.addListener(async () => { const s = await Sharh.settings(); if (s.guard.every && !await can(EVERY)) { s.guard.every = false; await chrome.storage.local.set({ settings: s }); } syncSites(); });
/* ---- the optional AI, in a hidden page of its own ---- */
const aiPage = async () => (await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'] })).length > 0;
let opening = null;
const wakeAi = () => (opening ??= (async () => { if (!await aiPage()) await chrome.offscreen.createDocument({ url: 'ai.html', reasons: ['WORKERS'], justification: 'Runs the optional AI that finds private details, on this computer.' }); })().finally(() => { opening = null; }));
const aiState = async () => (await chrome.storage.local.get('ai')).ai || { state: 'none' };
// A download that was cut off by closing Chrome must not look like it is still running.
const aiCheck = async () => { const s = await aiState(); if (s.state === 'loading' && !await aiPage()) await chrome.storage.local.set({ ai: { state: 'none', why: 'net' } }); };
chrome.runtime.onStartup.addListener(aiCheck);

/* ---- opening and presenting a project ---- */
async function openItem(s, it, windowId, active) {
  if (it.type !== 'page') {
    const url = `${STAGE}?p=${it.projectId}#${it.id}`;
    const have = s.stage && await alive(s.stage);
    if (have) { await chrome.tabs.update(s.stage, { url, ...(active && { active: true }) }); return s.stage; }
    s.stage = (await chrome.tabs.create({ url, active, windowId })).id;
    return s.stage;
  }
  const had = s.tabs[it.id] && await alive(s.tabs[it.id]);
  if (had && had.url && Sharh.keyOf(had.url) === Store.marksKey(it)) { if (active) await front(had.id); inject(had.id, true).catch(() => {}); return had.id; }
  const tab = await chrome.tabs.create({ url: it.url, active, windowId });
  s.tabs[it.id] = tab.id; s.open.push(tab.id); s.fresh[tab.id] = it.id;
  return tab.id;
}
async function startRun(projectId, windowId, present) {
  const items = await Store.items(projectId); if (!items.length) return;
  await change(async s => {
    const order = [];
    s.run = null;
    for (const it of items) if (it.type === 'page' || !order.some(o => o.stage)) order.push({ id: it.id, tab: await openItem(s, it, windowId, false), stage: it.type !== 'page' });
      else order.push({ id: it.id, tab: s.stage, stage: true });
    if (present) s.run = { projectId, order, at: 0 };
    else await front(order[0].tab);
  });
  if (present) goTo(0, 1);
}
async function goTo(at, dir) {
  const now = await change(s => { if (!s.run?.order[at]) return null; s.run.at = at; s.run.dir = dir; return s.run.order[at]; });
  if (!now) return;
  if (!await alive(now.tab)) { goTo(at + dir, dir); return; }
  await front(now.tab);
  if (!now.stage) await inject(now.tab, true).catch(() => {});
  tell(now.tab, { type: 'enter', dir, item: now.id });
}

/* ---- the second window: tools and notes, on the second screen when there is one ---- */
async function openNotes(from) {
  const id = await change(s => { s.last = from; return s.notes; });
  if (id && await chrome.windows.update(id, { focused: true }).catch(() => null)) {
    if (!(await chrome.runtime.getContexts({ contextTypes: ['TAB'] })).some(c => c.windowId === id)) for (const t of await chrome.tabs.query({ windowId: id })) chrome.tabs.reload(t.id);   // it crashed
    tell(from, { type: 'remote', cmd: 'state' }); return;
  }
  const win = await chrome.windows.get((await chrome.tabs.get(from)).windowId), mid = { x: win.left + win.width / 2, y: win.top + win.height / 2 };
  const screens = await chrome.system.display.getInfo(), on = d => mid.x >= d.bounds.left && mid.x < d.bounds.left + d.bounds.width && mid.y >= d.bounds.top && mid.y < d.bounds.top + d.bounds.height;
  const other = screens.find(d => !on(d)), here = screens.find(on) || screens[0], { notesAt } = await chrome.storage.local.get('notesAt');
  const base = { url: NOTES, type: 'popup' }, a = (other || here).workArea, width = Math.min(other ? 620 : 420, a.width), height = Math.min(other ? 860 : 640, a.height);
  const spot = { width, height, left: Math.round(a.left + a.width - width - (other ? (a.width - width) / 2 : 0)), top: Math.round(a.top + (a.height - height) / 2) };
  const fits = notesAt && screens.some(d => notesAt.left >= d.bounds.left - 20 && notesAt.left < d.bounds.left + d.bounds.width - 100 && notesAt.top >= d.bounds.top - 20 && notesAt.top < d.bounds.top + d.bounds.height - 100 && (!other || d.id !== here.id));
  const made = await chrome.windows.create({ ...base, ...(fits ? notesAt : spot) }).catch(() => chrome.windows.create({ ...base, width: 420, height: 640 }));
  await change(s => { s.notes = made.id; });
}
chrome.windows.onRemoved.addListener(id => change(s => { if (s.notes === id) s.notes = null; }));
chrome.windows.onBoundsChanged.addListener(async w => { if (w.type === 'popup' && await change(s => s.notes === w.id)) chrome.storage.local.set({ notesAt: { left: w.left, top: w.top, width: w.width, height: w.height } }); });

/* ---- requests from the overlay and Sharh's own pages ---- */
const name = p => p.name || Sharh.t('untitled');
const pageIn = async (projectId, key) => (await Store.items(projectId)).find(i => i.type === 'page' && Store.marksKey(i) === key);
const DO = {
  async badge(m, tab) {
    if (tab && !m.hid) await change(s => { s.cover = s.cover.filter(x => x !== tab.id); });   // switched off on the page itself
    if (!tab || (!m.text && (await change(s => s.rec))?.tabs.includes(tab.id))) return;   // while steps are recorded the icon counts them
    // The step number, or dots while private details are hidden. Both sit on the icon, outside the page.
    const name = chrome.runtime.getManifest().action.default_title; if (m.hid) Sharh.pickLang(await Sharh.settings());
    chrome.action.setBadgeBackgroundColor({ tabId: tab.id, color: m.hid && !m.text ? '#2fd17a' : '#ffd92e' }); chrome.action.setBadgeTextColor({ tabId: tab.id, color: '#17181c' });
    chrome.action.setBadgeText({ tabId: tab.id, text: m.text || (m.hid ? '•••' : '') }); chrome.action.setTitle({ tabId: tab.id, title: m.hid ? `${name}\n${Sharh.t('guardSign')}` : name });
  },
  hello: (m, tab) => change(async s => {
    const it = s.fresh[tab.id] && await Store.item(s.fresh[tab.id]); delete s.fresh[tab.id];
    if (it && (it.bare || Store.marksKey(it) !== m.key)) {   // a link that redirects: remember where it leads, and its real title
      await Store.put({ ...it, real: m.url, bare: false, title: it.bare ? m.title || it.title : it.title }); announce({ type: 'library-changed' });
    }
    if (!s.open.includes(tab.id)) s.open.push(tab.id);
    const mine = s.run?.order.findIndex(o => o.tab === tab.id) ?? -1;
    return mine < 0 ? { run: false } : { run: true, dir: s.run.at === mine ? s.run.dir : 1 };
  }),
  // The Stage tab holds several items, so it also asks which one is up.
  'hello-stage': (m, tab) => change(s => { s.stage = tab.id; const now = s.run?.order[s.run.at]; return now?.tab === tab.id ? { run: true, dir: s.run.dir, item: now.id } : { run: !!s.run?.order.some(o => o.tab === tab.id) }; }),
  watch: m => change(s => { if (!s.open.includes(m.tab)) s.open.push(m.tab); }).then(() => inject(m.tab, true)).catch(() => {}),
  bye: (m, tab) => change(s => { s.open = s.open.filter(x => x !== tab.id); }),
  arm: (m, tab) => change(s => { s.armed = tab.id; }),
  async projects(m) {
    const all = await Store.projects(), items = await Store.allItems();
    return all.map(p => ({ id: p.id, name: p.name, has: items.some(i => i.projectId === p.id && i.type === 'page' && Store.marksKey(i) === m.key) }));
  },
  async save(m, tab) {
    const p = (m.projectId && await Store.project(m.projectId)) || await Store.addProject(m.name.slice(0, 80));
    const key = Sharh.keyOf(m.url), old = await pageIn(p.id, key), shot = await capture(tab.windowId, 560).catch(() => null);
    const it = { ...(old || {}), type: 'page', url: m.url, title: m.title, ...(shot && { thumb: shot.blob }) };
    const made = old ? (await Store.put(it), it) : await Store.add(p.id, it);
    await change(s => { s.tabs[made.id] = tab.id; });
    await useProject(p.id); announce({ type: 'library-changed' });
    return { name: name(p) };
  },
  async unsave(m) { const p = await Store.project(m.projectId), it = await pageIn(m.projectId, m.key); if (it) await Store.remove(it); announce({ type: 'library-changed' }); return { name: name(p) }; },
  async shot(m, tab) {
    const p = await currentProject(), { blob } = await capture(tab.windowId);
    await Store.add(p.id, { type: 'image', blob, title: m.title, url: m.url }); announce({ type: 'library-changed' });
    return { name: name(p) };
  },
  async grab(m, tab) { if (!(await chrome.tabs.get(tab.id)).active) throw new Error('The page is not in front'); return { url: (await capture(tab.windowId)).url }; },
  async x(m) { const p = await currentProject(); await Store.addLink(p.id, `https://x.com/${m.title.slice(1)}/status/${m.xid}`); announce({ type: 'library-changed' }); return { name: name(p) }; },
  pdf: (m, tab) => picture(tab),
  library: () => library(),
  zoom: async (m, tab) => ({ zoom: await chrome.tabs.getZoom(tab.id) }),
  notes: (m, tab) => openNotes(tab.id),
  open: (m, tab) => change(async s => { s.run = null; const it = await Store.item(m.id); if (it) await openItem(s, it, tab.windowId, true); }),
  run: (m, tab) => startRun(m.projectId, tab.windowId, m.present),
  async 'run-step'(m, tab) {
    const at = await change(s => { const o = s.run?.order, cur = o?.[s.run.at]; return cur && cur.tab === tab.id ? s.run.at + m.dir : null; });
    if (at !== null) goTo(at, m.dir);
  },
  async 'run-stop'() { const run = await change(s => { const r = s.run; s.run = null; return r; }); for (const id of new Set(run?.order.map(o => o.tab))) tell(id, { type: 'leave' }); },
  state: (m, tab) => change(s => { if (tab && (m.presenting || !s.last)) s.last = tab.id; }),
  remote: async m => tell(m.tab, m),
  last: () => change(s => s.last),
  desk: () => change(s => ({ last: s.last, open: [...new Set([s.last, ...s.open, s.stage])].filter(Boolean) })),   // the pages the second window can work with
  async site(m) {
    // Chrome allows the question only straight after a click, so it comes before anything else.
    if (m.on && !await chrome.permissions.request({ origins: [`*://${m.host}/*`] })) return { no: true };
    const s = await Sharh.settings(); s.guard.sites = s.guard.sites.filter(h => h !== m.host); if (m.on) s.guard.sites.push(m.host);
    await chrome.storage.local.set({ settings: s }); await syncSites();
    return { on: m.on };
  },
  async every(m) {
    // Asked straight after the click, like above. Giving the permission back takes the chosen sites with it, so those are asked for again: Chrome remembers them and shows no question.
    if (m.on) { if (!m.asked && !await chrome.permissions.request({ origins: [EVERY] })) return { no: true }; }
    else await Promise.all([chrome.permissions.remove({ origins: [EVERY, '<all_urls>'] }), m.sites?.length && chrome.permissions.request({ origins: m.sites.map(h => `*://${h}/*`) })].map(p => Promise.resolve(p).catch(() => {})));
    const s = await Sharh.settings(); s.guard.every = m.on;
    if (!m.on) { const kept = []; for (const h of s.guard.sites) if (await can(`*://${h}/*`)) kept.push(h); s.guard.sites = kept; }
    await chrome.storage.local.set({ settings: s }); await syncSites(); if (m.on) await coverTabs();
    return { on: m.on, sites: s.guard.sites };
  },
  show: (m, tab) => tell(tab.id, { type: 'show', on: m.on }),
  cover: m => coverTab(m.tab),
  limits: m => openPage(HOME + 'limits.html' + (/^#[\w-]+$/.test(m.at) ? m.at : ''), HOME + 'limits.html'),
  async tabs() { const url = HOME + 'tabs.html', [ctx] = (await chrome.runtime.getContexts({ contextTypes: ['TAB'] })).filter(c => c.documentUrl === url); if (ctx) await front(ctx.tabId); else await chrome.windows.create({ url, type: 'popup', width: 480, height: 640 }); },
  'ai-check': aiCheck,
  async 'ai-wake'() { if ((await aiState()).state === 'ready') await wakeAi(); },
  async 'ai-get'() {
    if ((await aiState()).state === 'loading' && await aiPage()) return;
    await chrome.storage.local.set({ ai: { state: 'loading', part: 0 } });
    await wakeAi(); for (let i = 0; i < 20; i++) try { await chrome.runtime.sendMessage({ to: 'ai', op: 'get' }); return; } catch { await new Promise(r => setTimeout(r, 100)); }
  },
  async 'ai-stop'() { await chrome.runtime.sendMessage({ to: 'ai', op: 'cancel' }).catch(() => {}); await chrome.storage.local.set({ ai: { state: 'none' } }); },
  async 'ai-drop'() { await chrome.storage.local.set({ ai: { state: 'none' } }); if (await aiPage()) await chrome.offscreen.closeDocument().catch(() => {}); await caches.delete('sharh-ai-1'); },
  // News from the hidden page. It can come after a cancel, which wins.
  async 'ai-state'({ type, ...m }, tab) { if (tab) return; if ((await aiState()).state !== 'loading') return; await chrome.storage.local.set({ ai: m.why === 'stopped' ? { state: 'none' } : m }); if (m.why && await aiPage()) await chrome.offscreen.closeDocument().catch(() => {}); },
};
chrome.runtime.onMessage.addListener((m, sender, reply) => {
  if (m.to || !DO[m.type]) return;
  (async () => DO[m.type](m, sender.tab))().then(v => reply(v ?? { ok: true }), e => reply({ error: /permission|activeTab/i.test(e.message) ? 'permission' : e.message }));
  return true;
});
importScripts('guide-back.js', 'icon-back.js', 'practice-back.js');
