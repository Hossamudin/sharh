// The recording cursor: looks, click ripples, laser trail and quick ink that fades.
globalThis.SharhCursor ??= ({ h, s, settings, active, lineAt, inset }) => {
  const ARROW = 'M4.500 2.500v16.800l4.300-3.900 2.700 6.200 3.100-1.300-2.700-6.100 5.900-.3z';
  const HAND = 'M9.100 12.800V4.300a1.750 1.750 0 0 1 3.500 0v5.600l1.300.25a1.600 1.600 0 0 1 1.900.5l1 .2a1.500 1.500 0 0 1 1.700.55c1.300.2 2 1.100 1.850 2.400l-.6 4.400c-.25 1.900-1.500 3-3.300 3h-4.100c-1.250 0-2.250-.5-3-1.500l-4.600-6.100c-.6-.8-.45-1.800.3-2.350.75-.5 1.650-.35 2.250.3z';
  const TIP = { arrow: [4.5, 2.5], hand: [10.8, 2.6] };
  const DRAWN = new Set(['faded', 'arrow', 'hand', 'halo', 'laser']);
  const dark = hex => { const n = parseInt(hex.slice(1), 16); return 0.299 * (n >> 16) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255) < 110; };
  const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; };

  const canvas = h('canvas', { class: 'full' }), g = canvas.getContext('2d');
  const dim = h('div', { class: 'full' }), ptr = h('div', { class: 'ptr' }), halo = h('i');
  const path = s('path', { 'stroke-linejoin': 'round' });
  const svg = s('svg', { viewBox: '0 0 24 24' }, path);
  ptr.append(halo, svg);

  const p = { x: -99, y: -99, sx: -99, sy: -99, seen: false, link: false, ui: false, moved: 0, down: 0, show: 0, dim: 0, ly: null };
  let trail = [], rings = [], inks = [], ink = null, dirty = false, hiding = false, raw = 0;
  const hide = new CSSStyleSheet(); hide.replaceSync('*,*::before,*::after{cursor:none!important}');

  const wear = root => { if (!root.adoptedStyleSheets.includes(hide)) root.adoptedStyleSheets = [...root.adoptedStyleSheets, hide]; roots.add(root); };
  const roots = new Set();
  function native(show, deep) {
    if (show) { if (hiding) { for (const r of roots) r.adoptedStyleSheets = r.adoptedStyleSheets.filter(x => x !== hide); roots.clear(); hiding = false; } return; }
    wear(document); if (deep && deep !== document && deep.adoptedStyleSheets) wear(deep);
    hiding = true;
  }
  let deepRoot = null;

  function draw(now, dt) {
    const S = settings(), look = S.look, o = S.looks[look], on = active() && p.seen;
    const still = S.idle && now - p.moved > 2200;
    const drawn = on && DRAWN.has(look) && !p.ui;
    native(!(on && !p.ui && (DRAWN.has(look) || still)), deepRoot);
    const k = S.smooth ? 1 - Math.exp(-dt / 38) : 1;
    if (!p.show && !p.dim) { p.sx = p.x; p.sy = p.y; }
    p.sx += (p.x - p.sx) * k; p.sy += (p.y - p.sy) * k;
    const step = dt / 140;
    p.show = Math.max(0, Math.min(1, p.show + (drawn && !still ? step : -step)));

    /* pointer */
    if (p.show > 0 && o && look !== 'spot' && look !== 'line' && DRAWN.has(look)) {
      const shape = look === 'hand' || (p.link && look !== 'laser') ? 'hand' : 'arrow';
      const px = 24 * o.size / 100, press = p.down ? 0.88 : 1;
      ptr.style.display = 'block';
      ptr.style.transform = `translate(${p.sx}px,${p.sy}px)`;
      svg.style.display = look === 'laser' ? 'none' : 'block';
      if (look !== 'laser') {
        const [tx, ty] = TIP[shape], size = look === 'halo' ? 26 : px;
        path.setAttribute('d', shape === 'hand' ? HAND : ARROW);
        path.setAttribute('fill', look === 'halo' ? '#ffffff' : o.color);
        path.setAttribute('stroke', look !== 'halo' && dark(o.color) ? '#ffffff' : '#17181c');
        path.setAttribute('stroke-width', size > 40 ? 1.1 : 1.4);
        svg.style.width = svg.style.height = size + 'px';
        svg.style.transformOrigin = `${tx / 24 * size}px ${ty / 24 * size}px`;
        svg.style.transform = `translate(${-tx / 24 * size}px,${-ty / 24 * size}px) scale(${press})`;
        svg.style.opacity = p.show * (look === 'halo' ? 1 : o.alpha / 100);
      }
      const round = look === 'halo' ? 64 * o.size / 100 : look === 'laser' ? 16 * o.size / 100 : 0;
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
        p.ly = p.ly === null ? mid : p.ly + (mid - p.ly) * (1 - Math.exp(-dt / 55));
        p.lh = p.lh === undefined ? half : p.lh + (half - p.lh) * (1 - Math.exp(-dt / 80));
        dim.style.background = `linear-gradient(${c} ${p.ly - p.lh - 6}px,transparent ${p.ly - p.lh}px ${p.ly + p.lh}px,${c} ${p.ly + p.lh + 6}px)`;
      }
    } else { dim.style.display = 'none'; p.ly = null; }

    /* trail, ripples and quick ink share one canvas */
    if (drawn && look === 'laser' && !still) trail.push([p.sx, p.sy, now]);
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
    for (const r of rings) {
      const t = (now - r.t) / 480, e = 1 - (1 - t) ** 3;
      g.strokeStyle = rgba(r.color, 1 - t); g.lineWidth = 4 * (1 - t) + 1;
      g.beginPath(); g.arc(r.x, r.y, 8 + 26 * e * r.k, 0, 7); g.stroke();
    }
    for (const i of inks) {
      const q = i.pts; if (q.length < 2) continue;
      g.globalAlpha = i === ink ? 1 : Math.min(1, (3000 - (now - i.end)) / 600);
      g.strokeStyle = i.color; g.lineWidth = i.w; g.beginPath(); g.moveTo(q[0][0], q[0][1]);
      for (let n = 1; n < q.length - 1; n++) g.quadraticCurveTo(q[n][0], q[n][1], (q[n][0] + q[n + 1][0]) / 2, (q[n][1] + q[n + 1][1]) / 2);
      g.lineTo(q.at(-1)[0], q.at(-1)[1]); g.stroke(); g.globalAlpha = 1;
    }
  }

  return {
    layers: [dim, canvas, ptr], draw,
    move(e, onUi) {
      p.x = e.clientX; p.y = e.clientY; p.seen = true; p.ui = onUi; p.moved = performance.now(); raw = 1;
      const el = e.composedPath()[0];
      p.link = !onUi && el instanceof Element && !!el.closest('a[href],button,summary,label,select,[role=button],[role=link],[role=tab]');
      deepRoot = el instanceof Node ? el.getRootNode() : null;
    },
    press(e, onUi) {
      p.down = 1; p.moved = performance.now();
      const S = settings(); if (onUi || !S.clicks || !active()) return;
      const o = S.looks[S.look], c = o && !['spot', 'line'].includes(S.look) && o.color !== '#ffffff' && o.color !== '#17181c' ? o.color : S.color;
      rings.push({ x: e.clientX, y: e.clientY, t: performance.now(), color: c, k: ['arrow', 'hand'].includes(S.look) ? 1.5 : 1.1 });
    },
    release() { p.down = 0; },
    leave() { p.seen = ['spot', 'line'].includes(settings().look) && p.seen; },
    outside() { p.seen = false; },                    // over an embedded player: Chrome shows its own cursor there
    inkStart(x, y, color, w) { inks.push(ink = { pts: [[x, y]], color, w, end: 0 }); },
    inkMove(x, y) { const l = ink?.pts.at(-1); if (l && Math.hypot(x - l[0], y - l[1]) > 2) ink.pts.push([x, y]); },
    inkEnd() { if (ink) ink.end = performance.now(); ink = null; },
    clear() { inks = []; ink = null; rings = []; trail = []; },
    stop() { native(true); p.seen = false; p.show = p.dim = 0; this.clear(); },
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
