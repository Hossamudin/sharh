// The recording cursor: looks, click ripples, laser trail and quick ink that fades.
// Live hands Chrome a picture to use as the real mouse cursor, so nothing has to catch up. What Chrome cannot show that way is drawn here.
globalThis.SharhCursorArt ??= (() => {
  const ARROW = 'M4.500 2.500v16.800l4.300-3.900 2.700 6.200 3.100-1.300-2.700-6.100 5.900-.3z';
  const HAND = 'M9.100 12.800V4.300a1.750 1.750 0 0 1 3.500 0v5.600l1.300.25a1.600 1.600 0 0 1 1.900.5l1 .2a1.500 1.500 0 0 1 1.700.55c1.300.2 2 1.100 1.850 2.400l-.6 4.400c-.25 1.900-1.500 3-3.300 3h-4.100c-1.250 0-2.250-.5-3-1.500l-4.600-6.100c-.6-.8-.45-1.800.3-2.350.75-.5 1.650-.35 2.250.3z';
  const TIP = { arrow: [4.5, 2.5], hand: [10.8, 2.6] };
  const dark = hex => { const n = parseInt(hex.slice(1), 16); return 0.299 * (n >> 16) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255) < 110; };
  const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; };
  const MAX = 128;                                  // Chrome ignores a bigger cursor picture
  const BOX = { arrow: [4.5, 2.5, 17.8, 21.6], hand: [1.7, 2.5, 18.7, 22.1] };
  // One place for the sizes and colours, so the picture and the drawn cursor look the same.
  function parts(look, shape, o) {
    const halo = look === 'halo', laser = look === 'laser', size = laser ? 0 : halo ? 26 : 24 * o.size / 100;
    return { size, fill: halo ? '#ffffff' : o.color, edge: !halo && dark(o.color) ? '#ffffff' : '#17181c', line: size > 40 ? 1.1 : 1.4, alpha: halo ? 1 : o.alpha / 100, round: halo ? 64 * o.size / 100 : laser ? 16 * o.size / 100 : 0 };
  }
  // The cursor as a CSS value, with how far it reaches around the point. SVG, because Chrome draws it sharp for any screen. null when it is too big.
  // zoom: the page grows with Chrome's own zoom, a cursor picture does not.
  function picture(look, shape, o, zoom = 1) {
    const { size, fill, edge, line, alpha, round } = parts(look, shape, o), [tx, ty] = TIP[shape], b = BOX[shape], k = size / 24;
    const r = look === 'laser' ? round * 1.45 : round / 2 + 1.5, reach = [round ? r : 0, round ? r : 0, round ? r : 0, round ? r : 0];
    if (size) [(tx - b[0]) * k + 7, (ty - b[1]) * k + 5, (b[2] - tx) * k + 7, (b[3] - ty) * k + 9].forEach((v, i) => { reach[i] = Math.max(reach[i], v); });
    const [l, t, rr, bb] = reach.map(v => Math.ceil(v * zoom)), w = l + rr, hh = t + bb;
    if (w > MAX || hh > MAX) return null;
    const n = v => +v.toFixed(2);
    const body = look === 'laser'
      ? `<radialGradient id="g" r=".7071"><stop offset=".14" stop-color="#fff"/><stop offset=".4" stop-color="${o.color}"/></radialGradient><filter id="f" x="-150%" y="-150%" width="400%" height="400%"><feGaussianBlur stdDeviation="${n(round * 0.35)}"/></filter><circle r="${n(round * 0.75)}" fill="${o.color}" fill-opacity=".65" filter="url(#f)"/><circle r="${n(round / 2)}" fill="url(#g)"/>`
      : (round ? `<circle r="${n(round / 2)}" fill="${o.color}" fill-opacity="${o.alpha / 100}"/><circle r="${n(round / 2 + 0.75)}" fill="none" stroke="${o.color}" stroke-width="1.5" stroke-opacity="${n(Math.min(1, o.alpha / 100 + 0.35))}"/>` : '')
        + `<filter id="f" filterUnits="userSpaceOnUse" x="-128" y="-128" width="256" height="256" color-interpolation-filters="sRGB"><feDropShadow dx="0" dy="2" stdDeviation="3" flood-opacity=".35"/></filter><g filter="url(#f)"><path transform="scale(${n(k)}) translate(${-tx} ${-ty})" d="${shape === 'hand' ? HAND : ARROW}" fill="${fill}" stroke="${edge}" stroke-width="${line}" stroke-linejoin="round"/></g>`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" id="sharh" width="${w}" height="${hh}"><g transform="translate(${l} ${t}) scale(${n(zoom)})" opacity="${alpha}">${body}</g></svg>`;
    return { css: `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${l} ${t}, ${shape === 'hand' ? 'pointer' : 'default'}`, svg, x: l, y: t, w, h: hh, reach };
  }
  return { ARROW, HAND, TIP, rgba, parts, picture };
})();

globalThis.SharhCursor ??= ({ h, s, settings, active, lineAt, inset, zoom }) => {
  const { ARROW, HAND, TIP, rgba, parts, picture } = SharhCursorArt;
  const DRAWN = new Set(['faded', 'arrow', 'hand', 'halo', 'laser']);
  const LINK = 'a[href],button,summary,label,select,[role=button],[role=link],[role=tab]';

  const canvas = h('canvas', { class: 'full' }), g = canvas.getContext('2d');
  const dim = h('div', { class: 'full' }), ptr = h('div', { class: 'ptr' }), halo = h('i');
  const path = s('path', { 'stroke-linejoin': 'round' });
  const svg = s('svg', { viewBox: '0 0 24 24' }, path);
  ptr.append(halo, svg);

  const p = { x: -99, y: -99, sx: -99, sy: -99, seen: false, known: false, link: false, ui: false, moved: 0, down: 0, show: 0, dim: 0, ly: null, el: null, roots: [], ahead: null };
  let trail = [], rings = [], inks = [], ink = null, dirty = false, raw = 0;

  /* The page's cursor. One rule sits on the root and everything inherits it, so a link's hand also covers what is inside the link. */
  const TOP = '#s#s#s#s';                           // matches nothing: it only makes these rules outrank a page's own !important ones
  const sheet = new CSSStyleSheet(), roots = new Set();
  sheet.replaceSync(`:is(*,${TOP}),:is(*,${TOP})::before,:is(*,${TOP})::after{cursor:inherit!important}:is(:root,${TOP}){cursor:none!important}:is(${LINK},${TOP}){cursor:none!important}`);
  let now1 = null, now2 = null, forced = null, tested = null, cost = Infinity;
  const wear = root => { if (!root.adoptedStyleSheets.includes(sheet)) root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet]; roots.add(root); };
  function page(arrow, hand = arrow) {              // null: leave the page as it was
    if (arrow === null) {
      if (now1 === null) return;
      for (const r of roots) r.adoptedStyleSheets = r.adoptedStyleSheets.filter(x => x !== sheet);
      roots.clear(); unforce(); now1 = now2 = null; return;
    }
    const fresh = arrow !== now1 || hand !== now2, t0 = fresh && performance.now();
    if (fresh) {
      now1 = arrow; now2 = hand; tested = null;
      sheet.cssRules[1].style.setProperty('cursor', arrow, 'important'); sheet.cssRules[2].style.setProperty('cursor', hand, 'important');
    }
    wear(document); for (const r of p.roots) wear(r);
    // Asking for the style here makes the picture ours. Left to the page, a site that allows no other pictures would refuse it.
    if (fresh) { getComputedStyle(document.documentElement).cursor; cost = Math.min(cost, performance.now() - t0); }
    if (p.el !== tested) force(tested = p.el);
  }
  // A page can still win, with a style on the element itself or in a cascade layer. Then this one element gets ours until the pointer moves on.
  function unforce() {
    if (!forced) return; const { el, was, text, ours } = forced; forced = tested = null;
    if (el.getAttribute('style') === ours) { if (text === null) el.removeAttribute('style'); else el.setAttribute('style', text); return; }
    if (was[0]) el.style.setProperty('cursor', ...was); else el.style.removeProperty('cursor');   // the page changed other styles meanwhile
  }
  function force(el) {
    unforce(); tested = el; if (!el?.style || !el.isConnected || p.ui) return;
    const want = p.link ? now2 : now1, got = getComputedStyle(el).cursor; if (want === 'none' ? got === 'none' : got.includes('sharh')) return;
    forced = { el, was: [el.style.getPropertyValue('cursor'), el.style.getPropertyPriority('cursor')], text: el.getAttribute('style') };
    el.style.setProperty('cursor', want, 'important'); forced.ours = el.getAttribute('style');
  }

  /* What Live asks Chrome to show. null: this look is drawn instead. */
  let blocked = false, scale = 1, ratio = 0, made = '', pics = null, late = 0;
  // If a site's rules still stop the picture, Chrome says so here and we draw instead.
  const onBlock = e => { if (e.blockedURI === 'data' && e.disposition === 'enforce' && e.effectiveDirective === 'img-src') blocked = true; };
  function live(S, look, o) {
    if (S.motion !== 'live' || !DRAWN.has(look) || !p.known || !active()) return null;
    if (blocked) return null;
    if (ratio !== devicePixelRatio) { ratio = devicePixelRatio; Promise.resolve(zoom?.()).then(z => { scale = z > 0 ? z : 1; }, () => {}); }
    const key = [look, o.size, o.alpha, o.color, scale].join();
    if (key !== made) {
      made = key; document.addEventListener('securitypolicyviolation', onBlock);
      const main = picture(look, look === 'hand' ? 'hand' : 'arrow', o, scale), over = look === 'laser' || look === 'hand' ? main : picture(look, 'hand', o, scale);
      pics = main && over && { main, over };
    }
    return pics;
  }
  // Chrome drops a cursor picture that does not fit inside the page, so close to the edges it is drawn.
  // On a huge page every change of cursor makes the page stutter. There Chrome's own arrow shows in that strip instead.
  const nearEdge = ({ reach: [l, t, r, b] }) => { const v = visualViewport, x = p.x - v.offsetLeft, y = p.y - v.offsetTop; return x - l < 2 || y - t < 2 || x + r > v.width - 2 || y + b > v.height - 2; };

  function draw(now, dt) {
    const S = settings(), look = S.look, o = S.looks[look], on = active() && p.seen;
    const still = S.idle && now - p.moved > 2200, here = on && !p.ui, pic = live(S, look, o), quick = S.motion === 'live';
    const edge = here && pic && cost < 30 && nearEdge(p.link ? pic.over : pic.main);
    if (edge) late = now + 50;                      // and drawn a moment longer on the way back, until Chrome has its picture up again
    const drawn = here && DRAWN.has(look) && (!pic || now < late);
    if (here && (still || edge)) page('none'); else if (pic) page(pic.main.css, pic.over.css); else page(here && DRAWN.has(look) ? 'none' : null);
    const k = quick ? 1 : 1 - Math.exp(-dt / 38);
    if (!p.show && !p.dim) { p.sx = p.x; p.sy = p.y; }
    p.sx += (p.x - p.sx) * k; p.sy += (p.y - p.sy) * k;
    const step = dt / 140;
    p.show = quick && !still ? +drawn : Math.max(0, Math.min(1, p.show + (drawn && !still ? step : -step)));

    /* pointer */
    if (p.show > 0 && o && look !== 'spot' && look !== 'line' && DRAWN.has(look)) {
      const shape = look === 'hand' || (p.link && look !== 'laser') ? 'hand' : 'arrow';
      const { size, fill, edge: line, line: width, alpha, round } = parts(look, shape, o), press = p.down && !pic ? 0.88 : 1;
      ptr.style.display = 'block';
      ptr.style.transform = `translate(${p.sx}px,${p.sy}px)`;
      svg.style.display = look === 'laser' ? 'none' : 'block';
      if (look !== 'laser') {
        const [tx, ty] = TIP[shape];
        path.setAttribute('d', shape === 'hand' ? HAND : ARROW);
        path.setAttribute('fill', fill); path.setAttribute('stroke', line); path.setAttribute('stroke-width', width);
        svg.style.width = svg.style.height = size + 'px';
        svg.style.transformOrigin = `${tx / 24 * size}px ${ty / 24 * size}px`;
        svg.style.transform = `translate(${-tx / 24 * size}px,${-ty / 24 * size}px) scale(${press})`;
        svg.style.opacity = p.show * alpha;
      }
      halo.style.display = round ? 'block' : 'none';
      if (round) {
        halo.style.width = halo.style.height = round + 'px';
        halo.style.transform = `translate(-50%,-50%) scale(${press})`;
        halo.style.opacity = p.show * (look === 'laser' ? o.alpha / 100 : 1);
        halo.style.background = look === 'laser' ? `radial-gradient(circle,#fff 0 14%,${o.color} 40%)` : rgba(o.color, o.alpha / 100);
        halo.style.boxShadow = look === 'laser' ? `0 0 ${round * 0.7}px ${round * 0.25}px ${rgba(o.color, 0.65)}` : `0 0 0 1.500px ${rgba(o.color, Math.min(1, o.alpha / 100 + 0.35))}`;
      }
    } else ptr.style.display = 'none';

    /* spotlight and reading line: dim everything else */
    const dims = on && (look === 'spot' || look === 'line') && !still;
    p.dim = Math.max(0, Math.min(1, p.dim + (dims ? dt : -dt) / 220));
    if (p.dim > 0 && (look === 'spot' || look === 'line')) {
      const c = `rgba(9,10,13,${o.alpha / 100})`;
      dim.style.display = 'block'; dim.style.opacity = p.dim; dim.style.left = inset() + 'px'; dim.style.width = 'auto';
      if (look === 'spot') { const r = 130 * o.size / 100; dim.style.background = `radial-gradient(circle at ${p.sx - inset()}px ${p.sy}px,transparent ${r * 0.9}px,${c} ${r * 1.06}px)`; }
      else {
        if (raw) { raw = 0; p.line = lineAt(p.x, p.y); }
        const want = p.line || { y: p.y - 17, h: 34 }, half = Math.max(want.h * 0.68, 17) * o.size / 100, mid = want.y + want.h / 2;
        p.ly = p.ly === null ? mid : p.ly + (mid - p.ly) * (quick ? 1 : 1 - Math.exp(-dt / 55));
        p.lh = p.lh === undefined ? half : p.lh + (half - p.lh) * (quick ? 1 : 1 - Math.exp(-dt / 80));
        dim.style.background = `linear-gradient(${c} ${p.ly - p.lh - 6}px,transparent ${p.ly - p.lh}px ${p.ly + p.lh}px,${c} ${p.ly + p.lh + 6}px)`;
      }
    } else { dim.style.display = 'none'; p.ly = null; }

    /* trail, ripples and quick ink share one canvas */
    if (here && look === 'laser' && !still) trail.push([p.sx, p.sy, now]);
    trail = trail.filter(t => now - t[2] < 260);
    rings = rings.filter(r => now - r.t < 480);
    inks = inks.filter(i => i === ink || now - i.end < 3000);
    if (!trail.length && !rings.length && !inks.length) { if (dirty) { g.clearRect(0, 0, canvas.width, canvas.height); dirty = false; } return; }
    const d = devicePixelRatio || 1, w = Math.round(innerWidth * d), hh = Math.round(innerHeight * d);
    if (canvas.width !== w || canvas.height !== hh) { canvas.width = w; canvas.height = hh; }
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, innerWidth, innerHeight); dirty = true;
    g.lineCap = g.lineJoin = 'round';
    if (look === 'laser') for (let i = 1; i < trail.length; i++) {
      const a = 1 - (now - trail[i][2]) / 260;
      g.strokeStyle = rgba(o.color, a * 0.7 * o.alpha / 100); g.lineWidth = Math.max(0.5, 9 * a * o.size / 100);
      g.beginPath(); g.moveTo(trail[i - 1][0], trail[i - 1][1]); g.lineTo(trail[i][0], trail[i][1]); g.stroke();
    }
    if (look === 'laser' && pic && !drawn && p.ahead && trail.length > 1) {   // Chrome's dot is a frame ahead of anything drawn: reach for it
      g.strokeStyle = rgba(o.color, 0.7 * o.alpha / 100); g.lineWidth = 9 * o.size / 100; g.beginPath(); g.moveTo(p.sx, p.sy); g.lineTo(...p.ahead); g.stroke();
    }
    p.ahead = null;
    for (const r of rings) {
      const t = (now - r.t) / 480, e = 1 - (1 - t) ** 3;
      g.strokeStyle = rgba(r.color, 1 - t); g.lineWidth = 4 * (1 - t) + 1;
      g.beginPath(); g.arc(r.x, r.y, 8 + 26 * e * r.k, 0, 7); g.stroke();
    }
    for (const i of inks) {
      const q = i.pts; if (q.length < 2 && !i.nib) continue;
      g.globalAlpha = i === ink ? 1 : Math.min(1, (3000 - (now - i.end)) / 600);
      if (i.nib) {
        if (!i.path) { const [a, b] = i.nib.shape(i.w); if (i.had !== a) i.base = new Path2D(i.had = a); i.path = new Path2D(i.base); i.path.addPath(new Path2D(b)); }
        g.fillStyle = i.color; g.fill(i.path); g.globalAlpha = 1; continue;
      }
      g.strokeStyle = i.color; g.lineWidth = i.w; g.beginPath(); g.moveTo(q[0][0], q[0][1]);
      for (let n = 1; n < q.length - 1; n++) g.quadraticCurveTo(q[n][0], q[n][1], (q[n][0] + q[n + 1][0]) / 2, (q[n][1] + q[n + 1][1]) / 2);
      g.lineTo(q.at(-1)[0], q.at(-1)[1]); g.stroke(); g.globalAlpha = 1;
    }
  }

  return {
    layers: [dim, canvas, ptr], draw,
    move(e, onUi) {
      p.x = e.clientX; p.y = e.clientY; p.seen = p.known = true; p.ui = onUi; p.moved = performance.now(); raw = 1;
      const path = e.composedPath(), mine = ptr.getRootNode();
      p.el = path[0] instanceof Element && !onUi && path[0].getRootNode() !== mine ? path[0] : null;
      p.link = !onUi && path.some(n => n instanceof Element && n.matches(LINK));
      p.roots = onUi ? [] : path.filter(n => n instanceof ShadowRoot && n !== mine);
      try { const shut = p.el && globalThis.chrome?.dom?.openOrClosedShadowRoot?.(p.el); if (shut && !p.roots.includes(shut)) p.roots.push(shut); } catch { /* not that kind of element */ }
      // Where the pointer will be when this frame shows. Only for quick moves: on slow ones the guess shakes.
      const q = e.getPredictedEvents?.().at(-1), dx = q ? q.clientX - p.x : 0, dy = q ? q.clientY - p.y : 0, far = Math.hypot(dx, dy);
      p.ahead = far > 12 ? [p.x + dx * Math.min(1, 60 / far), p.y + dy * Math.min(1, 60 / far)] : null;
    },
    press(e, onUi) {
      p.down = 1; p.moved = performance.now();
      const S = settings(); if (onUi || !S.clicks || !active()) return;
      const o = S.looks[S.look], c = o && !['spot', 'line'].includes(S.look) && o.color !== '#ffffff' && o.color !== '#17181c' ? o.color : S.color;
      rings.push({ x: e.clientX, y: e.clientY, t: performance.now(), color: c, k: ['arrow', 'hand'].includes(S.look) ? 1.5 : 1.1 });
    },
    release() { p.down = 0; },
    leave() { p.seen = ['spot', 'line'].includes(settings().look) && p.seen; unforce(); p.el = null; },
    outside() { p.seen = false; },                    // over an embedded player: Chrome shows its own cursor there
    inkStart(x, y, color, w, press = null) { inks.push(ink = { pts: [[x, y]], color, w, end: 0, nib: press === null ? null : SharhPen.line(x, y, press) }); },
    inkMove(x, y, press) { if (ink?.nib) { ink.nib.add(x, y, press); ink.path = null; return; } const l = ink?.pts.at(-1); if (l && Math.hypot(x - l[0], y - l[1]) > 2) ink.pts.push([x, y]); },
    inkEnd() { if (ink) ink.end = performance.now(); ink = null; },
    inkRub(x, y) { inks = inks.filter(i => i === ink || !SharhSelect.hits([{ id: 1, line: i.nib ? i.nib.points() : i.pts, half: i.w / 2 }], x, y, 9).length); },   // the pen's eraser end
    inkDrop() { inks = inks.filter(i => i !== ink); ink = null; },
    clear() { inks = []; ink = null; rings = []; trail = []; },
    // For a clear sheet of ours that lies over the page.
    get css() { return ['spot', 'line'].includes(settings().look) ? 'default' : now1 ?? 'default'; },
    stop() { page(null); document.removeEventListener('securitypolicyviolation', onBlock); p.seen = p.known = false; p.el = null; p.roots = []; made = ''; p.show = p.dim = 0; this.clear(); },
    icon(look) {
      const f = 'currentColor';
      const v = s('svg', { viewBox: '0 0 24 24', class: 'i', 'aria-hidden': 'true' });
      const add = (d, a = {}) => v.append(s('path', { d, ...a }));
      if (look === 'normal') add(ARROW);
      else if (look === 'faded') add(ARROW, { opacity: 0.45, 'stroke-dasharray': '2 2.6' });
      else if (look === 'arrow') add(ARROW, { fill: f });
      else if (look === 'hand') add(HAND);
      else if (look === 'halo') { v.append(s('circle', { cx: 12, cy: 12, r: 9.5, fill: f, opacity: 0.35, stroke: 'none' })); add('M10 8v9.500l2.500-2.300 1.600 3.500 1.700-.7-1.600-3.500 3.400-.1z', { fill: f, 'stroke-width': 1 }); }
      else if (look === 'laser') { v.append(s('circle', { cx: 16, cy: 8, r: 3.4, fill: f })); add('M13 11L4 20', { opacity: 0.55 }); }
      else if (look === 'spot') { v.append(s('rect', { x: 2.5, y: 4, width: 19, height: 16, rx: 2, opacity: 0.5 }), s('circle', { cx: 12, cy: 12, r: 5 })); }
      else add('M4 5h16M4 19h16', { opacity: 0.4 }), add('M4 12h16', { 'stroke-width': 4 });
      return v;
    },
  };
};
