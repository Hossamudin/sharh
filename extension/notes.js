// The second window, for you only: the tools, the steps, what you want to say, and a timer. You press here and draw on the page.
// It is connected straight to every page where Sharh is open (desk.js), and works with the one you used last.
const $ = id => document.getElementById(id), T = Sharh.t;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(Boolean)); return e; };
const send = m => chrome.runtime.sendMessage(m).catch(() => null);
let tab = null, state = null, t0 = 0;
let icons = null, front = true, off = false, minimised = false, spread = false, alt = 'Alt+S';
const links = new Map();                             // tab -> { port, desk }: desk is how things stand on that page
const desk = () => links.get(tab)?.desk;
const cmd = (c, more) => {
  if (tab === null) return;
  if (desk()) try { links.get(tab).port.postMessage({ cmd: c, ...more }); return; } catch { /* it just closed */ }
  send({ type: 'remote', tab, cmd: c, ...more });
};
const writing = () => document.activeElement?.tagName === 'TEXTAREA';

/* ---- the pages ---- */
const tellAll = m => { for (const l of links.values()) try { l.port.postMessage(m); } catch { /* it is closing */ } };
function link(id, own) {
  if (links.has(id)) return;
  const name = 'sharh-desk:' + id, port = own ? chrome.runtime.connect({ name }) : chrome.tabs.connect(id, { name, frameId: 0 }), l = { port, desk: null };
  links.set(id, l);
  port.onMessage.addListener(m => {
    if (m.icons && !icons) { icons = m.icons; build(); }
    if (m.state) { const was = l.desk; l.desk = m.state; if (id === tab) { if (was && !was.open && m.state.open) cmd('state'); paint(); } else if (m.state.open && !desk()?.open) look(id); }
    if (id !== tab) return;
    if ('toast' in m) toast(m.toast);
    if (m.open === 'cursor') { spread = true; paint(); $('looks').querySelector('[aria-pressed=true]')?.focus(); } else if (m.open === 'steps') $('steps').scrollIntoView();
  });
  port.onDisconnect.addListener(() => {
    void chrome.runtime.lastError; if (links.get(id) === l) links.delete(id); if (id !== tab) return;
    paint(); setTimeout(() => { if (id === tab && !links.has(id)) look(); }, 1500);   // a page that reloads is back by then
  });
  port.postMessage({ hide: off && !minimised, focus: document.hasFocus() });
}
// Works with a page when it comes to the front, unless another one is being presented.
async function look(id) {
  if (id !== undefined && links.get(id)?.desk?.open && id !== tab && !(desk()?.presenting && !links.get(id).desk.presenting)) { tab = id; cmd('state'); }
  else if (!links.has(tab)) {                         // the page is gone: is another one on the screen?
    for (const [t, l] of links) if (l.desk?.open && (await chrome.tabs.get(t).catch(() => null))?.active) { tab = t; cmd('state'); break; }
    if (!links.has(tab)) { if (tab !== null && !await chrome.tabs.get(tab).catch(() => null)) tab = null; state = null; render(); }
  }
  front = tab === null || !!(await chrome.tabs.get(tab).catch(() => null))?.active; paint();
}
chrome.tabs.onActivated.addListener(i => look(i.tabId));
chrome.tabs.onRemoved.addListener(() => setTimeout(look, 100));
chrome.windows.onFocusChanged.addListener(async w => { if (w < 0) return; const [t] = await chrome.tabs.query({ active: true, windowId: w }); if (t && links.has(t.id)) look(t.id); });
chrome.runtime.onMessage.addListener((m, sender) => {
  if (m.type !== 'state' || !sender.tab) return;
  link(sender.tab.id, sender.url?.startsWith(chrome.runtime.getURL('')));
  if (sender.tab.id !== tab && !m.presenting && !sender.tab.active) return;   // a page in the background does not take over
  if (state?.presenting && !m.presenting && sender.tab.id !== tab) return;
  if (m.presenting && !state?.presenting) t0 = 0;
  if (m.presenting && m.cursor > 0 && !t0) t0 = Date.now();                   // the clock starts with your first step
  if (tab !== sender.tab.id) toast(null);
  tab = sender.tab.id; state = m; front = sender.tab.active || front; render(); paint();
});

/* ---- back to the page, so that its keys and drawing work at once ---- */
async function home(always) {
  if (writing() && !always) return;
  const t = tab !== null && await chrome.tabs.get(tab).catch(() => null); if (!t || (!t.active && !always)) return;
  if (always) await chrome.tabs.update(tab, { active: true });
  // On one screen the page would cover this window. Keys work here too, and a press on the page brings it forward by itself.
  else { const [me, it] = await Promise.all([chrome.windows.getCurrent(), chrome.windows.get(t.windowId)]); if (SharhDesk.meets(me, it)) return; }
  await chrome.windows.update(t.windowId, { focused: true });
}
let later = false;                                   // a key is still down: its release belongs here, not to the page
const act = (c, more, stay) => e => { cmd(c, typeof more === 'function' ? more() : more); if (stay) return; if (e.detail) home(); else later = c === 'tool' || c === 'ink'; };

/* ---- the tools ---- */
const NAMES = { cursor: 'd_page', edit: 'd_edit', focus: 's_focus', highlight: 's_highlight', blur: 'd_hide', zoom: 's_zoom', box: 's_box', arrow: 's_arrow', pen: 's_pen', text: 's_text', ink: 'd_ink', freeze: 'd_freeze' };
const KEYS = { cursor: 'V', edit: 'E', focus: 'F', highlight: 'H', blur: 'B', zoom: 'Z', box: 'R', arrow: 'A', pen: 'P', text: 'T', ink: 'D', freeze: 'J' };
const svg = parts => {
  const make = (tag, at) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in at) if (!/^on/i.test(k)) e.setAttribute(k, at[k]); return e; }, v = make('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' });
  for (const [tag, at] of typeof parts === 'string' ? [['path', { d: parts }]] : parts) if (/^(path|circle|rect)$/.test(tag)) v.append(make(tag, at));
  return v;
};
const name = (b, text, key) => { b.title = key ? `${text} (${key})` : text; b.setAttribute('aria-label', b.title); return b; };
const cap = k => { const e = el('kbd', { textContent: k }); e.setAttribute('aria-hidden', true); return e; };
const B = {};                                        // the buttons, by what they do
function build() {
  if (!icons) return;
  const one = (id, icon, text, key, onclick, ...kids) => name(B[id] = el('button', { type: 'button', onclick }, svg(icon), ...kids), text, key), pic = icons.tools;
  $('draw').replaceChildren(...Object.keys(NAMES).map(id => one(id, pic[id], T(id === 'ink' ? 'd_inkTip' : id === 'freeze' ? 'freeze' : 't_' + id), KEYS[id], act(...({ ink: ['ink'], freeze: ['freeze'] }[id] || ['tool', { id }])), el('span', { textContent: T(NAMES[id]) }), cap(KEYS[id]))));
  $('colors').replaceChildren(...[0, 1, 2, 3, 4].map(i => name(B['c' + i] = el('button', { type: 'button', onclick: act('color', { i }) }, el('i')), T('c' + i), i + 1)));
  $('back').replaceChildren(one('undo', pic.undo, T('undo'), 'Ctrl+Z', act('undo', {}, true)), one('redo', pic.redo, T('redo'), 'Ctrl+Y', act('redo', {}, true)), one('clear', pic.trash, T('clearPage'), 'Shift+Delete', act('clear', {}, true)));
  $('chosen').replaceChildren(el('b'), name(B.del = el('button', { type: 'button', textContent: T('del'), onclick: act('del') }), T('del'), 'Delete'));
  $('hide').replaceChildren(svg(pic.guard), el('span', { textContent: T('guard') }), cap('X'), el('i')); $('hide').onclick = act('hide');
  $('look').onclick = () => { spread = !spread; paint(); };
  $('looks').replaceChildren(...Sharh.LOOKS.map((k, i) => one('look_' + k, icons.looks[k], T('k_' + k), 'Shift+' + (i + 1), act('look', { id: k }), el('span', { textContent: T('k_' + k) }), cap(i + 1))));
  for (const e of [...document.querySelectorAll('#tools button')]) e.onmousedown = x => x.preventDefault();   // the cursor stays in the note you are writing
  build.lang = Sharh.lang;
}
function paint() {
  if (build.lang !== Sharh.lang) build();
  const d = desk(), on = !!(d?.open && icons), live = !!d?.presenting, press = (id, v) => B[id].setAttribute('aria-pressed', !!v), wait = !front;
  if (!on) state = d && !d.open ? null : state;
  $('tools').hidden = !on && !(tab !== null && icons && !d && state);   // while a page reloads the tools only go dim
  $('tools').inert = !on || wait; $('tools').classList.toggle('off', $('tools').inert);
  const text = on ? (wait ? T('d_behind') : '') : d ? T('d_closed', alt) : ''; $('say').hidden = !text; $('say').firstChild.textContent = text; $('say').lastChild.hidden = !on;
  if (!on) { render(); return; }
  for (const id in NAMES) { press(id, id === 'ink' ? d.live : id === 'freeze' ? d.ice : id === d.tool && !d.live && !live); B[id].hidden = live && id !== 'ink' && id !== 'freeze'; }
  B.freeze.hidden ||= !d.site;
  document.querySelector('.edit').hidden = live;
  d.colors.forEach((c, i) => { B['c' + i].firstChild.style.background = c; press('c' + i, c === d.color); });
  B.undo.disabled = !d.undo; B.redo.disabled = !d.redo; B.clear.disabled = !d.marks; name(B.clear, T('clearPage') + (d.marks ? ': ' + d.marks : ''), 'Shift+Delete');
  $('chosen').hidden = !d.sel || live; $('chosen').firstChild.textContent = d.sel;
  $('hide').hidden = !d.site; $('hide').setAttribute('aria-checked', d.hide); $('hide').disabled = live && d.hide; name($('hide'), T(live && d.hide ? 'hideLive' : 'guard'), 'X');
  $('look').hidden = live; $('look').setAttribute('aria-expanded', spread); $('look').replaceChildren(svg(icons.looks[d.look]), el('span', { textContent: T('d_cursor', T('k_' + d.look)) }), cap('C'));
  $('looks').hidden = !(spread || live); for (const k of Sharh.LOOKS) press('look_' + k, k === d.look);
  const away = off && !d.shown; $('off').setAttribute('aria-checked', away); $('off').hidden = live; $('offWhy').hidden = !away || live;
  render();
}
$('off').onmousedown = e => e.preventDefault();
$('off').onclick = () => {
  if (off && desk()?.shown) { cmd('off'); return; }   // you brought it back with M: away again
  off = !off; chrome.storage.local.set({ barAway: off }); tellAll({ hide: off && !minimised }); paint();
};
$('say').lastChild.onclick = () => home(true);

let toastT;
function toast(m) {
  clearTimeout(toastT); $('toast').replaceChildren(...(m ? [el('span', { textContent: m.text }), m.label && el('button', { type: 'button', textContent: m.label, onclick: () => { toast(null); cmd('act', { id: m.id }); } })].filter(Boolean) : []));
  if (m) toastT = setTimeout(() => toast(null), m.label ? 8000 : Math.max(2600, m.text.length * 55));
}

/* ---- the steps ---- */
function heads() { return state.steps.map((s, i) => i).filter(i => !state.steps[i].group || !i); }
function render() {
  const any = !!state?.steps.length || state?.presenting, d = desk();
  $('none').hidden = any || (d && !d.open); $('none').textContent = T(state ? 'notesFirst' : 'notesNone'); $('page').textContent = state?.title || '';
  $('play').textContent = T(state?.presenting ? 'stop' : 'start'); $('play').disabled = !any;
  $('walk').hidden = !state?.presenting; $('keep').hidden = !!state?.presenting; $('menus').hidden = !d?.open || !d.site || state?.presenting;
  if (!state) { $('where').textContent = ''; $('steps').replaceChildren(); render.sig = null; return; }
  const h = heads(), at = h.filter(i => i < state.cursor).length;
  $('where').textContent = state.presenting ? `${at} / ${h.length}` : state.steps.length ? T('d_marks', state.steps.length) : '';
  const sig = state.key + state.steps.map(s => s.id + s.group + s.detail + s.color).join();
  if (render.sig !== sig || Sharh.lang !== render.lang) {
    const had = writing() && [document.activeElement.dataset.id, document.activeElement.selectionStart]; if (had) document.activeElement.onblur();   // a mark was added while you write
    render.sig = sig; render.lang = Sharh.lang;
    $('steps').replaceChildren(...h.map((i, n) => {
      const group = state.steps.slice(i, h[n + 1] ?? state.steps.length), s = group[0];
      const li = document.createElement('li'), b = document.createElement('button'), dot = document.createElement('i'), name = document.createElement('b'), text = document.createElement('span'), note = document.createElement('textarea');
      b.type = 'button'; b.className = 'what'; dot.style.background = s.color; name.textContent = `${n + 1}. ${group.map(g => T('s_' + g.type)).join(' + ')}`;
      text.textContent = group.find(g => g.detail)?.detail || ''; text.dir = 'auto';
      b.append(dot, name, text); b.onclick = () => cmd('jump', { id: s.id });
      note.placeholder = T('noteHere'); note.setAttribute('aria-label', T('noteHere')); note.dir = 'auto'; note.value = s.note; note.rows = 1; note.dataset.id = s.id;
      const key = state.key; let timer;
      const put = () => { clearTimeout(timer); if (note.value !== s.note) { s.note = note.value; cmd('note', { id: s.id, key, text: note.value }); } };
      note.oninput = () => { clearTimeout(timer); timer = setTimeout(put, 400); }; note.onblur = put;
      li.append(b, note); return li;
    }));
    if (had) { const n = [...document.querySelectorAll('textarea')].find(x => x.dataset.id === had[0]); n?.focus(); n?.setSelectionRange(had[1], had[1]); }
  }
  [...$('steps').children].forEach((li, n) => { li.classList.toggle('now', state.presenting && n === at - 1); li.classList.toggle('done', state.presenting && n < at - 1); });
  const spot = state.presenting && `${state.key}${at}`; if (spot && spot !== render.spot) $('steps').children[Math.max(0, at - 1)]?.scrollIntoView({ block: 'center', behavior: 'smooth' }); render.spot = spot;
}
$('play').onclick = e => act(state?.presenting ? 'stop' : 'start')(e);
$('next').onclick = () => cmd('next'); $('prev').onclick = () => cmd('prev');
$('clock').onclick = () => { t0 = Date.now(); tick(); };
const tick = () => { const s = t0 ? Math.floor((Date.now() - t0) / 1000) : 0; $('clock').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
setInterval(tick, 500);

/* ---- keys: the same letters as on the page ---- */
addEventListener('keydown', e => {
  if (writing()) { if (e.key === 'Escape') e.target.blur(); return; }
  if (e.isComposing || (e.target.tagName === 'BUTTON' && /^(Space|Enter|NumpadEnter)$/.test(e.code))) return;
  const d = desk(); if (e.code === 'KeyN' && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); home(true); return; }
  if (!d?.open) { if (['ArrowRight', 'PageDown', 'Space'].includes(e.code)) { e.preventDefault(); if (state?.presenting) cmd('next'); } else if (['ArrowLeft', 'PageUp'].includes(e.code)) { e.preventDefault(); cmd('prev'); } return; }
  if (!front || !SharhDesk.passes(e, d)) return;
  e.preventDefault();
  if (e.code === 'KeyC' && !d.presenting) { if (!e.repeat) { spread = !spread; paint(); } return; }
  if (e.code === 'Escape' && spread && !d.presenting) { spread = false; paint(); return; }
  cmd('key', { key: { code: e.code, key: e.key, shiftKey: e.shiftKey, ctrlKey: e.ctrlKey, metaKey: e.metaKey, altKey: e.altKey, repeat: e.repeat } });
  if (!e.ctrlKey && !e.metaKey && !e.shiftKey && Object.values(KEYS).includes(e.code.slice(3))) later = true;
});
addEventListener('keyup', () => { if (later) { later = false; home(); } });

/* ---- this window ---- */
addEventListener('focus', () => tellAll({ focus: true }));
addEventListener('blur', () => tellAll({ focus: false }));
setInterval(async () => {                            // put away: nobody can press here, so the toolbar goes back to the page. Chrome has no event that always says so
  const now = (await chrome.windows.getCurrent()).state === 'minimized'; if (now !== minimised) { minimised = now; tellAll({ hide: off && !minimised }); paint(); }
}, 500);
chrome.storage.local.onChanged.addListener(c => { if (c.settings && c.settings.newValue?.lang !== c.settings.oldValue?.lang) speak(c.settings.newValue); });
function speak(s) { Sharh.pickLang(s); Sharh.apply(); document.title = T('notesTitle'); paint(); }
Promise.all([Sharh.settings(), chrome.storage.local.get('barAway'), chrome.commands.getAll()]).then(async ([s, got, keys]) => {
  off = !!got.barAway; alt = keys.find(k => k.name === 'open-sharh')?.shortcut || keys.find(k => k.name === '_execute_action')?.shortcut || alt; speak(s);
  const now = await send({ type: 'desk' }); if (!now?.open) return;
  if (typeof now.last === 'number') { tab = now.last; cmd('state'); }
  for (const id of now.open) { const t = await chrome.tabs.get(id).catch(() => null); if (t) link(id, t.url?.startsWith(chrome.runtime.getURL(''))); }
});
