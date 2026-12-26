// Where the toolbar stands: its four sides, dragging it, its small round form, its tooltips, and the room it leaves for everything else.
globalThis.SharhDock ??= (() => {
  const SIDES = ['left', 'top', 'bottom', 'right'], AWAY = 10, PUCK = 44;   // AWAY: between the toolbar and what opens beside it
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), stands = side => side === 'left' || side === 'right';
  const rim = a => (Math.min(a.w, a.h) < 520 ? 8 : 16);                    // the gap to the edge of the window
  const meet = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  /* What is remembered: side, at (the middle of the toolbar along that side, 0 to 1), dot (the same for the round button) and small.
     at is what you asked for. The toolbar is kept on screen each time it is drawn, so a small window never spoils your place. */
  function clean(got, top) {
    const n = v => (typeof v === 'number' && v >= 0 && v <= 1 ? v : null);
    return { side: SIDES.includes(got?.side) ? got.side : top ? 'top' : 'bottom', at: n(got?.at) ?? 0.5, dot: n(got?.dot), small: got?.small === true };
  }
  function spot(side, at, { w, h }, a) {
    const m = rim(a), up = stands(side), along = (from, len, size) => clamp(from + at * len - size / 2, from + m, Math.max(from + m, from + len - size - m));
    return { x: Math.round(up ? (side === 'left' ? a.x + m : a.x + a.w - w - m) : along(a.x, a.w, w)), y: Math.round(up ? along(a.y, a.h, h) : side === 'top' ? a.y + m : a.y + a.h - h - m), w, h };
  }
  // What the toolbar leaves free: the whole window less the strip it stands in.
  function room(side, box, a) {
    const m = rim(a), r = { x0: a.x + m, y0: a.y + m, x1: a.x + a.w - m, y1: a.y + a.h - m };
    if (box) { if (side === 'left') r.x0 = box.x + box.w + AWAY; else if (side === 'right') r.x1 = box.x - AWAY; else if (side === 'top') r.y0 = box.y + box.h + AWAY; else r.y1 = box.y - AWAY; }
    return { x: r.x0, y: r.y0, w: Math.max(0, r.x1 - r.x0), h: Math.max(0, r.y1 - r.y0) };
  }
  // The side a drag would land on. The one it came from holds on while the pointer is still in its strip, and the one shown now a little longer than the others, so it never flickers in a corner.
  function aim(x, y, a, home, now, deep) {
    const far = { left: x - a.x, right: a.x + a.w - x, top: y - a.y, bottom: a.y + a.h - y };
    if (far[home] <= deep) return home;
    return SIDES.reduce((b, s) => (far[s] - (s === now ? 28 : 0) < far[b] - (b === now ? 28 : 0) ? s : b));
  }
  // A place for a panel: against the toolbar, level with the button that opened it, and clear of what is already open.
  function beside(side, { w, h }, by, r, block) {
    const x1 = Math.max(r.x, r.x + r.w - w), y1 = Math.max(r.y, r.y + r.h - h), cx = v => clamp(v, r.x, x1), cy = v => clamp(v, r.y, y1), up = stands(side);
    const x = up ? (side === 'left' ? r.x : x1) : cx(by.x + by.w / 2 - w / 2), y = up ? cy(by.y + by.h / 2 - h / 2) : side === 'top' ? r.y : y1, list = [[x, y]];
    if (block) list.push([block.x - 8 - w, y], [block.x + block.w + 8, y], [x, block.y + block.h + 8]);
    const p = list.find(([x, y], i) => (!i || (x >= r.x && x <= x1 && y >= r.y && y <= y1)) && !(block && meet({ x, y, w, h }, block))) || list[0];
    return { x: Math.round(p[0]), y: Math.round(p[1]) };
  }
  // Which groups of buttons share a line: as few lines as fit, and then the most even ones. The answer says after which groups a new line starts.
  function split(sizes, sep, max, lines) {
    let best = null;
    for (let set = 0; set < 1 << (sizes.length - 1); set++) {
      const brk = sizes.map((_, i) => !!(set & (1 << i))).slice(0, -1); if (brk.filter(Boolean).length !== lines - 1) continue;
      let now = 0, wide = 0; sizes.forEach((n, i) => { now += n + (i && !brk[i - 1] ? sep : 0); wide = Math.max(wide, now); if (brk[i]) now = 0; });
      if (wide <= max && (!best || wide < best.wide)) best = { brk, wide };
    }
    return best;
  }
  // The next button in the direction of an arrow key.
  function toward(rects, i, dx, dy) {
    const c = r => [r.x + r.w / 2, r.y + r.h / 2], [x, y] = c(rects[i]); let best = -1, low = Infinity;
    rects.forEach((r, j) => { const [a, b] = c(r), on = (a - x) * dx + (b - y) * dy, off = Math.abs((a - x) * dy) + Math.abs((b - y) * dx); if (j !== i && on > 4 && off <= on * 2 + 4 && on + off * 3 < low) { low = on + off * 3; best = j; } });
    return best;
  }

  const css = `
  .bar{--w:40px;--h:44px;--cw:26px;position:absolute;left:0;top:0;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:2px;padding:6px;padding-inline-start:28px;background:var(--ink);border:1px solid var(--line);border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,.35);pointer-events:auto;touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none}
  .bar .t{width:var(--w);height:var(--h)}.bar .c{width:var(--cw);height:var(--h)}
  .g{display:flex;flex:none;gap:2px}
  .sep{width:1px;height:28px;background:var(--line);margin:0 5px;flex:none}
  .sep.soft{background:none;margin:0}
  .bar.l1{--w:35px;--cw:22px}.bar.l1 .sep{margin:0 3px}.bar.l1 .sep.soft{margin:0}
  .bar .sep.brk{flex-basis:100%;width:0;height:0;margin:0}
  .bar.flow{--w:30px;--h:36px;--cw:20px;padding-inline-start:24px}.bar.flow .grip{inset-inline-start:1px}.bar.flow .g{display:contents}.bar.flow .sep{display:none}
  .grip{position:absolute;inset-block:5px;inset-inline-start:4px;width:24px;cursor:grab;color:var(--mute);touch-action:none}
  .grip:hover{color:var(--text)}
  .grip svg{width:10px;height:18px;fill:currentColor}
  .bar.up{--h:40px;flex-flow:column nowrap;padding:28px 6px 6px}
  .bar.up.l1{--w:36px;--h:34px;--cw:22px}.bar.up.many{--cw:22px}.bar.up.l1.many{--cw:20px}
  .bar.up .g{flex-wrap:wrap;justify-content:center;width:calc(var(--n)*(var(--w) + 2px) - 2px)}
  .bar.up .c{height:26px}
  .bar.up.two .g:nth-of-type(5) .t{width:calc((2*var(--w) - 2px)/3)}
  .bar.up .sep{width:calc(100% - 8px);height:1px;margin:4px 0}.bar.up .sep.soft{margin:1px 0}
  .bar.up .grip{inset:4px 4px auto;width:auto;height:24px}
  .bar.up .grip svg{transform:rotate(90deg)}
  .bar .go{height:var(--h)}
  .bar.up .go{margin:0;padding:0;gap:5px;width:100%}.bar.up.many .go{width:calc((var(--n) - 2)*(var(--w) + 2px) - 2px)}
  .bar.ico .go{padding:0;width:var(--w)}.bar.ico .go span{display:none}
  .held,.held *{cursor:grabbing!important}
  .bar.held{box-shadow:0 18px 46px rgba(0,0,0,.45);opacity:.94;transition:opacity .14s}
  .bar.held.turn{opacity:.5}
  .puck{position:absolute;left:0;top:0;width:${PUCK}px;height:${PUCK}px;border-radius:50%;background:var(--ink);box-shadow:0 0 0 1px rgba(255,255,255,.22),0 6px 18px rgba(0,0,0,.4);pointer-events:auto;touch-action:none;user-select:none;-webkit-user-select:none}
  .puck:hover{background:#212329}
  .puck.held{box-shadow:0 0 0 1px rgba(255,255,255,.22),0 14px 34px rgba(0,0,0,.5)}
  .puck>svg{width:28px;height:28px}
  .puck i{position:absolute;width:20px;height:20px;border-radius:50%;display:grid;place-items:center;background:var(--mark);color:#17181c;box-shadow:0 0 0 2px var(--ink)}
  .puck i .i{width:13px;height:13px;stroke-width:2.4}
  .puck .b-guard{right:-5px;top:-5px}.puck .b-ice{left:-5px;top:-5px;background:#bfe3ff}.puck .b-tool{right:-5px;bottom:-5px;background:#fff}
  .land{position:absolute;left:0;top:0;border-radius:14px;pointer-events:none;background:rgba(255,217,46,.22);border:2px solid var(--mark);box-shadow:0 0 0 1.5px rgba(23,24,28,.65),inset 0 0 0 1.5px rgba(23,24,28,.35);transition:left .14s ease-out,top .14s ease-out,width .14s ease-out,height .14s ease-out}
  .land.round{border-radius:50%}
  .tip{position:absolute;left:0;top:0;width:max-content;background:var(--ink);border:1px solid var(--line);color:var(--text);padding:5px 9px;border-radius:7px;font-size:12px;line-height:1.45;white-space:pre-line;overflow-wrap:anywhere;pointer-events:none;box-shadow:0 4px 14px rgba(0,0,0,.3)}
  @media (prefers-reduced-motion:reduce){.land,.bar.held{transition:none}}
  `;

  /* The toolbar on the page. bar: its element, groups: its buttons in groups, area: the part of the window it may use,
     changed: draw everything again, save: keep the place, tell: say something to a screen reader. */
  function make({ h, s, T, bar, groups, shrinkBtn, area, changed, save, tell, clear }) {
    const dots = s('svg', { viewBox: '0 0 10 18', 'aria-hidden': 'true' }, ...[3, 9, 15].flatMap(y => [2, 8].map(x => s('circle', { cx: x, cy: y, r: 1.5 }))));
    const grip = h('button', { class: 'grip', type: 'button' }, dots);
    const logo = s('svg', { viewBox: '0 0 128 128', 'aria-hidden': 'true' }, ...[['24', '27', '52', '14', '7', '#74767f'], ['18', '50', '92', '30', '9', '#ffd92e'], ['30', '59', '64', '12', '6', '#17181c'], ['24', '88', '64', '14', '7', '#74767f']].map(([x, y, width, height, rx, fill]) => s('rect', { x, y, width, height, rx, fill })));
    const puck = h('button', { class: 'ui puck', type: 'button' }, logo), land = h('div', { class: 'land', hidden: true }), tip = h('div', { class: 'ui tip', hidden: true, 'aria-hidden': 'true' });
    const seps = groups.slice(1).map((_, i) => h('div', { class: 'sep' + (i === groups.length - 2 ? ' soft' : '') }));
    bar.append(grip, ...groups.flatMap((g, i) => (i ? [seps[i - 1], g] : [g])));
    let d = clean(), box = null, drag = null, plans = new Map(), planKey = '', drawn = null, quietClick = false;
    const el = () => (!bar.hidden ? bar : !puck.hidden ? puck : null), still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
    const buttons = () => [...bar.querySelectorAll('button')].filter(b => b !== grip && !b.hidden);

    /* How the buttons are laid out in the room there is. Nothing is ever left out: the buttons get a little smaller, then use more lines. */
    function wear(p) {
      if (drawn === p) return; drawn = p;
      for (const [k, on] of Object.entries({ up: p.up, l1: p.level > 0, ico: p.ico, flow: p.flow, many: p.up && p.n > 2, two: p.up && p.n === 2 })) bar.classList.toggle(k, !!on);
      bar.style.setProperty('--n', p.n || 1); bar.style.width = p.wide ? p.wide + 'px' : 'max-content'; seps.forEach((e, i) => e.classList.toggle('brk', !!p.brk?.[i]));
      bar.setAttribute('aria-orientation', p.up ? 'vertical' : 'horizontal');
    }
    function plan(side) {
      const a = area(), up = stands(side), m = rim(a), key = [a.w, a.h, bar.dir, ...groups.map(g => [...g.children].filter(b => !b.hidden).length)].join();
      if (key !== planKey) { planKey = key; plans = new Map(); drawn = null; }
      if (plans.has(up)) return plans.get(up);
      let best = null; const done = p => { wear(p); p.w = bar.offsetWidth; p.h = bar.offsetHeight; plans.set(up, p); return p; };
      if (up) {
        for (let n = 1; n < 9; n++) for (const level of [0, 1]) { best = { up, n, level, ico: n === 1 || n === 3 }; wear(best); if (bar.offsetHeight <= a.h - 2 * m) return done(best); }
        return done(best);
      }
      const frame = 28 + 6 + 2 + 1, looks = [{ level: 0 }, { level: 1 }, { level: 1, ico: true }].map(l => { wear({ ...l }); return { ...l, sizes: groups.map(g => g.offsetWidth), sep: seps[0].offsetWidth + (l.level ? 6 : 10) + 4 }; });
      for (let lines = 1; lines <= groups.length; lines++) for (const { sizes, sep, ...look } of looks) { const got = split(sizes, sep, a.w - 2 * m - frame, lines); if (got) return done({ ...look, brk: got.brk, wide: got.wide + frame }); }
      return done({ level: 1, ico: true, flow: true, wide: a.w - 2 * m });
    }
    const sized = side => { if (d.small) return { w: PUCK, h: PUCK }; const now = drawn, p = plan(side); if (now && drawn !== now) wear(now); return { w: p.w, h: p.h }; };
    const where = () => (d.small ? d.dot ?? d.at : d.at);

    function place() {
      const e = el(); if (!e) { stop(); box = null; hint(null); return; }
      const a = area(); if (!a.w || !a.h) return;
      if (drag?.moved) { if (drag.el !== e) stop(); else { drag.size = null; follow(); return; } }
      if (e === bar) { wear(plan(d.side)); roam(); }
      box = spot(d.side, where(), sized(d.side), a);
      e.style.left = box.x + 'px'; e.style.top = box.y + 'px';
      if (tipOf) (tipOf.isConnected && tipOf.getClientRects().length ? hint : () => hint(null))(tipOf);
    }
    const free = () => room(d.side, box, area());

    /* ------------------------------------------------------------ dragging */
    function down(e) {
      quietClick = false; hint(null); mute = e.target.closest('[data-tip]');
      if (e.button || drag || !e.isPrimary || !box) return;
      const on = e.currentTarget, b = e.target.closest('button'); if (on === bar && b && b !== grip) return;
      const hold = b || on; hold.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, el: on, hold, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, box, grip: b === grip, slack: e.pointerType === 'mouse' ? 4 : 8 };
    }
    function go(e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (!e.buttons) { stop(true); return; }        // let go somewhere we were not told about
      drag.x = e.clientX; drag.y = e.clientY;
      if (!drag.moved) { if (Math.hypot(drag.x - drag.x0, drag.y - drag.y0) < drag.slack) return; drag.moved = true; drag.el.classList.add('held'); land.classList.toggle('round', d.small); clear(); }
      follow();
    }
    // The toolbar follows the hand, and the outline shows where it will stand.
    function follow() {
      const g = drag, a = area(), { x, y } = g; g.size ??= Object.fromEntries(SIDES.map(k => [k, sized(k)]));
      const side = aim(x, y, a, d.side, g.to?.side, (stands(d.side) ? g.box.w : g.box.h) + rim(a) + 6), up = stands(side), size = g.size[side], len = up ? size.h : size.w, p = up ? y : x;
      let mid = p;
      if (up === stands(d.side)) mid = up ? g.box.y + g.box.h / 2 + y - g.y0 : g.box.x + g.box.w / 2 + x - g.x0;
      else if (g.grip) mid = !up && bar.dir === 'rtl' ? p + 16 - len / 2 : p - 16 + len / 2;
      const from = up ? a.y : a.x, all = up ? a.h : a.w; let at = clamp((mid - from) / all, 0, 1); if (Math.abs(at - 0.5) * all < 14) at = 0.5;   // easy to put back in the middle
      const first = land.hidden; g.to = { side, at, box: spot(side, at, size, a) };
      g.el.classList.toggle('turn', up !== stands(d.side)); g.el.style.transform = `translate(${x - g.x0}px,${y - g.y0}px)`;
      if (first) land.style.transition = 'none'; land.hidden = false;
      for (const [k, v] of [['left', g.to.box.x], ['top', g.to.box.y], ['width', g.to.box.w], ['height', g.to.box.h]]) land.style[k] = v + 'px';
      if (first) { land.offsetWidth; land.style.transition = ''; }
    }
    function stop(back) {
      if (!drag) return; const g = drag; drag = null; land.hidden = true; quietClick = !!g.moved; g.el.classList.remove('held', 'turn'); g.el.style.transform = '';
      try { g.hold.releasePointerCapture(g.id); } catch { /* it is gone already */ }
      if (back && g.moved) { changed(); glide(g.el, g.x - g.x0, g.y - g.y0); }
    }
    function drop(e) {
      if (!drag || e.pointerId !== drag.id) return;
      const g = drag, was = d.side; if (!g.moved) { stop(); return; }
      const from = { x: g.box.x + g.x - g.x0, y: g.box.y + g.y - g.y0 }; stop(); put(g.to.side, g.to.at);
      if (stands(was) === stands(d.side) || d.small) glide(g.el, from.x - box.x, from.y - box.y); else pop(g.el);
    }
    const move = (e, frames, ms) => { if (!still()) e.animate(frames, { duration: ms, easing: 'cubic-bezier(.2,.8,.2,1)' }); };
    const glide = (e, x, y) => move(e, [{ transform: `translate(${x}px,${y}px)` }, { transform: 'none' }], 190), pop = e => move(e, [{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }], 150);
    function put(side, at) { d = { ...d, side, at, dot: d.small ? at : null }; save(d); changed(); tell(T('at_' + side)); }

    /* ------------------------------------------------- the small round button */
    function shrink(v = !d.small) {
      if (drag || v === d.small || !el()) return;
      const had = el().contains(el().getRootNode().activeElement);
      if (v) { const b = shrinkBtn.getBoundingClientRect(), a = area(); d = { ...d, dot: clamp(stands(d.side) ? (b.y + b.height / 2 - a.y) / a.h : (b.x + b.width / 2 - a.x) / a.w, 0, 1) }; }   // where the button that did it was, so a second press undoes it
      d.small = v; save(d); hint(null); changed();
      if (had) (v ? puck : shrinkBtn).focus({ preventScroll: true }); pop(el());
      tell(T(v ? 'isSmall' : 'isOpen'));
    }
    // What is on now: [name of the badge, its picture, its words].
    let worn = '';
    function wearBadges(list) {
      const now = Sharh.lang + list.map(x => x[0] + x[2]).join(); if (now === worn) return; worn = now;   // not while it is being pressed for nothing
      puck.replaceChildren(logo, ...list.map(([k, pic]) => h('i', { class: 'b-' + k }, pic)));
      const on = list.length ? '\n' + T('dotOn', list.map(x => x[2]).join(T('comma'))) : '';
      puck.dataset.tip = `${T('brandBy')}\n${T('dotOpen')} (O)${on}`; puck.setAttribute('aria-label', `${T('brandBy')}. ${T('dotOpen')} (O)${on && '. ' + on.slice(1)}`);
    }

    /* ----------------------------------------------------------- the keyboard */
    // One stop for Tab, and arrows inside, as in every toolbar. The grip is its own stop: there the arrows move the toolbar.
    let stopAt = null;
    function roam() { const all = buttons(); if (!all.includes(stopAt) || stopAt.disabled) stopAt = all.find(b => !b.disabled); for (const b of all) b.tabIndex = b === stopAt ? 0 : -1; }
    const ARROW = { ArrowLeft: [-1, 0, 'left'], ArrowRight: [1, 0, 'right'], ArrowUp: [0, -1, 'top'], ArrowDown: [0, 1, 'bottom'] };
    function key(e) {
      const to = e.composedPath()[0], end = e.code === 'Home' ? 0 : e.code === 'End' ? 1 : -1, go = ARROW[e.code]; if (!go && end < 0 || e.ctrlKey || e.altKey || e.metaKey || !box) return false;
      if (to === grip || to === puck) { if (end >= 0) put(d.side, end); else step(go, e.shiftKey); return true; }
      if (!bar.contains(to)) return false;
      const all = buttons().filter(b => !b.disabled), i = all.indexOf(to); if (i < 0) return false;
      const next = end >= 0 ? all[end ? all.length - 1 : 0] : all[toward(all.map(b => { const r = b.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }), i, go[0], go[1])];
      next?.focus({ preventScroll: true }); return true;
    }
    function step([dx, dy, side], fine) {
      const a = area(), up = stands(d.side), by = up ? dy : dx;
      if (!by) { if (side !== d.side) put(side, where()); return; }                       // across: over to the other side
      const from = up ? a.y : a.x, all = up ? a.h : a.w, mid = (up ? box.y + box.h / 2 : box.x + box.w / 2) - from, at = clamp((mid + by * (fine ? 10 : 60)) / all, 0, 1), next = spot(d.side, at, box, a);
      if (next.x === box.x && next.y === box.y) put(side, { left: 0, top: 0, right: 1, bottom: 1 }[d.side]);   // at the end of this side: round the corner
      else put(d.side, at);
    }

    /* --------------------------------------------------------------- tooltips */
    let tipOf = null, mute = null;                    // mute: the button just pressed. Its name would cover what it opened
    function hint(b) {
      tipOf = b; tip.hidden = !b?.dataset.tip; if (tip.hidden || !box) { tip.hidden = true; return; }
      const r = b.getBoundingClientRect(), by = { x: r.x, y: r.y, w: r.width, h: r.height }, f = free(); tip.textContent = b.dataset.tip; tip.dir = bar.dir; tip.style.maxWidth = Math.min(330, f.w) + 'px';
      const size = { w: tip.offsetWidth, h: tip.offsetHeight }, own = bar.contains(b) || b === puck, p = own ? beside(d.side, size, by, f) : SharhSelect.place(size, by, area(), { blocked: [box], gap: 8 });
      tip.style.left = p.x + 'px'; tip.style.top = p.y + 'px';
    }
    const ours = b => b && (bar.contains(b) || b === puck || b.closest('.mini'));
    const overTip = e => { const b = e.target.closest?.('[data-tip]'); if (e.pointerType !== 'touch' && !drag && !e.buttons) { if (b !== mute) mute = null; if (ours(b) && b !== mute) hint(b); } };
    const focusTip = e => { const b = e.target.closest?.('[data-tip]'); if (bar.contains(b) && b !== grip) { stopAt = b; roam(); } if (ours(b) && b.matches(':focus-visible')) hint(b); };

    for (const e of [bar, puck]) for (const [n, f] of [['pointerdown', down], ['pointermove', go], ['pointerup', drop], ['pointercancel', () => stop(true)], ['lostpointercapture', () => stop(true)], ['contextmenu', e => e.preventDefault()], ['dragstart', e => e.preventDefault()]]) e.addEventListener(n, f);
    const clicked = f => e => { if (!quietClick || !e.detail) f(); };   // letting go after a drag is not a click; a key always is
    puck.addEventListener('click', clicked(() => shrink(false))); grip.addEventListener('click', clicked(() => tell(T('moveIt'), true)));
    grip.addEventListener('mousedown', e => e.preventDefault());

    return {
      puck, land, tip, grip, place, free, shrink, wearBadges, key, sized,
      get box() { return box; }, get side() { return d.side; }, get small() { return d.small; }, get dragging() { return !!drag?.moved; },
      load(got, top) { if (!drag) d = clean(got, top); },
      stand(side) { if (side !== d.side) put(side, 0.5); },
      cancel: () => stop(true), hush: () => hint(null),
      beside: (size, by, block) => beside(d.side, size, by, free(), block),
      listen(root) { root.addEventListener('pointerover', overTip); root.addEventListener('pointerout', e => { if (e.relatedTarget && !root.contains(e.relatedTarget)) mute = null; if (tipOf && !tipOf.matches(':focus-visible')) hint(null); }); root.addEventListener('focusin', focusTip); root.addEventListener('focusout', () => hint(null)); },
    };
  }
  return { SIDES, clean, spot, room, aim, beside, split, toward, rim, css, make };
})();
