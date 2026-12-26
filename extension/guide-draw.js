// Draws a guide's marks over its clean picture. Marks are the ones in GuideCore's object, in picture pixels.
// GuideDraw.marks(ctx, marks, at) draws them all; at(mark, index) can say how far each one is, 0 to 1, which is what a video needs.
globalThis.GuideDraw ??= (() => {
  const grow = (r, p) => ({ x: r.x - p, y: r.y - p, w: r.w + p * 2, h: r.h + p * 2 });
  const RTL = /^[^\p{L}]*[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/u;
  // The same shapes the toolbar draws on the page (boxPath and penPath in overlay.js).
  function loop({ x, y, w, h }, id, k) {
    let seed = 0; for (const c of id || '') seed = (seed * 31 + c.charCodeAt(0)) >>> 0;
    const j = n => ((((seed >> n) & 15) / 15) - 0.5) * 5 * k, q = Math.min(16 * k, w / 4, h / 4);
    return `M${x + q * 0.4} ${y + j(1)}L${x + w - q} ${y + j(3)}Q${x + w} ${y} ${x + w + j(5)} ${y + q}L${x + w + j(7)} ${y + h - q}Q${x + w} ${y + h} ${x + w - q} ${y + h + j(9)}`
      + `L${x + q} ${y + h + j(11)}Q${x} ${y + h} ${x + j(13)} ${y + h - q}L${x + j(15)} ${y + q}Q${x} ${y - 2 * k} ${x + q * 2.2} ${y - 3 * k}`;
  }
  function pen(p) {
    let d = `M${p[0][0]} ${p[0][1]}`;
    for (let i = 1; i < p.length - 1; i++) d += `Q${p[i][0]} ${p[i][1]} ${(p[i][0] + p[i + 1][0]) / 2} ${(p[i][1] + p[i + 1][1]) / 2}`;
    return d + `L${p.at(-1)[0]} ${p.at(-1)[1]}`;
  }
  // In a worker there is no page to ask, so the length is added up here. The paths above use only these letters.
  function measure(d) {
    let x = 0, y = 0, sx = 0, sy = 0, sum = 0; const to = (a, b) => { sum += Math.hypot(a - x, b - y); x = a; y = b; };
    for (const [, c, rest] of d.matchAll(/([MLQHVZ])([^MLQHVZ]*)/g)) {
      const n = (rest.match(/-?[\d.]+(?:e-?\d+)?/g) || []).map(Number);
      if (c === 'M') [sx, sy] = [x, y] = n; else if (c === 'L') to(...n); else if (c === 'H') to(n[0], y); else if (c === 'V') to(x, n[0]); else if (c === 'Z') to(sx, sy);
      else { const [a, b, e, f] = n, X = x, Y = y; for (let i = 1; i <= 12; i++) { const t = i / 12, u = 1 - t; to(u * u * X + 2 * u * t * a + t * t * e, u * u * Y + 2 * u * t * b + t * t * f); } }
    }
    return sum;
  }
  const lengthOf = d => { if (!globalThis.document) return measure(d); const e = document.createElementNS('http://www.w3.org/2000/svg', 'path'); e.setAttribute('d', d); return e.getTotalLength(); };
  function stroke(ctx, d, width, color, p, halo) {
    if (p <= 0) return;
    ctx.save(); ctx.lineCap = ctx.lineJoin = 'round'; const path = new Path2D(d);
    if (p < 1) { const n = lengthOf(d); ctx.setLineDash([n * p, n + width * 4]); }
    if (halo) { ctx.strokeStyle = halo; ctx.lineWidth = width * 1.7; ctx.stroke(path); }
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke(path); ctx.restore();
  }
  const mix = c => { const n = parseInt(c.slice(1), 16), a = c === '#ffd92e' ? 0.8 : 0.5, f = v => Math.round(v * a + 255 * (1 - a)); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; };
  const dark = c => { const n = parseInt(c.slice(1), 16); return 0.299 * (n >> 16) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255) < 105; };
  function label(ctx, m, p) {
    const z = m.scale, size = 22 * z, room = (520 - 28) * z, high = size * 1.35, lines = [];
    ctx.save(); ctx.font = `600 ${size}px "Segoe UI",Tahoma,system-ui,sans-serif`; ctx.direction = RTL.test(m.text) ? 'rtl' : 'ltr';
    for (const part of m.text.split('\n')) {
      let now = '';
      for (const w of part.split(/(?<=\s)/)) { if (now && ctx.measureText((now + w).trimEnd()).width > room) { lines.push(now.trimEnd()); now = ''; } now += w; }
      lines.push(now.trimEnd());
    }
    const w = Math.min(room, Math.max(...lines.map(l => ctx.measureText(l).width))) + 28 * z, h = lines.length * high + 14 * z, [x, y] = m.at;
    ctx.globalAlpha *= Math.min(1, p * 1.6); ctx.beginPath(); ctx.roundRect(x, y, w, h, 10 * z); ctx.fillStyle = m.color; ctx.fill();
    ctx.fillStyle = dark(m.color) ? '#fff' : '#17181c'; ctx.textBaseline = 'middle'; ctx.textAlign = 'start';
    lines.forEach((l, i) => ctx.fillText(l, ctx.direction === 'rtl' ? x + w - 14 * z : x + 14 * z, y + 6 * z + high * (i + 0.5), room)); ctx.restore();
  }
  function focus(ctx, m, p) {
    const { width: W, height: H } = ctx.canvas, copy = new OffscreenCanvas(W, H), c = copy.getContext('2d'), r = m.rect, q = Math.min(m.radius || 14, r.w / 2, r.h / 2);
    c.drawImage(ctx.canvas, 0, 0);
    ctx.save(); const hole = new Path2D(); hole.rect(0, 0, W, H); hole.roundRect(r.x, r.y, r.w, r.h, q); ctx.clip(hole, 'evenodd');
    if (m.blur) { ctx.globalAlpha = p; ctx.filter = `blur(${m.blur}px)`; const b = m.blur * 2; ctx.drawImage(copy, -b, -b, W + b * 2, H + b * 2); ctx.filter = 'none'; }   // a little larger, so the edges do not fade
    ctx.globalAlpha = 1; ctx.fillStyle = `rgba(9,10,13,${m.dim * p})`; ctx.fillRect(0, 0, W, H); ctx.restore();
  }
  function one(ctx, m, p = 1) {
    if (p <= 0) return;
    if (m.type === 'focus') focus(ctx, m, p);
    else if (m.type === 'highlight') {
      ctx.save(); if (m.dark) ctx.globalAlpha = 0.42; else ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = m.dark ? m.color : mix(m.color);
      let left = m.lines.reduce((n, l) => n + l.w, 0) * p; for (const l of m.lines) { const f = Math.min(1, Math.max(0, left / l.w)); left -= l.w; if (f) { ctx.beginPath(); ctx.roundRect(m.rtl ? l.x + l.w * (1 - f) : l.x, l.y, l.w * f, l.h, l.h * 0.15); ctx.fill(); } } ctx.restore();
    } else if (m.type === 'box') stroke(ctx, loop(m.rect, m.id, m.width / 5), m.width, m.color, p);
    else if (m.type === 'pen' && m.pts[0].length > 2) { ctx.fillStyle = m.color; ctx.fill(new Path2D(SharhPen.outline(m.pts, m.width, p))); }   // drawn with a pressed pen
    else if (m.type === 'pen') stroke(ctx, pen(m.pts), m.width, m.color, p);
    else if (m.type === 'arrow') {
      const [x1, y1] = m.from, [x2, y2] = m.to, w = m.width, cx = (x1 + x2) / 2 + (y2 - y1) * 0.16, cy = (y1 + y2) / 2 - (x2 - x1) * 0.16, an = Math.atan2(y2 - cy, x2 - cx), L = Math.min(4.4 * w, Math.hypot(x2 - x1, y2 - y1) * 0.45), tip = q => `${x2 - L * Math.cos(an + q)} ${y2 - L * Math.sin(an + q)}`;
      stroke(ctx, `M${x1} ${y1}Q${cx} ${cy} ${x2} ${y2}`, w, m.color, Math.min(1, p / 0.75)); stroke(ctx, `M${tip(0.52)}L${x2} ${y2}L${tip(-0.52)}`, w, m.color, (p - 0.7) / 0.3);
    } else if (m.type === 'ring') { const r = grow(m.rect, 1.2 * m.width), q = Math.min(r.h / 2, r.w / 2, 4 * m.width), { x, y, w, h } = r;
      stroke(ctx, `M${x + w / 2} ${y}H${x + w - q}Q${x + w} ${y} ${x + w} ${y + q}V${y + h - q}Q${x + w} ${y + h} ${x + w - q} ${y + h}H${x + q}Q${x} ${y + h} ${x} ${y + h - q}V${y + q}Q${x} ${y} ${x + q} ${y}Z`, m.width, m.color, p, 'rgba(23,24,28,.85)'); }
    else if (m.type === 'text') label(ctx, m, p);
  }
  // Hides areas for good, before a picture is kept. rects are in page pixels, k turns them into picture pixels. So few squares that no letter survives.
  function cover(x, bmp, rects, k) {
    for (const r of rects) {
      if (r.patch) { const y = Math.round((r.y + r.h / 2) * k), c = (s => { s.drawImage(bmp, Math.max(0, r.x * k - 2) | 0, y, 1, 1, 0, 0, 1, 1); return s.getImageData(0, 0, 1, 1).data; })(new OffscreenCanvas(1, 1).getContext('2d')); x.fillStyle = `rgb(${c[0]} ${c[1]} ${c[2]})`; x.fillRect(r.x * k, r.y * k, r.w * k, r.h * k); continue; }
      const a = [Math.floor(r.x * k), Math.floor(r.y * k), Math.ceil(r.w * k) + 1, Math.ceil(r.h * k) + 1]; if (r.solid) { x.fillStyle = '#8b8e97'; x.fillRect(...a); continue; }
      const n = 26 * k, s = new OffscreenCanvas(Math.max(1, Math.round(a[2] / n / 3)), Math.max(1, Math.round(a[3] / n))), y = s.getContext('2d');
      y.imageSmoothingQuality = 'high'; y.drawImage(bmp, ...a, 0, 0, s.width, s.height); x.save(); x.fillStyle = '#c9cbd1'; x.fillRect(...a); x.globalAlpha = 0.8; x.drawImage(s, ...a); x.restore();
    }
  }
  return { one, cover, measure, marks: (ctx, list, at = () => 1) => list.forEach((m, i) => one(ctx, m, at(m, i))) };
})();
