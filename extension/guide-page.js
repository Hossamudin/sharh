// The guide's part on the page, loaded only when you ask for it: the small menu, taking pictures of your steps, and Record steps.
// It never writes down what you type. When hiding is on, texts lose everything that is covered on the page, and the covers are in the pictures.
(() => {
  if (globalThis.__sharhGuide) return;
  const T = Sharh.t, Core = GuideCore, wait = ms => new Promise(r => setTimeout(r, ms)), frames = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const send = async m => { try { return await chrome.runtime.sendMessage(m); } catch { return null; } };
  const uid = () => Math.random().toString(36).slice(2, 11), R = r => ({ x: r.x, y: r.y, w: r.width, h: r.height }), grow = (r, p) => ({ x: r.x - p, y: r.y - p, w: r.w + p * 2, h: r.h + p * 2 });
  const vis = r => r.w > 0 && r.h > 0 && r.x < innerWidth && r.y < innerHeight && r.x + r.w > 0 && r.y + r.h > 0;

  /* ---------------------------------------------------------------- reading the page */
  const SKIP = /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|TEXTAREA|SELECT|IFRAME|SVG)$/i, TYPED = '[contenteditable=""],[contenteditable=true],[contenteditable=plaintext-only],[role=textbox]';
  const clean = t => (SharhGuard.on ? SharhGuard.clean(t) : t);
  // The visible words under an element. Whatever is covered on the page right now is left out, however it was found.
  // A piece of text without its covered parts. veil: areas you covered with the Hide tool, in window pixels.
  let covers = new Map(), veil = [];
  const readCovers = () => { covers = new Map(); if (SharhGuard.on) for (const n of ['sharh-private', 'sharh-private-wait']) for (const r of CSS.highlights?.get(n) || []) covers.set(r.startContainer, [...(covers.get(r.startContainer) || []), [r.startOffset, r.endOffset]]); };
  function read(n, from = 0, to = n.length) {
    if (veil.length && n.data.trim()) { const q = document.createRange(); q.selectNodeContents(n); if ([...q.getClientRects()].some(a => veil.some(b => a.x < b.x + b.w && b.x < a.right && a.y + 2 < b.y + b.h && b.y + 2 < a.bottom))) return '[hidden]'; }
    let at = from, s = ''; for (const [a, b] of (covers.get(n) || []).sort((x, y) => x[0] - y[0])) { if (b <= at || a >= to) continue; s += n.data.slice(at, Math.max(a, at)) + (a >= at ? '[hidden]' : ''); at = Math.min(b, to); }
    return (s + n.data.slice(at, to)).replace(/\s+/g, ' ');
  }
  const tidy = t => clean(t.replace(/\[hidden\](?:\s*\[hidden\])+/g, '[hidden]').replace(/ *\n+ */g, '\n').trim());
  function words(root, limit = 1500, typed = false) {     // typed: also what is written in editable areas
    readCovers();
    let out = '';
    const end = c => { out = out.replace(/[ |]+$/, ''); if (out && !out.endsWith('\n')) out += c; };
    const visit = (n, top) => {
      if (out.length >= limit) return;
      if (n.nodeType === 3) {
        const s = read(n); out += /(^|\s)$/.test(out) ? s.trimStart() : s; return;
      }
      if (n.nodeType !== 1 || SKIP.test(n.tagName) || n.dataset?.sharh || (!top && !typed && n.matches(TYPED)) || !n.checkVisibility?.({ visibilityProperty: true, opacityProperty: true })) return;
      const d = getComputedStyle(n).display, block = n.tagName === 'BR' || !/^(inline|contents|table-cell)/.test(d); if (block) end('\n');
      for (const c of (n.shadowRoot || n).childNodes) visit(c); if (block) end('\n'); else if (d === 'table-cell') out += ' | ';
    };
    visit(root, true); end('\n');
    return tidy(out).slice(0, limit);
  }
  // What the page says around a thing: its section, with the heading above it.
  function near(el, typed) {
    if (!el || el === document.body || el === document.documentElement) return '';
    let box = el;
    for (let e = el; e && e !== document.body; e = e.parentElement) { const n = e.textContent.length; if (n > 1200 && box !== el) break; box = e; if (n > 1200 || (n > 120 && /^(SECTION|ARTICLE|FORM|LI|DIALOG|TABLE|FIELDSET|DETAILS)$/.test(e.tagName))) break; }
    const text = words(box, 1500, typed); if (box.querySelector('h1,h2,h3,h4') || /^H\d$/.test(box.tagName)) return text;
    for (let e = box, i = 0; e && e !== document.body && i < 6; e = e.parentElement, i++) for (let b = e.previousElementSibling; b; b = b.previousElementSibling) { const h = /^H[1-4]$/.test(b.tagName) ? b : [...b.querySelectorAll('h1,h2,h3,h4')].at(-1); if (h) return (words(h, 200) + '\n' + text).trim(); }
    return text;
  }
  const here = () => ({ url: Core.safeUrl(location.href, SharhGuard.on, t => SharhGuard.find(t, { email: true, phone: true, card: true, secret: true, person: true })), pageTitle: clean(document.title).slice(0, 300), view: [innerWidth, innerHeight], hid: SharhGuard.on });
  // Password boxes are never in a picture, whatever is switched on.
  const locks = () => { const out = [], look = root => { for (const e of root.querySelectorAll('input[type=password]')) { const r = R(e.getBoundingClientRect()); if (vis(r)) out.push({ ...r, solid: true }); } }; look(document); return out; };

  /* ---------------------------------------------------------------- a guide from the marks on this page */
  async function settle(k, ms = 5000) {
    const end = performance.now() + ms; let was = null, calm = performance.now();
    while (performance.now() < end) {
      await new Promise(r => setTimeout(r, 40));
      const now = `${scrollX},${scrollY},${k.cam.s.toFixed(3)},${k.cam.x | 0},${k.cam.y | 0}`; if (now !== was || k.cam.to || k.seeking) { was = now; calm = performance.now(); continue; }
      if (performance.now() - calm < 140) continue;
      const slow = SharhGuard.on && SharhGuard.waiting, pics = performance.now() - calm < 1500 && [...document.images].some(i => !i.complete && vis(R(i.getBoundingClientRect())));
      if (!slow && !pics) break;
    }
    await frames();
  }
  // A mark as plain numbers in window pixels, or null when it cannot be seen.
  function data(k, m, earlier) {
    const g = k.geom(m); if (!g) return null;
    const z = k.cam.s, base = { id: m.id, type: m.type, color: m.color, ...(earlier && { earlier: true }) }, width = 5 * z * (m.th || 1), el = k.resolve(m)?.el;
    if (m.type === 'text') { const at = g.pts[0]; return vis({ x: at[0], y: at[1], w: 40, h: 20 }) ? { ...base, at, text: m.text, scale: z * (m.fs || 1) } : null; }
    if (!vis({ ...g.rect, w: g.rect.w || 1, h: g.rect.h || 1 })) return null;
    if (m.type === 'highlight') { const area = m.target.kind === 'region'; return { ...base, dark: k.isDark(el), ...(getComputedStyle(el).direction === 'rtl' && { rtl: true }), lines: g.lines.map(l => (area ? l : { x: l.x - 3 * z, y: l.y - z, w: l.w + 6 * z, h: l.h + 2 * z })) }; }
    if (m.type === 'arrow') return { ...base, width, from: g.pts[0], to: g.pts[1] };
    if (m.type === 'pen') return { ...base, width, pts: g.pts };
    if (m.type === 'box') return { ...base, width, rect: m.target.kind === 'el' ? grow(g.rect, 8 * z) : g.rect };
    if (m.type === 'focus') return { ...base, rect: grow(g.rect, 12 * z), radius: 14 * z, dim: k.settings.dim / 100, blur: k.settings.blur };
    if (m.type === 'zoom') return { ...base, rect: g.rect, scale: z };
    return { ...base, type: 'reveal', rect: g.rect };
  }
  // Things covered with the Hide tool stay covered in every picture, until you click them to show them yourself.
  const covered = k => k.marks.filter(m => m.type === 'blur' && !m.shown).map(m => k.geom(m)?.rect).filter(r => r && vis(r)).map(r => grow(r, 4));
  const ORDER = ['text', 'highlight', 'box', 'focus', 'zoom', 'arrow', 'pen', 'blur', 'reset'];
  function describe(k, batch) {
    veil = k.marks.filter(m => m.type === 'blur' && !m.shown).map(m => k.geom(m)?.rect).filter(Boolean); readCovers();
    const lead = [...batch].sort((a, b) => ORDER.indexOf(a.type) - ORDER.indexOf(b.type))[0], el = lead.target && k.resolve(lead)?.el, hiddenNow = lead.type === 'blur' && !lead.shown;
    // The words themselves are read from the page, so what is covered there stays out of the title too.
    const said = m => tidy((k.resolve(m)?.parts || []).map(q => read(q.startContainer, q.startOffset, q.endOffset)).join('')), first = el && lead.type !== 'text' ? words(el, 300, true).split('\n')[0] : '';
    const about = lead.target?.kind === 'text' ? said(lead) : lead.target?.kind === 'el' || (first && first.length < 41 && el.textContent.length < 60) ? first : '', own = batch.filter(m => m.target?.kind === 'text').map(said).filter(Boolean).join('\n');
    return { auto: { act: lead.type === 'text' ? 'said' : lead.type, label: hiddenNow ? '' : lead.type === 'text' ? lead.text : about.slice(0, 300), full: own.slice(0, 5000) }, note: batch.map(m => m.note?.trim()).filter(Boolean).join('\n\n'), pageText: hiddenNow ? '' : near(el, true) };
  }
  // Walks the steps the way presenting does, with the tools off the page. One plain picture for each step; the marks are kept as numbers.
  async function take(guide) {
    const k = globalThis.__sharh.kit, key = Sharh.keyOf(location.href), want = (await chrome.storage.local.get(key))[key]?.marks.length || 0;
    for (let i = 0; i < 60 && k.marks.length < want; i++) await wait(50);
    if (k.presenting || k.seeking) return { n: 0 };
    const y = scrollY, x = scrollX, total = k.marks.length; let n = 0, lost = 0, error = null, stopped = false;
    const shot = async (step, marks = () => []) => {
      const base = { ...here(), id: uid(), ...step }, burn = () => [...covered(k), ...locks()], where = () => JSON.stringify([burn(), marks()], (_, v) => (typeof v === 'number' ? Math.round(v / 3) : v));
      let got = null;
      for (let i = 0; i < 5; i++) {                    // if the page moved under the picture, take it again
        const was = where(), list = marks(), b = burn(); got = await send({ type: 'guide-shot', burn: i < 4 ? b : b.map(x => grow(x, 40)), view: base.view });
        if (!got?.shot) break;
        if (i === 4 || where() === was) { got = await send({ type: 'guide-step', guide, shot: got.shot, step: { ...base, marks: list } }); break; }
        await wait(150);
      }
      if (!got || got.error) { error = got?.error || 'failed'; return false; } n++; return true;
    };
    await k.shoot(true);
    try {
      if (!total) { await settle(k); await shot({ auto: { act: 'open', label: clean(document.title) }, pageText: words(document.body, 3000) }); }
      while (k.presenting && k.cursor < total && !error) {
        const from = k.cursor; k.next(); while (k.seeking) await wait(50); if (!k.presenting) break; if (k.cursor === from) break;
        let start = from; const groups = []; for (let i = from + 1; i <= k.cursor; i++) if (i === k.cursor || !k.marks[i].group) { groups.push(k.marks.slice(start, i)); start = i; }
        for (const [i, batch] of groups.entries()) {
          const alive = batch.some(m => m.type === 'reset' || k.geom(m)), last = i === groups.length - 1;
          if (!alive || !last) { lost++; await send({ type: 'guide-step', guide, step: { ...here(), id: uid(), lost: true, marks: [], ...describe(k, batch) } }); continue; }
          await settle(k); if (!k.presenting) break;
          const silent = !batch.some(m => m.note) && batch.every(m => m.type === 'reset' || (m.type === 'blur' && !m.shown)), mine = new Set(batch.map(m => m.id)), upTo = k.cursor;
          const list = () => k.marks.slice(0, upTo).filter(m => (m.type === 'focus' || m.type === 'zoom' ? k.view[m.type] === m.id : m.type === 'blur' ? mine.has(m.id) && m.shown : m.type !== 'reset')).map(m => data(k, m, !mine.has(m.id))).filter(Boolean);
          if (!await shot({ ...describe(k, batch), off: silent }, list)) break;
        }
      }
      stopped = !k.presenting && !error;
    } finally { await k.shoot(false); scrollTo({ left: x, top: y, behavior: 'instant' }); }
    return { n, lost, error, stopped };
  }

  /* ---------------------------------------------------------------- the menu, inside the toolbar's own layer */
  let menuEl = null;
  function menu(info) {
    const k = globalThis.__sharh?.kit; if (!k || !globalThis.__sharh.open) return;
    const { h } = k; if (menuEl) k.drop(menuEl);
    const go = async () => {
      k.openPop(null); const made = await send({ type: 'guide-new', title: clean(document.title) }); if (!made?.id) { k.toast(T('failed')); return; }
      const got = await take(made.id);
      if (got.error === 'permission') { await send({ type: 'guide-drop-new', id: made.id }); k.again(go); return; }
      if (got.error) k.toast(T('failed')); if (!got.n && !got.lost) { send({ type: 'guide-drop-new', id: made.id }); return; }
      send({ type: 'guide-open', id: made.id });
    };
    const every = h('input', { type: 'checkbox' }), n = k.marks.filter((m, i) => !m.group || !i).length;
    const rec = async () => {
      if (every.checked) { const got = await send({ type: 'guide-allow' }); if (!got?.on) { every.checked = false; k.toast(T('gd_allowNo')); return; } }
      k.openPop(null); const made = await send({ type: 'guide-rec', title: clean(document.title) }); if (!made?.id) { k.toast(T('failed')); return; }
      const conf = Sharh.hiding(k.settings, k.brain, k.hiding()); globalThis.__sharh.toggle(); SharhGuard.set(conf);   // the toolbar closes, the covers stay
      record({ n: 0, hint: true });
    };
    const recGo = h('button', { type: 'button', class: 'do', onclick: rec }, T('gd_recGo'));
    const line = key => h('p', {}, T(key)), sheet = menuEl = h('div', { class: 'ui pop sheet', role: 'dialog', ariaLabel: T('gd_make'), dir: Sharh.lang === 'ar' ? 'rtl' : 'ltr' }, h('h3', {}, T('gd_make')), line('gd_makeHow'),
      h('button', { type: 'button', class: 'do main', disabled: !n, onclick: go }, n ? T('gd_makeGo', n) : T('gd_makeNone')), h('hr'), h('h3', {}, T('gd_rec')), line('gd_recHow'),
      ...(info.all ? [] : [h('label', { class: 'k' }, every, h('span', {}, T('gd_every')))]), recGo, line('gd_recPriv'),
      h('hr'), h('button', { type: 'button', class: 'line', onclick: () => { k.openPop(null); send({ type: 'library' }); } }, k.icon('library'), T('openLib')));
    k.add(sheet, 'guide'); k.openPop('guide'); (info.rec ? recGo : sheet.querySelector('button:not(:disabled)')).focus({ focusVisible: !!info.rec });
  }

  /* ---------------------------------------------------------------- Record steps */
  let rec = null;
  const CLICKABLE = 'a[href],button,summary,select,input,textarea,label,option,[role=button],[role=link],[role=menuitem],[role=menuitemcheckbox],[role=menuitemradio],[role=tab],[role=option],[role=checkbox],[role=radio],[role=switch],[role=combobox],[role=treeitem],[onclick],' + TYPED;
  const fits = e => { const r = e.getBoundingClientRect(); return r.width * r.height < innerWidth * innerHeight * 0.5; };
  function thing(path) {
    const list = path.filter(e => e.nodeType === 1), at = list.slice(0, 12).findIndex(e => e.matches(CLICKABLE)); if (at >= 0 && fits(list[at])) return list[at];
    let e = list[0]; if (!e) return null; for (let i = 1; i < 5 && list[i] && getComputedStyle(e).cursor === 'pointer' && getComputedStyle(list[i]).cursor === 'pointer' && fits(list[i]); i++) e = list[i];
    return e;
  }
  const isField = e => e.matches(TYPED) || e.tagName === 'TEXTAREA' || (e.tagName === 'INPUT' && !/^(button|submit|reset|image|checkbox|radio|range|color|file)$/.test(e.type));
  // What a thing is called. For boxes you type in, this is the name of the box and never what is in it.
  function nameOf(e) {
    const field = isField(e) || e.tagName === 'SELECT', by = e.getAttribute('aria-labelledby')?.split(/\s+/).map(i => e.getRootNode().getElementById?.(i)).filter(Boolean).map(x => words(x, 120)).join(' ');
    const label = e.getAttribute('aria-label') || by || (e.labels?.length ? words(e.labels[0], 120) : '') || (field ? e.placeholder || e.getAttribute('data-placeholder') || e.getAttribute('aria-placeholder') : '') || (e.tagName === 'INPUT' && /^(button|submit|reset)$/.test(e.type) ? e.value || { submit: 'Submit', reset: 'Reset' }[e.type] : '')
      || (!field && words(e, 160)) || e.alt || (!field && (e.querySelector('img[alt]:not([alt=""])')?.alt || e.querySelector('svg title')?.textContent)) || e.title || '';
    return clean(Core.line(label)).slice(0, 160);
  }
  function about(e, x, y) {
    if (e.tagName === 'LABEL' && e.control) { const r = R(e.getBoundingClientRect()), out = about(e.control, x, y); return { ...out, marks: [{ ...out.marks[0], rect: r }] }; }
    const kind = e.getAttribute('role') || '', act = e.tagName === 'IFRAME' ? 'frame' : isField(e) ? 'type' : e.tagName === 'SELECT' || kind === 'combobox' ? 'pick' : e.type === 'checkbox' || /^(checkbox|switch|menuitemcheckbox)$/.test(kind) ? 'tick' : 'click';
    const r = R(e.getBoundingClientRect()), small = act === 'frame' || (vis(r) && ((r.w < innerWidth * 0.7 && r.h < innerHeight * 0.45) || (e.matches(CLICKABLE) && r.h < innerHeight * 0.25)));   // a button may be as wide as a narrow window
    const name = small || act !== 'click' ? nameOf(e) : ''; return { auto: { act, label: name.length < 61 || act !== 'click' || e.matches(CLICKABLE) ? name : '' }, pageText: near(e, false), marks: [{ id: uid(), type: 'ring', color: rec.color, width: 4, rect: small ? r : { x: x - 22, y: y - 22, w: 44, h: 44 } }] };
  }
  const inPill = e => rec.host && e.composedPath().includes(rec.host);
  function press(e, x, y) {
    const el = thing(e.composedPath()); if (!el) return null;
    const id = uid(), at = performance.now(), burn = locks(); if (rec.shown) rec.show(false);
    // Our strip usually went when the mouse came near. If it may still be on the screen, its place is painted over. Waiting would show the page after the click.
    if (at - rec.gone < 80) { const r = R(rec.host.getBoundingClientRect()); burn.push({ x: r.x - 32, y: r.y - 24, w: r.w + 64, h: r.h + 64, patch: true }); }
    // The picture is asked for first, then the words are read, all before the page hears about the click.
    send({ type: 'guide-press', id, burn, view: [innerWidth, innerHeight] }).then(got => { if (got?.error) blocked(got.error); });
    return { id, el, at, step: { ...here(), id, ...about(el, x, y) } };
  }
  const commit = p => { if (!p || p.done) return; p.done = true; clearTimeout(p.timer); rec.last = { el: p.el, at: performance.now(), id: p.id, act: p.step.auto.act }; send({ type: 'guide-click', id: p.id, step: p.step }).then(got => { if (!rec) return; if (got?.n) { rec.n = got.n; rec.paint(); } else if (got?.error) blocked(got.error); }); };
  const cancel = p => { if (p && !p.done) { p.done = true; clearTimeout(p.timer); send({ type: 'guide-release', id: p.id }); } };
  const ON = {
    pointerdown(e) { if (!e.isTrusted || e.button || !e.isPrimary) return; rec.down = performance.now(); cancel(rec.press); rec.press = press(e, e.clientX, e.clientY); if (rec.press) rec.press.from = [e.clientX, e.clientY]; },
    pointerup() { const p = rec.press; if (p && !p.done) p.timer = setTimeout(() => cancel(p), 500); },
    pointercancel() { cancel(rec.press); }, dragstart() { cancel(rec.press); },
    click(e) {
      if (!e.isTrusted) return; const p = rec.press, now = performance.now(), old = rec.last;
      if (p && !p.done) {
        if (Math.hypot(e.clientX - p.from[0], e.clientY - p.from[1]) > 12) { cancel(p); return; }   // selecting text, or dragging something
        if (old && now - old.at < 450 && old.el === p.el) { cancel(p); if (e.detail === 2 && old.act === 'click' && !p.el.matches('button,a[href],[role=button]')) send({ type: 'guide-double', id: old.id }); return; }   // one step, not two
        commit(p); return;
      }
      if (old && now - old.at < 300) return;             // a label passing its click on, or Enter pressing the form's button
      const r = e.target.getBoundingClientRect(); commit(press(e, r.x + r.width / 2, r.y + r.height / 2));
    },
    keydown(e) {
      if (e.code === 'Tab') rec.tab = performance.now();
      const t = e.composedPath()[0]; if (!e.isTrusted || e.isComposing || e.repeat || e.code !== 'Enter' && e.code !== 'NumpadEnter' || !(t instanceof HTMLInputElement) || !isField(t)) return;
      const r = t.getBoundingClientRect(), p = press(e, r.x, r.y); p.step.auto.act = 'enter'; commit(p);
    },
    pointerover(e) { const t = e.composedPath()[0]; rec.frame = t?.tagName === 'IFRAME' ? t : null; rec.calm(e); },
    pointermove(e) { rec.mouse = [e.clientX, e.clientY]; rec.moved = performance.now(); },
    pagehide() { commit(rec.press); },
  };
  // A click inside an embedded frame is not told to this page. All it sees is that the frame took the keyboard.
  // For a frame from another site, Chrome does not even say that the mouse went in. Then it counts if someone just pressed something and the mouse was last seen
  // beside the frame. A page that moves the keyboard there by itself, or the Tab key, is not a click.
  const inFrame = () => { let a = document.activeElement; while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement; return a?.tagName === 'IFRAME' ? a : null; };
  function clicked(r) {
    const now = performance.now(), [x, y] = rec.mouse; if (!navigator.userActivation.isActive || now - rec.tab < 500 || (rec.moved < rec.down && now - rec.down < 5000)) return false;
    return Math.hypot(Math.max(r.x - x, 0, x - r.x - r.w), Math.max(r.y - y, 0, y - r.y - r.h)) < 150;
  }
  const onBlur = () => {
    let tries = 0; const look = () => {
      const f = rec && inFrame(); if (!f) return; const r = R(f.getBoundingClientRect());
      if (rec.frame !== f && !clicked(r)) { if (++tries < 4) setTimeout(look, 40); return; }   // the news of the press can come a moment later
      commit(press({ composedPath: () => [f] }, r.x + r.w / 2, r.y + r.h / 2));
    }; setTimeout(look, 0);
  };
  function blocked() { if (!rec || rec.stuck) return; rec.stuck = true; rec.paint(); rec.show(true); }

  function record({ n = 0, hint = false }) {
    if (rec) { rec.n = Math.max(rec.n, n); rec.stuck = false; rec.paint(); return; }
    // A small strip that says it is recording. It goes away before every picture, and can be hidden.
    const host = document.createElement('div'); host.dataset.sharh = 'rec'; host.popover = 'manual';
    for (const [a, b] of Object.entries({ all: 'initial', position: 'fixed', inset: 'auto', left: '50%', bottom: '20px', transform: 'translateX(-50%)', 'z-index': '2147483647', margin: '0', padding: '0', border: '0', background: 'none', overflow: 'visible' })) host.style.setProperty(a, b, 'important');
    const root = host.attachShadow({ mode: 'open' }), css = new CSSStyleSheet(), el = (t, p = {}, ...c) => { const e = Object.assign(document.createElement(t), p); e.append(...c); return e; };
    css.replaceSync(`.r{font:13px/1.45 "Segoe UI",Tahoma,system-ui,sans-serif;color:#f3f3f1;background:#17181c;border:1px solid #2d2f36;border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,.35);padding:8px 8px 8px 14px;display:grid;gap:4px;max-width:min(440px,90vw);width:max-content}.r[dir=rtl]{padding:8px 14px 8px 8px}
      .l{display:flex;align-items:center;gap:8px}.l b{font-weight:600;margin-inline-end:8px}.l i{width:10px;height:10px;border-radius:50%;background:#ff5a43;flex:none}.stuck .l i{background:#ffd92e}
      p{margin:0;color:#c9cbd1;padding-inline-end:6px}p:empty{display:none}button{font:inherit;color:inherit;background:#2b2d34;border:0;border-radius:9px;min-height:32px;padding:0 12px;cursor:pointer}button:hover{background:#3a3d46}button.go{background:#ffd92e;color:#17181c;font-weight:600}button:focus-visible{outline:2px solid #fff;outline-offset:2px}`);
    root.adoptedStyleSheets = [css];
    const say = el('b', { role: 'status' }), more = el('p'), stop = el('button', { className: 'go', type: 'button', textContent: T('gd_stop') }), tuck = el('button', { type: 'button', textContent: T('gd_tuck'), title: T('gd_tuckTip') }), box = el('div', { className: 'r', dir: Sharh.lang === 'ar' ? 'rtl' : 'ltr' }, el('div', { className: 'l' }, el('i'), say, stop, tuck), more); root.append(box);
    let away = false, timer = 0;
    rec = { n, host, press: null, last: null, frame: null, mouse: [-1e4, 0], moved: 0, down: -1e4, tab: -1e4, stuck: false, shown: false, over: false, gone: 0, color: '#ff5a43',
      paint() { say.textContent = this.n ? T('gd_recN', this.n) : T('gd_recOn'); more.textContent = this.stuck ? T('gd_stuck') : hint && !this.n ? T('gd_recHint') : ''; box.classList.toggle('stuck', this.stuck); },
      show(on) { clearTimeout(timer); if (!on && this.shown) this.gone = performance.now(); this.shown = on && (!away || this.stuck); host.style.setProperty('visibility', this.shown ? 'visible' : 'hidden', 'important'); if (on && !host.isConnected) mount(); if (!on) timer = setTimeout(() => this.show(!this.over), 1600); },
      calm(e) { if (inPill(e)) { clearTimeout(timer); return; } this.over = !!thing(e.composedPath())?.matches(CLICKABLE); if (this.over) { if (this.shown && !this.stuck) this.show(false); } },   // out of the way before you press
    };
    const mount = () => { (document.body || document.documentElement)?.append(host); try { host.showPopover(); } catch { /* z-index still applies */ } };
    const all = e => {
      if (!rec) return; if (rec.host.isConnected && inPill(e)) {
        if (/^(pointer|mouse|click)/.test(e.type)) e.stopImmediatePropagation();   // the page does not hear about these
        if (e.type === 'click') { const b = e.composedPath().find(x => x.tagName === 'BUTTON'); if (b === stop) send({ type: 'guide-rec-stop' }); if (b === tuck) { away = true; rec.show(true); } } return;
      }
      ON[e.type]?.(e); 
    };
    const kinds = [...Object.keys(ON), 'mousedown', 'mouseup']; for (const t of kinds) window.addEventListener(t, all, true); window.addEventListener('blur', onBlur);
    const beat = setInterval(() => send({ type: 'guide-beat' }), 20000);   // keeps the background awake, so the next picture is quick
    rec.end = () => { for (const t of kinds) window.removeEventListener(t, all, true); window.removeEventListener('blur', onBlur); clearInterval(beat); clearTimeout(timer); host.remove(); rec = null; if (!SharhGuard.always && !SharhGuard.keep) SharhGuard.stop(); send({ type: 'badge', text: '', hid: SharhGuard.on }); };
    rec.paint(); mount(); rec.show(true);
  }
  chrome.runtime.onMessage.addListener((m, _, reply) => { if (m.type === 'guide-stop') rec?.end(); else if (m.type === 'guide-stuck') blocked(); else if (m.type === 'guide-resume') { if (rec) { rec.stuck = false; rec.paint(); } } else if (m.type === 'guide-ping') reply({ on: !!rec }); });
  globalThis.__sharhGuide = { menu, take, record };
})();
