// Draws a planned video (see video-plan.js), any moment of it, on any canvas. The preview and the finished file use the same code, so they look the same.
//   const show = new VideoDraw.Show(plan, load); await show.ready(t); show.frame(ctx, t);
// load(name) gives the picture as a Blob, or nothing. Only the pictures around the current moment are held.
globalThis.VideoDraw ??= (() => {
  const { FADE, MOVE, clamp } = VideoPlan, BG = '#101114', INK = '#17181c', MARK = '#ffd92e', SOFT = '#c6c9d1', DIM = '#8f939d', FONT = '"Segoe UI",Tahoma,system-ui,sans-serif';
  const inOut = e => (e < 0.5 ? 4 * e ** 3 : 1 - (2 - 2 * e) ** 3 / 2), out = e => 1 - (1 - e) ** 3, dirOf = t => (/^[^\p{L}]*[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/u.test(t) ? 'rtl' : 'ltr');

  /* ---- words ---- */
  const font = (x, size, weight) => { x.font = `${weight} ${size}px ${FONT}`; }, long = (x, t) => x.measureText(t).width;
  function wrap(x, text, room) {
    const lines = [];
    for (const part of text.trim().split(/\n+/)) {
      let now = '';
      for (const w of part.split(/(?<=\s)/)) {
        if (now && long(x, (now + w).trimEnd()) > room) { lines.push(now.trim()); now = ''; }
        if (long(x, w.trimEnd()) > room) for (const { segment } of new Intl.Segmenter().segment(w)) { if (long(x, now + segment) > room) { lines.push(now); now = ''; } now += segment; } else now += w;   // a link or another very long word
      }
      if (now.trim()) lines.push(now.trim());
    }
    return lines;
  }
  // Lines of about the same length, so no single word is left alone on the last one.
  function even(x, text, room) { const n = wrap(x, text, room).length; if (n < 2) return wrap(x, text, room); let lo = room / 2, hi = room; while (hi - lo > 8) { const mid = (lo + hi) / 2; if (wrap(x, text, mid).length > n) lo = mid; else hi = mid; } return wrap(x, text, hi); }
  // The largest size that fits, in two lines if possible, in `max` lines at most.
  function fit(x, text, room, sizes, weight, max) {
    let lines, size; for (const n of new Set([Math.min(2, max), max])) { for (size of sizes) { font(x, size, weight); lines = wrap(x, text, room); if (lines.length <= n) break; } if (lines.length <= n) break; }
    if (lines.length > max) { let last = lines.slice(max - 1).join(' '); while (last && long(x, last + '…') > room) last = last.replace(/\s*(\S|\s+)$/, ''); const word = last.replace(/\s+\S*$/, ''); lines = [...lines.slice(0, max - 1), (word.length > last.length / 2 ? word : last) + '…']; }
    else lines = even(x, text, room);
    return { lines, size, dir: dirOf(text) };
  }
  // Long text is shown a few lines at a time, cut between sentences where possible.
  function pages(x, text, room, size, max) {
    font(x, size, 400); const out = []; let now = '';
    for (const s of text.trim().split(/(?<=[.!?؟。…]\s)|\n+/)) { const both = (now + s).trim(); if (now && wrap(x, both, room).length > max) { out.push(now); now = ''; } now += /\s$/.test(s) ? s : s + ' '; }
    if (now.trim()) out.push(now);
    return out.flatMap(p => { const w = wrap(x, p, room), l = w.length > max ? w : even(x, p, room), parts = []; for (let i = 0; i < l.length; i += max) parts.push({ lines: l.slice(i, i + max), size, dir: dirOf(text) }); return parts; });
  }

  // Where things stand, for each shape. In a tall video the lowest part stays empty, because phone apps put their buttons there.
  const LOOK = {
    wide: { edge: 84, pad: 40, top: 30, foot: 34, title: [54, 48, 42], text: 38, lines: 2, more: 2, least: 150, card: [112, 96, 80, 64], sub: 42 },
    tall: { edge: 64, pad: 24, top: 44, foot: 300, title: [60, 54, 48], text: 44, lines: 4, more: 4, least: 560, card: [104, 90, 76, 62], sub: 46 },
    square: { edge: 56, pad: 28, top: 30, foot: 34, title: [50, 45, 40], text: 36, lines: 3, more: 2, least: 170, card: [92, 80, 68, 56], sub: 40 },
  };

  class Show {
    constructor(plan, load) {
      Object.assign(this, { plan, load, L: LOOK[plan.shape], pics: new Map(), rtl: plan.dir === 'rtl', x: new OffscreenCanvas(1, 1).getContext('2d') });
      const { L, x } = this, { W, H } = plan; this.badge = L.title[0] * 1.42; font(x, 30, 600); this.signed = plan.name && plan.shape === 'wide' ? long(x, plan.name) + 60 : 0;
      const room = W - L.edge * 2 - this.badge - 26;
      let high = 0;
      for (const s of plan.scenes) if (s.kind === 'step' && plan.captions) {
        const head = s.title.trim() ? fit(x, s.title, room - this.signed, L.title, 700, L.lines) : null, body = s.text.trim() ? pages(x, s.text, room - this.signed, L.text, L.more) : [];
        s.cap = { head, body, high: Math.max(this.badge, (head ? head.lines.length * head.size * 1.3 : 0) + (body.length ? Math.max(...body.map(p => p.lines.length)) * L.text * 1.42 + (head ? 10 : 0) : 0)) }; high = Math.max(high, s.cap.high);
        let sum = 0; const all = body.reduce((n, p) => n + p.lines.join('').length, 0); for (const p of body) { p.at = sum / all * s.dur; sum += p.lines.join('').length; }
      }
      const has = high || (plan.name && plan.shape !== 'wide' && plan.captions); this.band = has ? Math.round(Math.max(L.least, L.top + high + (plan.name && plan.shape !== 'wide' ? 66 : 0) + L.foot)) : 0;
      this.stage = { w: W, h: H - this.band };
      for (const s of plan.scenes) if (s.kind === 'step' && s.size) { const c = VideoPlan.camera(s.size, s.marks, this.stage, L.pad, plan.shape, s.zoom); s.view = { ...c, end: c.close || c.wide }; }
      this.layer = null;
    }
    close() { for (const p of this.pics.values()) p?.then(q => { q?.bmp.close(); }); this.pics.clear(); }
    index(t) { const s = this.plan.scenes; let i = s.length - 1; while (i && s[i].at > t + 1e-6) i--; return i; }
    // Pictures for this moment. The next one is fetched ahead.
    async ready(t) {
      const i = this.index(t); for (const [k, p] of this.pics) if (k < i - 1 || k > i + 1) { this.pics.delete(k); p.then(q => { q?.bmp.close(); }); }
      const now = this.need(i), was = this.need(i - 1); this.need(i + 1); this.now = [await was, await now, i];
      const [a, b] = this.now, s = this.plan.scenes; if (s[i].view) s[i].same = !!(a && b && s[i - 1].view && a.w === b.w && a.h === b.h && alike(a.small, b.small));
    }
    need(i) { const s = this.plan.scenes[i]; if (!s) return null; if (!this.pics.has(i)) this.pics.set(i, this.pull(s).catch(() => null)); return this.pics.get(i); }
    async pull(s) {
      if (s.kind !== 'step') { const b = this.plan.logo && await this.load('logo'); return b ? { bmp: await createImageBitmap(b) } : null; }
      const blob = s.view && await this.load(s.shot); if (!blob) return null;
      const [w, h] = s.size, q = Math.min(1, s.view.end.s * this.plan.k * 1.05), bmp = q < 0.75 ? await createImageBitmap(blob, { resizeWidth: Math.round(w * q), resizeHeight: Math.round(h * q), resizeQuality: 'high' }) : await createImageBitmap(blob);
      const c = new OffscreenCanvas(32, 24), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(bmp, 0, 0, 32, 24); const pic = { bmp, w, h, small: x.getImageData(0, 0, 32, 24).data };
      // Focus blurs the whole picture, which is slow. So it is drawn once, and the video fades to it.
      const at = s.marks.findLastIndex(m => m.type === 'focus');
      if (at >= 0) {
        const g = new OffscreenCanvas(bmp.width, bmp.height), y = g.getContext('2d'), k = bmp.width / w; y.drawImage(bmp, 0, 0); for (const m of s.marks.slice(0, at + 1)) if (m.earlier || m.type === 'focus') GuideDraw.one(y, GuideCore.scale(m, k));
        pic.blur = g; pic.over = at; }
      return pic;
    }

    /* ---- one moment. What does not move is left alone: when state(t) is the same text twice, the frames are the same ---- */
    state(t) {
      const i = this.index(t), s = this.plan.scenes[i], u = t - s.at, f = i ? clamp(u / FADE) : 1; if (f < 1) return 'fade' + t;
      if (s.kind !== 'step') return i + ':' + this.wipes(s).map(([a, b]) => clamp((u - a) / (b - a)).toFixed(3)) + clamp((u - 0.9) / 0.4).toFixed(2);
      const c = this.moving(i, u), p = this.marks(i, u); return `${i}:${c.toFixed(4)}:${p.map(v => v.toFixed(3))}:${this.words(s, u)}`;
    }
    path(i) { const s = this.plan.scenes[i], a = s.same ? this.plan.scenes[i - 1].view.end : s.view.wide, b = s.view.end; return { a, b, from: s.same ? 0.1 : 0.4, still: a.s === b.s && a.x === b.x && a.y === b.y }; }
    moving(i, u) { if (!this.plan.scenes[i].view) return 1; const p = this.path(i), d = this.plan.scenes[i].dur; return p.still ? 1 : inOut(clamp((u - p.from) / Math.min(MOVE, d * 0.4))); }
    marks(i, u) { const s = this.plan.scenes[i]; if (!s.view) return []; s.times ??= VideoPlan.times(s.marks, s.dur, !this.path(i).still, s.size[0]); return s.times.map(([a, b]) => clamp((u - a) / (b - a))); }
    words(s, u) { if (!s.cap) return ''; const n = s.cap.body.findLastIndex(p => p.at <= u), p = s.cap.body[n]; return `${n},${p?.at ? clamp((u - p.at) / 0.25).toFixed(2) : 1},${clamp((u - 0.2) / 0.3).toFixed(2)}`; }
    frame(ctx, t) {
      const { plan } = this, { W, H, k } = plan, i = this.index(t), s = plan.scenes[i], u = t - s.at, f = i ? clamp(u / FADE) : 1, p = plan.scenes[i - 1];
      ctx.setTransform(k, 0, 0, k, 0, 0); ctx.globalAlpha = 1;
      if (f >= 1) { this.whole(ctx, i, u); return; }
      this.layer ??= new OffscreenCanvas(plan.w, plan.h); const y = this.layer.getContext('2d'); y.setTransform(k, 0, 0, k, 0, 0); y.globalAlpha = 1;
      const steps = s.kind === 'step' && p.kind === 'step' && this.now[0] && this.now[1];
      // From step to step one picture turns into the other. A card first leaves and then the next thing comes, so two texts are never on top of each other.
      if (steps) { this.picture(ctx, i - 1, p.dur, s.same ? this.camera(i, u) : null); this.picture(y, i, u); } else { this.whole(y, ...(f < 0.45 ? [i - 1, p.dur] : [i, u])); ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H); }
      ctx.globalAlpha = steps ? inOut(f) : f < 0.45 ? 1 - f / 0.45 : (f - 0.45) / 0.55; ctx.drawImage(this.layer, 0, 0, W, H); ctx.globalAlpha = 1;
      if (steps) { this.floor(ctx); this.caption(ctx, p, p.dur, 1 - clamp(u / 0.2)); this.caption(ctx, s, u, clamp((u - 0.2) / 0.3)); }
    }
    whole(ctx, i, u) {
      const s = this.plan.scenes[i], pic = this.now[i === this.now[2] ? 1 : 0];
      if (s.kind !== 'step') { this.card(ctx, s, u, pic); return; }
      if (!pic) { this.slide(ctx, s, u); return; }
      this.picture(ctx, i, u); this.floor(ctx); this.caption(ctx, s, u, 1);
    }
    camera(i, u) { const p = this.path(i); return VideoPlan.between(p.a, p.b, this.moving(i, u), this.stage); }
    picture(ctx, i, u, cam) {
      const { stage, plan } = this, s = plan.scenes[i], pic = this.now[i === this.now[2] ? 1 : 0], c = cam || this.camera(i, u), at = this.marks(i, u), w = pic.w * c.s, h = pic.h * c.s;
      ctx.fillStyle = BG; ctx.fillRect(0, 0, stage.w, stage.h); ctx.save(); ctx.beginPath(); ctx.rect(0, 0, stage.w, stage.h); ctx.clip();
      ctx.save(); ctx.beginPath(); ctx.roundRect(c.x, c.y, w, h, 14); ctx.clip(); ctx.translate(c.x, c.y); ctx.scale(c.s, c.s); ctx.imageSmoothingQuality = 'high';
      const own = VideoPlan.mine(s.marks), focus = pic.blur ? s.marks[pic.over] : null, p = focus ? (focus.earlier ? 1 : at[own.indexOf(focus)]) : 0;
      if (p < 1) { ctx.drawImage(pic.bmp, 0, 0, pic.w, pic.h); if (focus) for (const m of s.marks.slice(0, pic.over)) if (m.earlier) GuideDraw.one(ctx, m); }
      if (p > 0) { ctx.globalAlpha = p; ctx.drawImage(pic.blur, 0, 0, pic.w, pic.h); ctx.globalAlpha = 1; }
      s.marks.forEach((m, j) => { if (m.type !== 'focus' && !(m.earlier && focus && j < pic.over)) GuideDraw.one(ctx, m, m.earlier ? 1 : own.includes(m) ? (m.type === 'highlight' ? inOut : out)(at[own.indexOf(m)]) : 1); });
      ctx.restore(); ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.roundRect(c.x - 0.75, c.y - 0.75, w + 1.5, h + 1.5, 14.75); ctx.stroke(); ctx.restore();
    }
    floor(ctx) {
      if (!this.band) return; const { W, H, name, shape } = this.plan, y = H - this.band; ctx.fillStyle = BG; ctx.fillRect(0, y, W, this.band);
      if (!name) return; const { L } = this; font(ctx, 30, 600); this.line(ctx, name, dirOf(name), shape === 'wide' ? 'end' : 'start', shape === 'wide' ? y + L.top + this.badge / 2 : H - L.foot - 17, DIM);
    }
    // side: 'start' is where reading starts in the guide's language. A line in the other language still reads its own way.
    line(ctx, text, dir, side, y, color, off = 0) { const left = (side === 'start') !== this.rtl, { edge } = this.L; ctx.direction = dir; ctx.textAlign = left ? 'left' : 'right'; ctx.textBaseline = 'middle'; ctx.fillStyle = color; ctx.fillText(text, left ? edge + off : this.plan.W - edge - off, y); }
    number(ctx, n, y, size) { const x = this.rtl ? this.plan.W - this.L.edge - size : this.L.edge; ctx.fillStyle = MARK; ctx.beginPath(); ctx.roundRect(x, y, size, size, size * 0.24); ctx.fill(); font(ctx, size * (n > 99 ? 0.42 : 0.58), 700); ctx.fillStyle = INK; ctx.direction = 'ltr'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(n, x + size / 2, y + size * 0.52); }
    caption(ctx, s, u, alpha) {
      if (!s.cap || alpha <= 0) return; const { L, badge } = this, { head, body } = s.cap, off = badge + 26, y = this.plan.H - this.band + L.top;
      ctx.save(); ctx.globalAlpha = alpha; this.number(ctx, s.n, y, badge); let at = y;
      if (head) { font(ctx, head.size, 700); const lh = head.size * 1.3; at += head.lines.length === 1 ? (badge - lh) / 2 : 0; for (const l of head.lines) { this.line(ctx, l, head.dir, 'start', at + lh * 0.5, '#fff', off); at += lh; } at += 10; }
      const n = body.findLastIndex(p => p.at <= u); if (n >= 0) { const p = body[n], a = p.at ? clamp((u - p.at) / 0.25) : 1, lh = p.size * 1.42; ctx.globalAlpha = alpha * a; font(ctx, p.size, 400); if (!head) at += (badge - lh) / 2 * (p.lines.length === 1); for (const l of p.lines) { this.line(ctx, l, p.dir, 'start', at + lh * 0.5, SOFT, off); at += lh; } }
      ctx.restore();
    }
    // A step without a picture: its words fill the screen.
    slide(ctx, s, u) {
      const { L, plan, x } = this, { W, H } = plan, room = W - L.edge * 2; ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
      s.big ??= { head: s.title.trim() ? fit(x, s.title, room, L.card.slice(1), 700, 4) : null, body: s.text.trim() ? fit(x, s.text, room, [L.sub, L.sub - 4, L.sub - 8], 400, plan.shape === 'wide' ? 6 : 10) : null };
      const { head, body } = s.big, b = this.badge * 1.25, high = b + (head ? 34 + head.lines.length * head.size * 1.28 : 0) + (body ? 30 + body.lines.length * body.size * 1.5 : 0); let y = (H - high) / 2;
      this.number(ctx, s.n, y, b); y += b;
      if (head) { y += 34; font(ctx, head.size, 700); for (const l of head.lines) { this.line(ctx, l, head.dir, 'start', y + head.size * 0.64, '#fff'); y += head.size * 1.28; } }
      if (body) { y += 30; font(ctx, body.size, 400); for (const l of body.lines) { this.line(ctx, l, body.dir, 'start', y + body.size * 0.75, SOFT); y += body.size * 1.5; } }
    }
    wipes(s) { s.big ??= this.measure(s); return s.big.head ? s.big.head.lines.map((_, i) => [0.25 + i * 0.32, 0.7 + i * 0.32]) : []; }
    measure(s) {
      const { L, plan, x } = this, room = plan.W - L.edge * 2 - L.card[0] * 0.5, head = s.kind === 'title' ? s.title : s.text;
      return { head: head.trim() ? fit(x, head, room, L.card, 700, 4) : null, body: s.kind === 'title' && s.text.trim() ? fit(x, s.text, room, [L.sub], 400, plan.shape === 'wide' ? 3 : 6) : null };
    }
    // First and last card: the words are marked with the highlighter, the way Sharh marks a page. Your logo and name stand below.
    card(ctx, s, u, pic) {
      const { L, plan, rtl } = this, { W, H, name } = plan, t = this.wipes(s), { head, body } = s.big, soft = clamp((u - 0.9) / 0.4), small = !head;
      ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
      const lh = head ? head.size * 1.42 : 0, logo = pic ? Math.min(small ? 220 : 96, 420 * pic.bmp.height / pic.bmp.width) : 0, ns = small ? L.card[2] : 44, sign = Math.max(logo, name ? ns * 1.3 : 0), high = (head ? head.lines.length * lh : 0) + (body ? 34 + body.lines.length * body.size * 1.5 : 0) + (sign ? sign + (head ? 64 : 0) : 0); let y = (H - high) / 2;
      if (head) head.lines.forEach((l, i) => {
        const [a, b] = t[i], e = inOut(clamp((u - a) / (b - a))), pad = head.size * 0.24; font(ctx, head.size, 700); const w = long(ctx, l) + pad * 2, x = rtl ? W - L.edge - w * e : L.edge;
        ctx.save(); ctx.beginPath(); ctx.roundRect(x, y + head.size * 0.06, w * e, head.size * 1.3, head.size * 0.1); ctx.fillStyle = MARK; ctx.fill(); ctx.clip(); this.line(ctx, l, head.dir, 'start', y + head.size * 0.71, INK, pad); ctx.restore(); y += lh;
      });
      ctx.save(); ctx.globalAlpha = small ? 1 : soft;
      if (body) { y += 34; font(ctx, body.size, 400); for (const l of body.lines) { this.line(ctx, l, body.dir, 'start', y + body.size * 0.75, SOFT); y += body.size * 1.5; } }
      if (sign) {
        if (head) y += 64; const w = pic ? pic.bmp.width * logo / pic.bmp.height : 0; if (pic) { ctx.imageSmoothingQuality = 'high'; ctx.drawImage(pic.bmp, rtl ? W - L.edge - w : L.edge, y + (sign - logo) / 2, w, logo); }
        if (name) { font(ctx, ns, 600); this.line(ctx, name, dirOf(name), 'start', y + sign / 2, '#fff', w ? w + (small ? 40 : 24) : 0); }
      }
      ctx.restore();
    }
  }
  // The same page a moment later, or a new page? Then the camera goes straight on, or starts from the whole picture.
  function alike(a, b) { let n = 0; for (let i = 0; i < a.length; i += 4) n += (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2])) > 36; return n < a.length / 4 * 0.12; }
  return { Show, wrap, fit, pages };
})();
