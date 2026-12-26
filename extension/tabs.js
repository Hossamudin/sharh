// The check before recording: which open tabs are covered, which are not, and why.
// It reads the list of tabs only while it is open. Nothing is kept.
const $ = id => document.getElementById(id), T = Sharh.t, GOOD = ['ok', 'sleep'], CANNOT = ['chrome', 'other', 'own', 'parts', 'name'], WHY = { chrome: 'chrome-pages', other: 'chrome-pages', parts: 'embedded', name: 'tab-name' };
const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const tried = new Set(); let guard = null, last = '', spoken = '';

// Runs inside the tab. It says how things stand there, never what the page says.
const look = () => ({
  on: !!globalThis.SharhGuard?.on, stuck: !!globalThis.SharhGuard?.stuck, open: !!globalThis.__sharh?.open, text: /html|xml|text|json/.test(document.contentType),
  parts: [...document.querySelectorAll('iframe,frame')].filter(f => f.offsetWidth > 60 && f.offsetHeight > 30).length,
});
async function state(t) {
  if (t.discarded || t.frozen) return { is: !guard.every ? 'shut' : t.url ? 'sleep' : 'chrome' };
  let got;
  try { got = await Promise.race([chrome.scripting.executeScript({ target: { tabId: t.id, allFrames: true }, func: look, injectImmediately: true }), new Promise(r => setTimeout(r, 1500))]); }
  catch (e) { return { is: guard.every || /chrome:|chrome-extension:|gallery|different extension/i.test(e.message) ? 'chrome' : 'shut' }; }
  if (!got) return { is: guard.every && t.url ? 'sleep' : 'off' };
  const top = got.find(f => !f.frameId)?.result; if (!top) return { is: 'off' };
  if (!top.text) return { is: 'other' };
  if (!top.on || (guard.every && got.some(f => f.result && !f.result.on))) return { is: 'off', fix: guard.every || top.open };
  return { is: top.stuck ? 'name' : top.parts && !guard.every ? 'parts' : 'ok' };
}
async function draw() {
  const settings = await Sharh.settings(); guard = settings.guard; SharhGuard.words(guard.words);
  if (Sharh.pickLang(settings) !== spoken) { spoken = Sharh.lang; Sharh.apply(); document.title = `${T('tabs')} - Sharh`; last = ''; }
  // Chrome does not name Sharh's own pages in the list of tabs, so they are looked up. This one and the notes window are left out.
  const own = new Map((await chrome.runtime.getContexts({ contextTypes: ['TAB'] })).map(c => [c.tabId, c.documentUrl]));
  const tabs = (await chrome.tabs.query({})).filter(t => !/\/(tabs|notes)\.html/.test(own.get(t.id))), wins = [...new Set(tabs.map(t => t.windowId))];
  const rows = await Promise.all(tabs.map(async t => ({ id: t.id, win: wins.indexOf(t.windowId) + 1, name: t.title ? SharhGuard.redact(t.title, '•••') : T('tabN', t.index + 1), ...(own.has(t.id) ? { is: 'own' } : await state(t)) })));
  const rank = r => (GOOD.includes(r.is) ? 2 : CANNOT.includes(r.is) ? 1 : 0); rows.sort((a, b) => rank(a) - rank(b));
  for (const r of rows) if (rank(r)) tried.delete(r.id);
  const now = JSON.stringify([rows, guard.every, [...tried]]); if (now === last) return; last = now;
  const bad = rows.filter(r => rank(r) < 2).length, on = document.activeElement?.dataset;
  $('sum').textContent = bad ? T('tabsBad', bad, rows.length) : rows.length === 1 ? T('tabsOne') : T('tabsAll', rows.length); $('sum').className = !bad ? 'good' : rank(rows[0]) ? 'some' : 'bad';
  $('ask').hidden = guard.every;
  $('list').replaceChildren(...rows.map(r => el('li', { className: ['', 'cannot', 'good'][rank(r)] }, el('i', {}),
    Object.assign(el('button', { type: 'button', className: 'go', title: T('tabGo'), onclick: () => go(r.id) }, el('span', { dir: 'auto', textContent: r.name }))),
    r.fix ? el('button', { type: 'button', className: 'fix', textContent: T(tried.has(r.id) ? 'tabReload' : 'tabFix'), onclick: () => fix(r.id) }) : '',
    el('small', { textContent: (wins.length > 1 ? T('tabsWin', r.win) + ' · ' : '') + T('tab_' + r.is) }, ...(WHY[r.is] ? [' ', el('a', { className: 'why', href: 'limits.html#' + WHY[r.is], target: '_blank', textContent: T('limitTry') })] : [])))));
  [...$('list').children].forEach((li, i) => { for (const b of li.querySelectorAll('button,a')) { b.dataset.k = b.className + rows[i].id; if (b.className !== 'go') b.setAttribute('aria-label', `${b.textContent}: ${rows[i].name}`); if (b.dataset.k === on?.k) b.focus(); } });
}
let drawing = null, more = false;
const refresh = () => { if (drawing) { more = true; return drawing; } return (drawing = draw().catch(() => {}).finally(() => { drawing = null; if (more) { more = false; refresh(); } })); };
async function go(id) { const t = await chrome.tabs.update(id, { active: true }).catch(() => null); if (t) chrome.windows.update(t.windowId, { focused: true }); }
async function fix(id) {
  if (tried.has(id)) { tried.delete(id); await chrome.tabs.reload(id); return; }
  tried.add(id);
  await chrome.tabs.sendMessage(id, { type: 'cover' }).catch(() => {}); if (guard.every) await chrome.runtime.sendMessage({ type: 'cover', tab: id });
  setTimeout(refresh, 200);
}
$('every').onclick = async () => {
  if (!await chrome.permissions.request({ origins: ['*://*/*'] }).catch(() => false)) { $('sum').textContent = T('everyNo'); last = ''; return; }
  await chrome.runtime.sendMessage({ type: 'every', on: true, asked: true }); refresh();
};
addEventListener('keydown', e => { if (e.key === 'Escape') window.close(); });
for (const e of ['onUpdated', 'onCreated', 'onRemoved', 'onReplaced', 'onMoved']) chrome.tabs[e].addListener(() => refresh());
chrome.storage.onChanged.addListener(c => { if (c.settings) refresh(); });
setInterval(() => { if (!document.hidden) refresh(); }, 2500);
refresh();
