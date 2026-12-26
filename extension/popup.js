// The menu on the icon. It can be seen in a recording, so it never shows the name or address of a page.
const $ = id => document.getElementById(id), T = Sharh.t;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(Boolean)); return e; };
let tab, settings, keys = {}, straight = false, note = '', busy = false;
let now = { kind: 'page', open: false, hid: false, live: false };   // how things stand on the page
let known = null;                                    // resolves once Chrome has said which tab this is, and what is going on
let rec = null, armed = false, steps = 0, covered = false;

const send = m => chrome.runtime.sendMessage(m).catch(e => ({ error: e.message }));
// Things that take you somewhere else also close the menu.
const leave = async m => { if (busy) return; busy = true; await Promise.race([send(m), new Promise(r => setTimeout(r, 1500))]); window.close(); };
const go = async (type, more) => { await known; leave({ type, tab: tab.id, ...more }); };

// Runs in the page. It says how things stand there, never what the page says.
const look = () => ({ kind: document.contentType === 'application/pdf' ? 'pdf' : 'page', open: !!globalThis.__sharh?.open, hid: !!globalThis.SharhGuard?.on, live: !!globalThis.__sharh?.presenting });
const always = () => { try { const u = new URL(tab.url); return settings.guard.every || (/^https?:$/.test(u.protocol) && settings.guard.sites.includes(u.hostname)); } catch { return settings.guard.every; } };

/* ---- what is in the menu ---- */
function first() {
  if (rec?.tabs.includes(tab.id)) return rec.stuck === tab.id ? ['m_on', () => go('icon-open')] : ['m_end', () => go('icon-open')];
  if (now.kind === 'own') return now.stage ? [now.open ? 'm_close' : 'm_open', () => { chrome.runtime.sendMessage({ type: 'toggle', to: tab.id }).catch(() => {}); window.close(); }] : null;
  if (now.kind !== 'page') return ['m_pic', picture];
  return armed ? ['m_shot', () => go('icon-open')] : [now.open ? 'm_close' : 'm_open', () => go('icon-open')];
}
function rows() {
  const page = now.kind === 'page', main = first(), lock = !page ? '' : now.live && now.hid ? 'hideLive' : now.hid && always() && !now.open ? 'hideAlways' : '';
  return [
    main && { id: 'main', text: main[0], run: main[1], key: main[0] !== 'm_pic' && keys['open-sharh'] },
    { id: 'library', text: 'openLib', run: () => leave({ type: 'library' }), key: keys['open-library'] }, 0,
    page && { id: 'hide', text: 'hideHere', run: hide, on: now.hid, lock, key: now.open && !now.live && 'X' },
    { id: 'every', text: 'every', run: every, on: settings.guard.every },
    { id: 'tabs', text: 'tabs', run: () => leave({ type: 'tabs' }) }, 0,
    { id: 'notes', text: 'm_notes', run: () => go('icon-notes'), key: now.open && 'N' },
    rec ? (!rec.tabs.includes(tab.id) || rec.stuck === tab.id) && { id: 'rec', text: 'm_end', run: () => leave({ type: 'guide-rec-stop' }) } : page && { id: 'rec', text: 'gd_rec', run: () => go('icon-guide', { rec: true }) },
    page && !rec && steps > 0 && { id: 'guide', text: 'm_guide', run: () => go('icon-guide') }, 0,
    { id: 'practice', text: 'practice', run: () => go('icon-practice') }, { id: 'help', text: 'help', run: () => go('icon-help') },
  ].filter(r => r !== null && r !== false);
}
let drawn = '';
function draw() {
  Sharh.apply(); $('lang').lang = Sharh.lang === 'ar' ? 'en' : 'ar';
  const had = document.activeElement?.dataset.id, ring = !!had && document.activeElement.matches(':focus-visible'), list = rows(), sig = Sharh.lang + JSON.stringify(list);
  // Only when something changed, so a button never goes away under a press.
  if (sig !== drawn) $('rows').replaceChildren(...list.map(r => {
    if (!r) return el('hr');
    const b = el('button', { type: 'button', className: r.id === 'main' ? 'row main' : 'row', disabled: !!r.lock, onclick: r.run }, el('span', { textContent: T(r.text) }, r.lock && el('small', { textContent: T(r.lock) })), r.key && el('kbd', { textContent: r.key, dir: 'ltr' }), 'on' in r && el('i'));
    if ('on' in r) { b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', r.on); }
    if (r.key) { b.setAttribute('aria-keyshortcuts', r.key); b.querySelector('kbd').setAttribute('aria-hidden', true); }
    b.dataset.id = r.id; return b;
  }));
  if (had && sig !== drawn) $('rows').querySelector(`[data-id=${had}]`)?.focus({ focusVisible: ring });
  drawn = sig;
  if (tab) localStorage.menu = JSON.stringify({ lang: settings.lang, every: settings.guard.every, straight, keys });
  const text = note || { pdf: 'm_pdf', no: 'm_no', own: 'm_own' }[now.kind] || ''; $('say').hidden = !text; $('say').textContent = text && T(text); if (['m_pdf', 'm_no'].includes(text)) $('say').append(' ', Object.assign(document.createElement('a'), { href: 'limits.html#chrome-pages', target: '_blank', textContent: T('limitTry') })); $('say').classList.toggle('alert', !!note);
  $('straight').setAttribute('aria-checked', straight);
  $('key').hidden = !(keys._execute_action && !keys['open-sharh']); $('key').textContent = T('m_key', keys._execute_action);
}

/* ---- the ones that stay open ---- */
async function hide() {
  if (busy) return; busy = true; const on = !now.hid; await known; now.hid = on; draw();
  const got = await send({ type: 'icon-hide', tab: tab.id, on }); note = got?.error ? 'failed' : ''; covered = on;
  if (!on && always()) await new Promise(r => setTimeout(r, 150));
  await check(); busy = false; draw();
}
async function every() {
  if (busy) return; busy = true; const on = !settings.guard.every; await known;
  // Asked by the background: Chrome's own question takes the focus away, and this menu may be gone before the answer comes.
  const got = await send({ type: 'every', on, sites: settings.guard.sites }); note = got?.no || got?.error ? 'everyNo' : '';
  settings = await Sharh.settings(); await check(); busy = false; draw();
}
async function picture() {
  if (busy) return; busy = true; const got = await send({ type: 'icon-picture', tab: tab.id });
  if (got?.error) { note = 'm_picNo'; busy = false; draw(); } else window.close();
}
$('straight').onclick = async () => { straight = !straight; await chrome.storage.local.set({ straight }); note = straight ? 'straightHow' : ''; draw(); };
$('key').onclick = () => go('icon-help', { at: '#move' });
$('lang').onclick = async () => { settings.lang = Sharh.lang === 'ar' ? 'en' : 'ar'; await chrome.storage.local.set({ settings: { ...await Sharh.settings(), lang: settings.lang } }); Sharh.pickLang(settings); draw(); };
addEventListener('keydown', e => {
  if (e.key === 'Escape') { window.close(); return; }
  const step = { ArrowDown: 1, ArrowUp: -1 }[e.key], end = { Home: 0, End: -1 }[e.key]; if (step === undefined && end === undefined) return;
  const all = [...document.querySelectorAll('button:not(:disabled), a')].filter(b => b.offsetParent), at = all.indexOf(document.activeElement);
  e.preventDefault(); all.at(end ?? (at < 0 ? 0 : (at + step) % all.length)).focus({ focusVisible: true });
});

/* ---- how things stand ---- */
async function check() {
  const own = chrome.extension.getViews({ type: 'tab', tabId: tab.id })[0];
  if (own) { now = { kind: 'own', stage: !!own.__sharh, open: !!own.__sharh?.open }; return; }
  if (/^(chrome|edge|brave|about|devtools|view-source|chrome-extension):/.test(tab.url || '')) { now = { kind: 'no' }; return; }
  try {
    const got = await Promise.race([chrome.scripting.executeScript({ target: { tabId: tab.id }, func: look, injectImmediately: true }), new Promise(r => setTimeout(r, 1500))]);   // a page that is stuck never answers
    if (got?.[0]?.result) now = got[0].result;
  } catch { now = { kind: 'no' }; }
}
const show = () => { draw(); if (document.body.classList.contains('ready')) return; document.body.classList.add('ready'); $('rows').querySelector('.main')?.focus({ focusVisible: false }); performance.mark('ready'); };
// Chrome is slow to answer while it is opening this window, so the menu starts as it was last time: the language, the keys and the switches.
try { const was = JSON.parse(localStorage.menu); settings = Sharh.merge({ lang: was.lang, guard: { every: was.every } }); straight = was.straight; keys = was.keys; now.hid = was.every; Sharh.pickLang(settings); show(); } catch { /* the first time */ }
known = (async () => {
  // Known without asking the page. The page's own answer comes a moment later.
  const [local, { s }, [t], all] = await Promise.all([chrome.storage.local.get(['settings', 'straight']), chrome.storage.session.get('s'), chrome.tabs.query({ active: true, currentWindow: true }), chrome.commands.getAll()]);
  settings = Sharh.merge(local.settings); straight = !!local.straight; Sharh.pickLang(settings); tab = t;
  for (const c of all) keys[c.name] = c.shortcut;
  rec = s?.rec || null; armed = s?.armed === tab.id; covered = !!s?.cover?.includes(tab.id);
  now.open = !!s?.open?.includes(tab.id); now.hid = covered || always() || (now.open && settings.guard.on);
  if (!/^(https?|file):/.test(tab.url || '')) await check();   // Chrome's pages and Sharh's own answer at once
  show(); settle();
})();
async function settle() {
  const key = tab.url && Sharh.keyOf(tab.url), [mine] = await Promise.all([key ? chrome.storage.local.get(key) : {}, check()]); steps = mine[key]?.marks.length || 0;
  // It was hidden from this menu before you went to another site. Opening the menu gives the permission back.
  if (covered && now.kind === 'page' && !now.hid) { await send({ type: 'icon-hide', tab: tab.id, on: true }); await check(); }
  draw(); performance.mark('settled');
}
