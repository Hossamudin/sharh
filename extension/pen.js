// Drawing pens and tablets: a line that gets thicker as you press, and telling the pen from a resting hand.
globalThis.SharhPen ??= (() => {
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const EVEN = 0.37;                                 // the pressure that gives the thickness chosen in Settings, about how hard people write
  // How many times the chosen thickness. It rises fast at a light touch and slowly at the end, so normal writing shows a clear difference.
  const thick = p => 0.25 + 1.5 * clamp(p, 0, 1) ** 0.7;

  // Shaky pressure is averaged over the readings around it. Places are only smoothed where they lie close together, so a fast line stays under the tip.
  function calm(raw, i) {
    const at = k => raw[clamp(k, 0, raw.length - 1)], [x, y, p] = raw[i], a = at(i - 1), b = at(i + 1);
    let sum = p * 5, all = 5; for (let k = 1; k < 5; k++) { sum += (at(i - k)[2] + at(i + k)[2]) * (5 - k); all += 2 * (5 - k); }
    const far = Math.max(Math.hypot(x - a[0], y - a[1]), Math.hypot(b[0] - x, b[1] - y), 0.01), k = i && i < raw.length - 1 ? 0.25 * Math.min(1, 3 / far) ** 2 : 0;
    return [x + (a[0] + b[0] - 2 * x) * k, y + (a[1] + b[1] - 2 * y) * k, sum / all];
  }
  // Leaves out points that the ones around them already describe. A gap stays short enough for the curve between two points to follow the hand.
  function thin(pts, off = 0.4, gap = 24) {
    if (pts.length < 3) return pts.slice();
    const keep = new Uint8Array(pts.length), todo = [[0, pts.length - 1]]; keep[0] = keep[pts.length - 1] = 1;
    while (todo.length) {
      const [i, j] = todo.pop(); if (j - i < 2) continue;
      const [ax, ay, ap] = pts[i], [bx, by, bp] = pts[j], dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy; let worst = -1, at = 0;
      for (let k = i + 1; k < j; k++) {
        const [x, y, p] = pts[k], t = l ? clamp(((x - ax) * dx + (y - ay) * dy) / l, 0, 1) : 0, d = Math.hypot(x - ax - t * dx, y - ay - t * dy, (p - ap - t * (bp - ap)) * 6);
        if (d > worst) { worst = d; at = k; }
      }
      if (worst <= off && l > gap * gap) { worst = Infinity; at = (i + j) >> 1; }
      if (worst > off) { keep[at] = 1; todo.push([i, at], [at, j]); }
    }
    return pts.filter((_, i) => keep[i]);
  }
  /* A line while it is being drawn. What lies well behind the tip is finished once, so a long line costs no more than a short one. */
  function line(x, y, p) {
    const raw = [[x, y, p]], done = []; let from = 0, wide = 0, ink = '', inked = 0;
    const soft = (a, b) => thin(Array.from({ length: b - a }, (_, i) => calm(raw, a + i))).map(([x, y, p]) => [x, y, Math.round(p * 100) / 100]);
    const points = () => [...done, ...soft(from, raw.length)];
    return {
      add(x, y, p) {
        const l = raw.at(-1), far = Math.hypot(x - l[0], y - l[1]);
        if (raw.length === 1 && far < 1.2) l[2] = Math.max(l[2], p);   // not moving yet: a dot is as big as the hardest press
        if (far < 1.2) return;
        raw.push([x, y, p]);
        if (raw.length - from > 90) { const to = raw.length - 26, t = soft(from, to + 1); t.pop(); done.push(...t); from = to; }
      },
      points,
      // Its outline in two parts: what is finished, and what still changes at the tip.
      shape(w) {
        const all = points(), sure = done.length - 2;
        if (w !== wide) { wide = w; ink = ''; inked = 0; }
        if (sure > inked) { ink += outline(all, w, 1, inked, sure); inked = sure; }
        return [ink, outline(all, w, 1, inked)];
      },
    };
  }

  // A curve through all the points (centripetal Catmull-Rom), cut into pieces too short to see. Each piece ends in [x, y, half the width].
  function trail(pts, w, from = 0, to = pts.length - 1) {
    const r = p => w / 2 * thick(p ?? EVEN), out = [[pts[from][0], pts[from][1], r(pts[from][2])]];
    for (let i = from; i < to; i++) {
      const b = pts[i], c = pts[i + 1], a = pts[i - 1] || b, d = pts[i + 2] || c, len = (p, q) => Math.sqrt(Math.hypot(q[0] - p[0], q[1] - p[1])) || 1e-6;
      const t0 = len(a, b), t1 = len(b, c), t2 = len(c, d), v = k => [a[k] ?? EVEN, b[k] ?? EVEN, c[k] ?? EVEN, d[k] ?? EVEN];
      const bend = [0, 1, 2].map(k => {               // the same piece as a Bezier curve
        const [A, B, C, D] = v(k), m1 = a === b ? C - B : ((B - A) / t0 - (C - A) / (t0 + t1) + (C - B) / t1) * t1, m2 = d === c ? C - B : ((C - B) / t1 - (D - B) / (t1 + t2) + (D - C) / t2) * t1;
        return [B, B + m1 / 3, C - m2 / 3, C];
      });
      const [X, Y, P] = bend, off = Math.max(Math.hypot(X[0] - 2 * X[1] + X[2], Y[0] - 2 * Y[1] + Y[2]), Math.hypot(X[1] - 2 * X[2] + X[3], Y[1] - 2 * Y[2] + Y[3]));
      const turn = Math.abs(Math.atan2((X[1] - X[0]) * (Y[3] - Y[2]) - (Y[1] - Y[0]) * (X[3] - X[2]), (X[1] - X[0]) * (X[3] - X[2]) + (Y[1] - Y[0]) * (Y[3] - Y[2]))) || 0;
      const steps = clamp(Math.ceil(Math.max(Math.sqrt(0.75 * off / 0.08), turn / 0.2)), 1, 40);
      for (let s = 1; s <= steps; s++) { const t = s / steps, u = 1 - t, q = ([e, f, g, h]) => u * u * u * e + 3 * u * u * t * f + 3 * u * t * t * g + t * t * t * h; out.push([q(X), q(Y), r(q(P))]); }
    }
    return out;
  }
  const at = v => Math.round(v * 100) / 100;
  /* The outline of a pressed line, to be filled: strips with round ends. A new strip starts where the line turns too sharply for its
     thickness, and the round ends close the corner. part: how much of it is drawn so far, 0 to 1.
     from, to: only the piece between these two points. */
  function outline(pts, w, part = 1, from, to) {
    let q = trail(pts, w, from, to);
    if (part < 1) {
      let left = 0; for (let i = 1; i < q.length; i++) left += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]);
      left *= Math.max(0, part); const cut = [q[0]];
      for (let i = 1; i < q.length; i++) {
        const a = q[i - 1], b = q[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (l > left) { const t = left / l; cut.push(a.map((v, k) => v + (b[k] - v) * t)); break; }
        left -= l; cut.push(b);
      }
      if (q.length > 1) q = cut;
    }
    q = q.filter((p, i) => !i || Math.hypot(p[0] - q[i - 1][0], p[1] - q[i - 1][1]) > 0.02);
    if (q.length === 1) { const [x, y, r] = q[0]; return `M${at(x - r)} ${at(y)}a${at(r)} ${at(r)} 0 1 0 ${at(2 * r)} 0a${at(r)} ${at(r)} 0 1 0 ${at(-2 * r)} 0Z`; }
    const dir = q.slice(1).map((p, i) => Math.atan2(p[1] - q[i][1], p[0] - q[i][0])), out = []; let L = [], R = [];
    const side = (i, a) => { const [x, y, r] = q[i], dx = -Math.sin(a) * r, dy = Math.cos(a) * r; return [[x + dx, y + dy], [x - dx, y - dy]]; };
    const pt = p => at(p[0]) + ' ' + at(p[1]), arc = (r, p) => `A${at(r)} ${at(r)} 0 0 0 ${pt(p)}`;
    const open = (i, a) => { const [l, r] = side(i, a); L = [l]; R = [r]; L.r = q[i][2]; };
    const ahead = (l, r, a) => [[l, L.at(-1)], [r, R.at(-1)]].every(([p, o]) => (p[0] - o[0]) * Math.cos(a) + (p[1] - o[1]) * Math.sin(a) > 0);   // neither side turns back on itself, which would leave a hole
    const end = i => out.push('M' + L.map(pt).join('L') + arc(q[i][2], R.at(-1)) + 'L' + R.reverse().slice(1).map(pt).join('L') + arc(L.r, L[0]) + 'Z');
    const close = (i, a) => { const [l, r] = side(i, a); if (L.length > 1 && !ahead(l, r, a)) { end(i - 1); open(i - 1, a); } L.push(l); R.push(r); end(i); };
    open(0, dir[0]);
    for (let i = 1; i < q.length - 1; i++) {
      const a = dir[i - 1], b = dir[i], turn = Math.atan2(Math.sin(b - a), Math.cos(b - a)), mid = a + turn / 2, [l, r] = side(i, mid);
      if (Math.abs(turn) < 0.5 && ahead(l, r, a) && ahead(l, r, b)) { L.push(l); R.push(r); } else { close(i, a); open(i, b); }
    }
    close(q.length - 1, dir.at(-1));
    return out.join('');
  }

  /* One pointer at a time on the drawing layer. A touch while the pen is on the screen, or was near it moments ago, is a resting hand.
     Two fingers scroll. drop: forget what the pointer that lost its turn was doing. hold(x, y): what scrolls there.
     Each call answers: is this event for the tools? */
  const REST = 3000;
  function turns({ drop, hold, now = () => performance.now() }) {
    let own = null, pen = -Infinity, two = null, held = null; const fingers = new Map();
    const touch = e => e.pointerType === 'touch', mean = () => { const f = [...fingers.values()]; return [(f[0][0] + f[1][0]) / 2, (f[0][1] + f[1][1]) / 2]; };
    return {
      get resting() { return own?.pen || now() - pen < REST; },
      down(e) {
        if (e.pointerType === 'pen') pen = now();
        if (!touch(e)) { if (own && own.id !== e.pointerId) drop(); own = { id: e.pointerId, pen: e.pointerType === 'pen' }; return true; }
        if (e.isPrimary) { fingers.clear(); two = null; if (own && (!own.pen || now() - pen > 10000)) { drop(); own = null; } }   // the first finger: whatever was left over from before is gone
        fingers.set(e.pointerId, [e.clientX, e.clientY]);
        if (own && !own.touch) return false;
        if (fingers.size === 2 && now() - pen > 300) { if (own) drop(); own = null; two = mean(); held = hold(...two); return false; }
        if (own || fingers.size > 1 || now() - pen < REST) return false;
        own = { id: e.pointerId, touch: true }; return true;
      },
      move(e) {
        if (e.pointerType === 'pen') pen = now();
        if (!touch(e)) return !own || own.id === e.pointerId;
        if (fingers.has(e.pointerId)) fingers.set(e.pointerId, [e.clientX, e.clientY]);
        if (two && fingers.size === 2) { const m = mean(); held.scrollBy({ left: two[0] - m[0], top: two[1] - m[1], behavior: 'instant' }); two = m; }
        return own?.id === e.pointerId;
      },
      up(e) {
        if (e.pointerType === 'pen') pen = now();
        fingers.delete(e.pointerId); if (fingers.size < 2) two = null;
        if (own?.id !== e.pointerId) return false;
        own = null; return true;
      },
    };
  }
  // Every reading since the last frame, so a fast line stays round. Events made by a page have none.
  const each = e => { const all = e.getCoalescedEvents?.() || []; return all.length ? all : [e]; };
  const erasing = e => e.pointerType === 'pen' && (e.button === 5 || (e.buttons & 32) > 0);
  return { EVEN, thick, thin, line, trail, outline, turns, each, erasing };
})();
