// The practice page: small lessons on a pretend shop, with Sharh running right here. The words are in practice-text.js.
// A lesson is ticked by what really happened on the page. Nothing here waits for a press on "Next" to believe it.
const overlay = globalThis.__sharh, kit = overlay.kit, store = globalThis.__sharhStore, P = SharhPractice, T = Sharh.t;
const $ = id => document.getElementById(id), root = document.documentElement, panel = $('panel');
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(Boolean)); return e; };
const X = (k, ...v) => { const s = P.TEXT[k][Sharh.lang === 'ar' ? 1 : 0]; return s.replace(/\{(\d)\}/g, (_, i) => v[i]); }, say2 = pair => pair[Sharh.lang === 'ar' ? 1 : 0];
let openKey = 'Alt+S', myTab = null, saved = P.clean(null), clearing = false;
panel.dataset.sharh = 'practice';                      // so hiding, freezing and guides leave the lessons alone. Set after overlay.js, which clears old ones away

/* ---- words with keys and pictures in them ---- */
const filled = text => text.replaceAll('<open>', `<${openKey}>`).replace(/\{([a-zA-Z_]\w*)\}/g, (_, k) => T(k));
const piece = p => (p[0] === '<' ? el('kbd', { textContent: p.slice(1, -1), dir: 'ltr' }) : kit.icon(p.slice(1, -1)));
// A comma or full stop stays on the line of its key.
const rich = text => filled(text).split(/((?:<[^>]+>|\[[a-z]+\])[.,،:]?)/).filter(Boolean).map(p => { const m = /^(<[^>]+>|\[[a-z]+\])([.,،:]?)$/.exec(p); return !m ? p : m[2] ? el('span', { className: 'whole' }, piece(m[1]), m[2]) : piece(m[1]); });
// The same words for a screen reader.
const spoken = text => filled(text).replace(/\s*\[[a-z]+\]/g, '').replace(/<→>/g, Sharh.lang === 'ar' ? 'السهم الأيمن' : 'right arrow').replace(/[<>]/g, '');
const say = text => { $('say').textContent = ''; setTimeout(() => { $('say').textContent = spoken(text); }, 60); };

/* ---- the pretend shop ---- */
const POPS = { more: { b: $('more'), list: $('moreList') }, team: { b: $('team'), list: $('teamList') } };
let held = [];                                         // menus that stay open because your steps are on them
const isOpen = k => !POPS[k].list.hidden;
const pop = (k, on) => { if (!on && held.includes(k)) return; POPS[k].list.hidden = !on; POPS[k].b.setAttribute('aria-expanded', on); };
$('more').onclick = () => pop('more', !isOpen('more'));
document.addEventListener('pointerdown', e => { if (!e.target.closest?.('.drop, #panel')) pop('more', false); });
// This one is a hover menu on purpose: it closes when the mouse leaves, and that is what Freeze is for.
$('teamBox').onpointerenter = () => pop('team', true); $('teamBox').onpointerleave = () => pop('team', false);
$('team').onfocus = () => pop('team', true); $('team').onblur = () => pop('team', false);
document.addEventListener('keydown', e => { if (e.key === 'Escape') for (const k in POPS) pop(k, false); });
const told = k => { $('told').textContent = say2(P.SHOP[k]); };
for (const b of document.querySelectorAll('[data-nil]')) b.onclick = () => { told('nothing'); pop('more', false); };
$('form').onsubmit = e => { e.preventDefault(); told('sent'); };
$('filter').onchange = e => { for (const r of $('rows').children) r.hidden = !!e.target.value && r.dataset.k !== e.target.value; };

/* ---- how each step knows that it is done ---- */
const now = () => overlay.now, marks = () => kit.marks, shop = $('shop');
let was = new Set(), mem = {};                         // the marks from before this lesson; what this lesson remembers
const fresh = (...types) => marks().filter(m => !was.has(m.id) && (!types.length || types.includes(m.type)));
const covered = e => [...(CSS.highlights?.get('sharh-private') || [])].some(r => e.contains(r.startContainer));
// Is a mark on this list, or does it point at it?
function on(m, list) {
  if (list.hidden) return false; if (kit.resolve(m)?.el && list.contains(kit.resolve(m).el)) return true;
  const g = kit.geom(m), r = list.getBoundingClientRect(); if (!g) return false;
  const pts = m.type === 'arrow' ? [g.pts.at(-1)] : g.pts || [[g.rect.x, g.rect.y], [g.rect.x + g.rect.w, g.rect.y + g.rect.h], [g.rect.x + g.rect.w / 2, g.rect.y + g.rect.h / 2]];
  return pts.some(([x, y]) => x > r.x - 14 && x < r.right + 14 && y > r.y - 14 && y < r.bottom + 14);
}
const guard = more => store.set({ settings: { ...kit.settings, guard: { ...kit.settings.guard, ...more } } });
const dock = async more => { const { dock } = await store.get('dock'); if (dock) await store.set({ dock: { ...dock, ...more, by: 0 } }); };
const shape = m => JSON.stringify([m.target, m.dx, m.dy, kit.geom(m)?.rect]);
// Menus with steps on them stay open while you present or make the guide. Otherwise those steps would be skipped.
async function hold() {
  const open = Object.keys(POPS).filter(isOpen), mine = k => marks().some(m => m.target && POPS[k].list.contains(kit.resolve(m)?.el || null)); held = open.filter(mine); if (marks().every(m => !m.target || kit.geom(m))) return;
  held = []; for (const k in POPS) pop(k, true);
  await new Promise(r => setTimeout(r, 300)); held = Object.keys(POPS).filter(mine);
  for (const k in POPS) pop(k, open.includes(k) || held.includes(k));
}
const letGo = () => { held = []; for (const k in POPS) pop(k, false); };
/* at: what gets the blue frame. enter(): when the step begins. ok(): it is done. off(): the name of a text about what is in the way. */
const STEPS = {
  open: { ok: () => overlay.open }, first: { at: ['note'], ok: () => marks().length > 0 },
  light: { at: ['note'], ok: () => fresh('highlight').length }, box: { at: ['late'], ok: () => fresh('box').length },
  menu: { at: ['more'], ok: () => isOpen('more') },
  arrow: { at: ['mail'], ok: () => fresh().some(m => m.type !== 'blur' && on(m, $('moreList'))), off: () => (!isOpen('more') ? 'x_menu' : fresh('arrow').length > (mem.arrows || 0) && 'x_miss') },
  cover: { at: ['email', 'phone'], ok: () => now().hid && covered($('email')) && covered($('phone')) },
  word: { at: ['company'], ok: () => !!kit.settings.guard.words.trim() && covered($('company')) },
  start: { enter: hold, ok: () => overlay.presenting },
  next: { ok: () => overlay.presenting && kit.cursor >= marks().length, off: () => !overlay.presenting && 'x_early' },
  stop: { ok: () => !overlay.presenting },
  list: { enter: hold, ok: () => now().list },
  made: { ok: () => mem.guide && mem.left && mem.back },
  new: { at: ['row'], ok: () => (mem.box = fresh('box').at(-1)?.id) },
  move: { enter: () => { const m = marks().find(m => m.id === mem.box); mem.shape = m && shape(m); }, ok: () => { const m = marks().find(m => m.id === mem.box); return m && !mem.press && shape(m) !== mem.shape; }, back: () => !marks().some(m => m.id === mem.box) },
  gone: { ok: () => !marks().some(m => m.id === mem.box) }, back: { ok: () => marks().some(m => m.id === mem.box) },
  side: { enter: () => { mem.side = now().side; }, ok: () => now().side !== mem.side && !mem.press }, small: { ok: () => now().small }, large: { ok: () => !now().small },
  ice: { at: ['team'], ok: () => now().ice && isOpen('team'), off: () => now().ice && !isOpen('team') && 'x_team' },
  draw: { ok: () => now().ice && fresh().length, off: () => !now().ice && 'x_thaw' }, melt: { ok: () => !now().ice },
  look: { ok: () => now().look !== 'normal' }, plain: { ok: () => now().look === 'normal' },
  window: { ok: () => now().desk }, tool: { enter: () => { mem.tool = now().tool; }, ok: () => now().desk && now().tool !== mem.tool, off: () => !now().desk && 'x_desk' }, shut: { ok: () => !now().desk },
};
const BEGIN = {
  hide: () => guard({ on: false, words: '' }), bar: () => now().small && dock({ small: false }), cursor: () => now().look !== 'normal' && press('Digit1', true),
};
const press = (code, shiftKey = false) => document.body.dispatchEvent(new KeyboardEvent('keydown', { code, shiftKey, bubbles: true, cancelable: true }));
const FREE = { show: ['x_live'], freeze: ['x_ice'], screen: [] };   // what is part of the lesson, and so not in the way

/* ---- one lesson at a time ---- */
let cur = null, steps = [], at = 0, since = 0, passing = 0, shown = '', bad = { k: '', t: 0 }, over = false, ready = false;
const step = () => steps[at], rule = () => STEPS[step()?.id] || {}, clock = () => performance.now();
async function begin(id, again) {
  clearTimeout(passing); passing = 0; letGo(); if (overlay.presenting) overlay.hear({ type: 'leave' });
  if (again && saved.made[id].length) await forget(saved.made[id]);
  if (id !== 'fix' && saved.made.fix.length) { await forget(saved.made.fix); saved.made.fix = []; }   // that box stands on nothing, so it would be in the way later
  cur = P.lesson(id); saved.at = id; mem = {}; over = false; was = new Set(marks().map(m => m.id)); save();
  // What was left open would lie on top of the next thing to press.
  if (overlay.open) { if (now().pop) kit.openPop(null); if (now().list) press('KeyS'); }
  await BEGIN[id]?.(); const keys = panel.contains(document.activeElement); $('all').open = false;
  steps = [...(overlay.open || id === 'mark' ? [] : [P.lesson('mark').steps[0]]), ...cur.steps]; if (overlay.open) steps = steps.filter(s => s.id !== 'open');
  go(0); if (keys && !$('lesson').contains(document.activeElement)) $('lesson').querySelector('.do').focus({ preventScroll: true });
}
// Take away what this lesson made last time, so it starts clean.
async function forget(ids) {
  const { page } = await store.get('page'), left = (page?.marks || []).filter(m => !ids.includes(m.id)); if (left.length === page?.marks?.length || !page) return;
  await (left.length ? store.set({ page: { ...page, marks: left } }) : store.remove('page')); await overlay.setPage(null);
}
function go(i) {
  at = i; since = clock(); shown = ''; bad = { k: '', t: 0 }; mem.arrows = 0; rule().enter?.(); render(); aim();
  say(`${X('of', i + 1, steps.length)}. ${say2(step().do)}. ${say2(step().why)}`);
}
function pass() {
  render(true); const next = steps[at + 1], made = fresh().map(m => m.id); if (made.length) { saved.made[cur.id] = [...new Set([...saved.made[cur.id], ...made])]; save(); }
  passing = setTimeout(() => { passing = 0; if (next) go(at + 1); else finish(); }, 850); if (next) $('say').textContent = X('stepDone');
}
function finish() {
  saved.done[cur.id] = true; save(); over = true; letGo(); aim(true); render();
  const n = P.next(cur.id, saved.done); say(`${X('lessonDone')}. ${say2(cur.tip)} ${n ? X('next', say2(P.lesson(n).name)) : X('doneAll')}`);
  $('lesson').querySelector('.main')?.focus({ preventScroll: true });
}
const skip = () => { const i = P.ids.indexOf(cur.id), n = P.ids.slice(i + 1).find(id => !saved.done[id] && !!P.lesson(id).more === !!cur.more); if (n) begin(n); else { cur = null; letGo(); aim(true); render(); } };
// The blue frame, and the page brought to where it can be seen.
function aim(none) {
  for (const e of document.querySelectorAll('.aim')) e.classList.remove('aim'); if (none) return;
  const list = (rule().at || []).map($); for (const e of list) e.classList.add('aim'); if (!list[0]) return;
  const r = list[0].getBoundingClientRect(), f = now().room; if (r.height && (r.y < f.y + 8 || r.bottom > f.y + f.h - 8)) scrollBy({ top: r.y - f.y - f.h / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
}
// Something between you and the step, whatever the step is.
function inTheWay() {
  if (step().id === 'open') return ''; if (!overlay.open) return 'x_closed';
  const free = FREE[cur.id] || [], n = now(), a = document.activeElement;
  if (overlay.presenting && !free.includes('x_live')) return 'x_live'; if (n.ice && !free.includes('x_ice')) return 'x_ice';
  if (!n.bar && !n.desk && !overlay.presenting) return 'x_bar'; if (a?.matches?.('#shop input, #shop select')) return 'x_box';
  const by = (rule().at || []).map(id => under($(id))).find(Boolean); if (by) return by.matches('.bar') ? 'x_over' : 'x_under';
  return rule().off?.() || '';
}
// Is a panel or the toolbar of Sharh on top of it?
const under = e => { const r = e.getBoundingClientRect(), top = document.querySelector('[data-sharh=top]')?.shadowRoot?.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return top?.closest('.ui:not(.toast)'); };
function tick() {
  fit(); sessionStorage.open = overlay.open ? 1 : ''; if (mem.guide) seeBack();
  if (!cur || over || passing || root.classList.contains('shooting') || document.querySelector('[data-sharh=rec]')) return;   // not while pictures are taken or steps recorded
  if (overlay.open && ['start', 'list'].includes(step().id) && !marks().length && clock() - since > 900) { steps.splice(at, 0, P.FIRST); go(at); return; }
  if (rule().back?.()) { go(at - 1); shown = 'x_lost'; render(); return; }
  if ((step().id === 'open' || overlay.open) && rule().ok()) { pass(); return; }
  const k = inTheWay(); if (k !== bad.k) bad = { k, t: clock() };
  const want = k && clock() - bad.t > 1200 ? k : clock() - since > (step().id === 'open' ? 6000 : 12000) ? 'help' : k || shown === 'x_lost' ? shown : '';
  if (want !== shown) { shown = want; render(); $('lesson').querySelector('.hint')?.scrollIntoView({ block: 'nearest' }); if (shown) say(shown === 'help' ? say2(step().help) : X(shown)); }
}
// The guide opened in another tab. Coming back here is the end of that lesson.
async function seeBack() { const t = await chrome.tabs.getCurrent(), here = !document.hidden && document.hasFocus() && t?.active; if (!here) mem.left = true; else if (mem.left) mem.back = true; }

/* ---- drawing it ---- */
const button = (text, props, fn) => el('button', { type: 'button', ...props, onclick: () => fn() }, ...rich(text));
function render(ok) {
  const box = $('lesson'), had = panel.contains(document.activeElement) && document.activeElement !== panel, out = [];
  if (cur && !over) {
    const group = P.LESSONS.filter(l => !!l.more === !!cur.more), s = step();
    out.push(el('p', { className: 'count', textContent: (cur.more ? X('more') : X('basics')) + ' · ' + X('of', group.indexOf(cur) + 1, group.length) }), el('p', { className: 'name', textContent: say2(cur.name) }),
      el('div', { className: 'bars', ariaHidden: 'true' }, ...steps.map((_, i) => el('i', { className: i < at || (ok && i === at) ? 'ok' : i === at ? 'on' : '' }))),
      el('h1', { className: ok ? 'do ok' : 'do', tabIndex: -1 }, ok && el('span', { className: 'tick', textContent: '✓' }), ...rich(say2(s.do))), el('p', { className: 'why' }, ...rich(say2(s.why))));
    if (shown && !ok) out.push(el('div', { className: 'hint' }, el('p', {}, ...rich(shown === 'help' ? say2(s.help) : X(shown))), s.id === 'open' && button(X('openIt'), {}, () => overlay.open || overlay.toggle())));
    if (Sharh.lang === 'ar' && s.id === 'light' && !shown) out.push(el('p', { className: 'why', textContent: X('layout') }));
    if (!P.ids.some(id => saved.done[id]) && at === 0 && cur.id === 'mark' && !shown) out.push(el('p', { className: 'why', textContent: X('lead') }));
    out.push(el('div', { className: 'acts' }, button(X('skip'), { className: 'quiet' }, skip), at > 0 && button(X('again'), { className: 'quiet' }, () => begin(cur.id, true))));
  } else {
    const n = P.next(cur?.id || saved.at, saved.done), basics = P.basicsDone(saved.done), end = !n ? 'doneAll' : cur && !cur.more && basics && P.lesson(n).more ? 'doneB' : '';
    out.push(cur && el('p', { className: 'name', textContent: say2(cur.name) }), el('h1', { className: 'do', tabIndex: -1 }, cur && el('span', { className: 'big', textContent: '✓' }), end ? X(end) : cur ? X('done') : X('all')),
      cur && el('p', { className: 'tip' }, ...rich(say2(cur.tip))), end && el('p', { className: 'tip' }, ...rich(X(end === 'doneAll' ? 'goAll' : 'go'))),
      el('div', { className: 'acts' }, n && button(X('next', say2(P.lesson(n).name)), { className: 'main' }, () => begin(n)), cur && button(X('again'), { className: 'quiet' }, () => begin(cur.id, true))));
    if (ready && (end || !cur)) $('all').open = true;
  }
  box.replaceChildren(...out.filter(Boolean)); if (had && !panel.contains(document.activeElement)) box.querySelector('.do').focus({ preventScroll: true });
  const line = l => { const b = button(say2(l.name), {}, () => begin(l.id, saved.done[l.id])); b.prepend(el('i', { className: saved.done[l.id] ? 'ok' : '', textContent: saved.done[l.id] ? '✓' : '', ariaHidden: 'true' })); if (saved.done[l.id]) b.append(el('span', { className: 'sr', textContent: X('ticked') })); if (l === cur) b.setAttribute('aria-current', 'step'); return b; };
  const focus = [...$('list').children].indexOf(document.activeElement);
  $('list').replaceChildren(el('b', { textContent: X('basics') }), ...P.LESSONS.filter(l => !l.more).map(line), el('b', { textContent: X('more') }), ...P.LESSONS.filter(l => l.more).map(line)); if (focus > 0) $('list').children[focus].focus({ preventScroll: true });
}
function words() {
  Sharh.apply(); for (const e of document.querySelectorAll('[data-x]')) e.textContent = X(e.dataset.x); for (const e of document.querySelectorAll('[data-s]')) e.textContent = say2(P.SHOP[e.dataset.s]);
  $('text').value = say2(P.SHOP.hello); document.title = X('title'); render();
}

/* ---- room for everything: the lessons at the side where reading starts, the toolbar beside the shop ---- */
let size = '';
function fit() {
  if (overlay.presenting || root.classList.contains('shooting')) return;
  const W = root.clientWidth, H = innerHeight, rtl = Sharh.lang === 'ar', side = W >= 1240 ? 340 : W >= 900 ? 290 : W >= 720 ? 240 : 208, n = overlay.open && now(), f = n && n.bar ? n.room : null, x = rtl ? 0 : side, w = W - side;
  const p = f ? [f.y, x + w - f.x - f.w, H - f.y - f.h, f.x - x].map(v => (v < 24 ? 0 : Math.round(v)))  : [0, 0, 0, 0]; if (w - p[1] - p[3] < 300) p[1] = p[3] = 0;   // no room beside the toolbar: it lies on the shop, and a hint says how to shrink it
  const sig = [side, rtl, ...p].join(); if (sig === size) return; size = sig;
  root.style.setProperty('--side', side + 'px'); ['--t', '--r', '--b', '--l'].forEach((k, i) => root.style.setProperty(k, p[i] + 'px')); overlay.setGutter(side, rtl);
}
// The lessons stay above Sharh, so they can always be read and pressed.
function raise() { const a = document.activeElement, mine = panel.contains(a); if (panel.matches(':popover-open')) panel.hidePopover(); panel.showPopover(); if (mine) a.focus({ preventScroll: true }); }
document.addEventListener('toggle', e => { if (e.target.dataset?.sharh === 'top' && e.newState === 'open') raise(); }, true);
overlay.hooks.shoot = on => { root.classList.toggle('shooting', !!on); };
overlay.hooks.present = on => root.classList.toggle('calm', !!on);
// Sharh listens to every key on the page. On a button of the lessons, Enter and Tab belong to the button. This listener is first because Sharh adds its own when it opens.
for (const type of ['keydown', 'keyup']) addEventListener(type, e => { const b = e.composedPath()[0]; if (panel.contains(b) && (e.code === 'Tab' || (b.matches('button, a, summary') && /^(Enter|NumpadEnter|Space)$/.test(e.code)))) e.stopImmediatePropagation(); }, true);
// After a click with the mouse the button lets go of the keyboard, so the next Enter is for Sharh.
panel.addEventListener('click', e => { if (e.detail) setTimeout(() => { if (panel.contains(document.activeElement)) document.activeElement.blur(); }); });
for (const [t, v] of [['pointerdown', true], ['pointerup', false], ['pointercancel', false]]) addEventListener(t, () => { mem.press = v; }, true);

/* ---- remembering, and starting over ---- */
const save = () => { if (!clearing) chrome.storage.local.set({ practice: saved }); };
chrome.storage.local.onChanged.addListener(c => {
  if (c.settings) { const l = Sharh.pickLang(c.settings.newValue); if (l !== root.lang) { size = ''; words(); fit(); aim(); } }
  if (!c.practice || clearing) return;
  if (!c.practice.newValue) { sessionStorage.clear(); location.reload(); return; }   // started over in another tab
  const n = P.clean(c.practice.newValue), old = JSON.stringify(saved.done); Object.assign(saved.done, n.done); saved.guides = [...new Set([...saved.guides, ...n.guides])]; if (JSON.stringify(saved.done) !== old && !passing) render();
});
$('over').onclick = () => { $('ask').hidden = false; $('over').hidden = true; $('no').focus(); $('ask').scrollIntoView({ block: 'nearest' }); };
$('no').onclick = () => { $('ask').hidden = true; $('over').hidden = false; $('over').focus(); };
$('yes').onclick = async () => {
  clearing = true; if (overlay.open) overlay.toggle(); await new Promise(r => setTimeout(r, 250));   // its last save comes first
  if (saved.guides.length) await chrome.runtime.sendMessage({ type: 'practice-clean', guides: saved.guides }); await store.clear(); sessionStorage.clear(); location.reload();
};
$('lang').onclick = async () => { const s = (await chrome.storage.local.get('settings')).settings, lang = Sharh.lang === 'ar' ? 'en' : 'ar'; await chrome.storage.local.set({ settings: { ...s, lang } }); if (overlay.open) overlay.setPage(null); };
chrome.runtime.onMessage.addListener(m => {
  if (m.type === 'guide-changed' && root.classList.contains('shooting')) { mem.guide = m.id; mem.left = mem.back = false; if (!saved.guides.includes(m.id)) { saved.guides.push(m.id); save(); } }
  if (m.to !== myTab) return; if (m.type === 'toggle') overlay.toggle(); else if (m.type === 'guide-menu') __sharhGuide.menu(m.info); else overlay.hear(m);
});
async function readKeys() { const k = Object.fromEntries((await chrome.commands.getAll()).map(c => [c.name, c.shortcut])), old = openKey; openKey = k['open-sharh'] || k._execute_action || openKey; if (old !== openKey && cur) render(); }
addEventListener('focus', readKeys);
(async () => {
  myTab = (await chrome.tabs.getCurrent()).id; const got = await chrome.storage.local.get(['settings', 'practice']); Sharh.pickLang(got.settings); saved = P.clean(got.practice); await readKeys();
  chrome.storage.local.set({ news: 'seen' }); words(); fit(); panel.showPopover();
  ready = true; if (sessionStorage.open) { overlay.toggle(); await new Promise(r => setTimeout(r, 400)); }
  const all = P.ids.every(id => saved.done[id]); if (saved.done[saved.at]) { cur = null; render(); $('all').open = true; if (!all && !P.basicsDone(saved.done)) await begin(P.next(saved.at, saved.done)); } else await begin(saved.at);
  setInterval(tick, 200);
})();
