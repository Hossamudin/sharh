// Choosing a mark: what is under the pointer, how it stands out, where its small bar goes, and changing its size.
globalThis.SharhSelect ??= (() => {
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const toBox = (r, x, y) => Math.hypot(Math.max(r.x - x, 0, x - r.x - r.w), Math.max(r.y - y, 0, y - r.y - r.h));
  const toEdge = (r, x, y) => toBox(r, x, y) || Math.max(0, Math.min(x - r.x, r.x + r.w - x, y - r.y, r.y + r.h - y));
  function toLine(pts, x, y) {
    let best = pts.length ? Math.hypot(x - pts[0][0], y - pts[0][1]) : Infinity;
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], l = (bx - ax) ** 2 + (by - ay) ** 2, t = l ? clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l, 0, 1) : 0;
      best = Math.min(best, Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)));
    }
    return best;
  }
  /* Every mark within reach, the nearest first. The list is in drawing order, and each entry has one of:
     line (points), ring (an outline), solid (a label) or fill (areas that lie under everything else). half: half the thickness on screen. */
  function hits(list, x, y, reach = 18) {
    const out = [];
    list.forEach((m, top) => {
      const half = m.half || 0; let d, rank, inner = false;
      if (m.line) rank = d = Math.max(0, toLine(m.line, x, y) - half);
      else if (m.solid) { d = toBox(m.solid, x, y); rank = d; d *= 2; }
      else if (m.fill) { d = Math.min(...m.fill.map(r => toBox(r, x, y))); rank = d + 8; d *= 3; }   // a line crossing it is easier to miss, so the line wins close by
      else {
        rank = d = Math.max(0, toEdge(m.ring, x, y) - half);
        if (d >= reach && !toBox(m.ring, x, y)) { inner = true; d = 0; rank = m.ring.w * m.ring.h; }   // inside: only when nothing is closer, and the smallest first
      }
      if (d < reach) out.push({ id: m.id, inner, rank: Math.round(rank), top });
    });
    return out.sort((a, b) => a.inner - b.inner || a.rank - b.rank || b.top - a.top);
  }
  // The one a press acts on. The chosen mark keeps the press when it is about as near as the nearest, or when it was chosen right here (stay).
  function take(stack, sel, stay) {
    const [top] = stack, mine = stack.find(m => m.id === sel);
    return mine && (stay || (mine.inner === top.inner && mine.rank <= top.rank + 4)) ? sel : top?.id ?? null;
  }
  // The next one underneath. seen: what was already chosen at this spot.
  const under = (stack, seen) => (stack.find(m => !seen.includes(m.id)) || stack.find(m => m.id !== seen.at(-1)))?.id ?? null;

  /* A point is [x, y, ...anything]: whatever comes after x and y, such as pen pressure, stays as it is. */
  const carry = (pts, from) => pts.map((p, i) => (p.length > 2 ? p : [...p, ...(from?.[i]?.slice(2) || [])]));
  const scale = (pts, [ox, oy], sx, sy) => pts.map(([x, y, ...rest]) => [ox + (x - ox) * sx, oy + (y - oy) * sy, ...rest]);
  // Dragging corner k (0 1 / 2 3) by dx, dy: the opposite corner stays. even keeps the proportions.
  function fit(r, k, dx, dy, even, min = 10) {
    const right = k % 2 === 1, low = k > 1, o = [right ? r.x : r.x + r.w, low ? r.y : r.y + r.h], ex = right ? dx : -dx, ey = low ? dy : -dy;
    const least = n => Math.min(1, min / n);
    if (!even) return { o, sx: r.w > 1 ? Math.max((r.w + ex) / r.w, least(r.w)) : 1, sy: r.h > 1 ? Math.max((r.h + ey) / r.h, least(r.h)) : 1 };
    const w = Math.max(r.w, 1), h = Math.max(r.h, 1), s = clamp(1 + (ex * w + ey * h) / (w * w + h * h), least(Math.max(w, h)), 60);
    return { o, sx: s, sy: s };
  }

  const meet = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  /* A place for a small bar near a mark: beside it, on screen, and clear of the tools. When the mark leaves no room beside it,
     the nearest place that covers none of its lines. side: 'mid' or 'start' | 'end' of the edge. */
  function place({ w, h }, box, view, { blocked = [], ink = [], gap = 12, side = 'mid' } = {}) {
    const x0 = view.x + 8, y0 = view.y + 8, x1 = Math.max(x0, view.x + view.w - w - 8), y1 = Math.max(y0, view.y + view.h - h - 8);
    const xs = { mid: box.x + box.w / 2 - w / 2, start: box.x, end: box.x + box.w - w }, across = [side, 'mid', 'start', 'end'].map(k => clamp(xs[k], x0, x1));
    const down = [box.y + box.h / 2 - h / 2, box.y, box.y + box.h - h].map(v => clamp(v, y0, y1));
    const spots = [...[box.y - h - gap, box.y + box.h + gap].flatMap(y => across.map(x => [x, y])), ...[box.x + box.w + gap, box.x - w - gap].flatMap(x => down.map(y => [x, y]))];
    for (const [x, y] of spots) if (x >= x0 && x <= x1 && y >= y0 && y <= y1 && ![box, ...blocked].some(b => meet({ x, y, w, h }, b))) return { x, y };
    let best = null, low = Infinity;
    const hx = clamp(xs[side], x0, x1), hy = clamp(box.y + gap, y0, y1);
    for (let i = 0; i <= 12; i++) for (let j = 0; j <= 12; j++) {
      const p = i + j ? { x: x0 + (x1 - x0) * i / 12, y: y0 + (y1 - y0) * j / 12, w, h } : { x: hx, y: hy, w, h };
      const at = blocked.filter(b => meet(p, b)).length * 1e6 + ink.filter(([x, y]) => x > p.x - 6 && x < p.x + w + 6 && y > p.y - 6 && y < p.y + h + 6).length * 3000 + Math.hypot(p.x - hx, p.y - hy);
      if (at < low) { low = at; best = p; }
    }
    return { x: best.x, y: best.y };
  }

  /* How marks stand out. A light ring and a dark or coloured one together, so it shows on any page and beside any mark colour. */
  const LOOK = { over: ['#17181c', 1.4, '#fff'], sel: ['#2f7bff', 2.6, 'rgba(0,0,0,.3)'], doom: ['#ff3b30', 2.6, 'rgba(0,0,0,.3)'] };
  const ring = (how, z = 1) => { const [c, n, out] = LOOK[how], q = v => (v / z).toFixed(2) + 'px'; return `0 0 0 ${q(2)} #fff,0 0 0 ${q(2 + n * 1.3)} ${c},0 0 0 ${q(3.5 + n * 1.3)} ${out},0 0 ${q(8)} ${q(3)} rgba(0,0,0,.4)`; };

  function hints(h, s) {
    const layer = h('div', { class: 'full' }), tag = h('div', { class: 'ui tag' }), lit = new Map(), pool = [];
    const put = (e, k, v) => { if (e.getAttribute(k) !== v) e.setAttribute(k, v); };
    // Wider copies of the mark's own lines, right behind it, so they follow any shape and thickness.
    function trace(dom, how, back) {
      const lines = [...dom.querySelectorAll('path')], [c, n, out] = LOOK[how], coats = [[out, 2 + n * 1.3 + 1.5], [c, 2 + n * 1.3], ['#fff', 2]];
      while (back.children.length < lines.length * 3) back.append(s('path', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
      while (back.children.length > lines.length * 3) back.lastChild.remove();
      coats.forEach(([color, wide], i) => lines.forEach((l, j) => {
        const e = back.children[i * lines.length + j], w = l.getAttribute('stroke'), drawn = w && w !== 'none' ? +l.getAttribute('stroke-width') || 1 : 0;
        put(e, 'd', l.getAttribute('d') || ''); put(e, 'stroke', color); put(e, 'stroke-width', String(drawn + wide * 2)); put(e, 'fill', (l.getAttribute('fill') || 'none') === 'none' ? 'none' : color);
      }));
      if (back.nextSibling !== dom) dom.before(back);
    }
    /* list: { id, how, dom } for a drawn line, with z for a label and its scale, or { id, how, rects, round, fill } for an area. */
    function draw(list) {
      const now = new Map(list.filter(m => m.dom).map(m => [m.dom, m]));
      for (const [dom, was] of lit) if (!now.has(dom)) { if (was.back) was.back.remove(); else dom.style.removeProperty('box-shadow'); lit.delete(dom); }
      for (const [dom, m] of now) {
        const was = lit.get(dom) || {}; lit.set(dom, was);
        if (!m.z) { trace(dom, m.how, was.back ??= s('svg', { class: 'full back' })); continue; }
        const value = ring(m.how, m.z); if (was.value !== value) dom.style.setProperty('box-shadow', was.value = value);
      }
      let n = 0;
      for (const m of list) for (const r of m.rects || []) {
        const e = pool[n] || (pool[n] = layer.appendChild(h('div', { class: 'ring' }))); n++;
        e.style.cssText = `display:block;transform:translate(${r.x}px,${r.y}px);width:${r.w}px;height:${r.h}px;border-radius:${m.round || 4}px;box-shadow:${ring(m.how)};background:${m.fill ? 'rgba(255,217,46,.2)' : 'none'}`;
      }
      for (; n < pool.length && pool[n].style.display !== 'none'; n++) pool[n].style.display = 'none';
    }
    return { layer, tag, draw };
  }
  return { hits, take, under, carry, scale, fit, place, hints };
})();
