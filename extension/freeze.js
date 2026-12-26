// Freeze: a picture of the page lies on top of it, so nothing moves while you mark it. The page underneath may do what it likes.
globalThis.SharhFreeze ??= (() => {
  const NAME = 'sharh-private', GREY = '#8b8e97';
  /* What stood where when the picture was taken. A menu can be gone a moment later, and marks made on its picture must still know it. */
  function snap(root = document.body) {
    const all = new Map(), ids = new Map(), W = innerWidth, H = innerHeight, seen = [];
    (function go(parent, depth) {
      const nth = {};
      for (const el of parent.children) {
        if (el.dataset?.sharh) continue;
        const tag = el.localName, r = el.getBoundingClientRect(), me = { parent, tag, n: (nth[tag] = (nth[tag] || 0) + 1), id: el.id, depth, r: { x: r.x, y: r.y, w: r.width, h: r.height } };
        all.set(el, me); if (el.id) ids.set(el.id, (ids.get(el.id) || 0) + 1);
        if (r.width && r.height && r.right > 0 && r.bottom > 0 && r.x < W && r.y < H && el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) seen.push(el);
        go(el, depth + 1);
      }
    })(root, 0);
    const r = root.getBoundingClientRect(); all.set(root, { r: { x: r.x, y: r.y, w: r.width, h: r.height }, depth: -1 });
    seen.sort((a, b) => all.get(b).depth - all.get(a).depth);
    return { all, ids, seen, root };
  }
  // The same address selectorOf() in overlay.js gives, but as the page was in the picture.
  function selector({ all, ids, root }, el) {
    const parts = [];
    for (let i = all.get(el); el && el !== root; el = i.parent, i = all.get(el)) {
      if (!i) return null;
      if (i.id && !/\d{3,}|:|^_[rR]_|^radix/.test(i.id) && ids.get(i.id) === 1) { parts.unshift('#' + CSS.escape(i.id)); return parts.join('>'); }
      parts.unshift(`${CSS.escape(i.tag)}:nth-of-type(${i.n})`);
    }
    return ['body', ...parts].join('>');
  }
  const covers = () => ({ words: [...(CSS.highlights?.get(NAME) || []), ...(CSS.highlights?.get(NAME + '-wait') || [])], boxes: [...document.querySelectorAll(`[data-${NAME}]`)] });
  const bytes = url => { const s = atob(url.slice(url.indexOf(',') + 1)), out = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i); return out; };

  /* shot: what snap() and hidden() said right before the picture. cam and o: the zoom at that moment and where the page began. */
  async function make(url, { snap: page, hidden, cam: base, o }) {
    const bmp = await createImageBitmap(new Blob([bytes(url)])), el = document.createElement('canvas'), g = el.getContext('2d', { willReadFrequently: true });
    const v = visualViewport, d = (devicePixelRatio || 1) * v.scale, fits = Math.abs(bmp.width / d - v.width) < v.width * 0.03, k = fits ? d : bmp.width / v.width;   // picture dots per page dot
    const left = v.offsetLeft, top = v.offsetTop;     // only when zoomed in with two fingers
    el.width = bmp.width; el.height = bmp.height; g.drawImage(bmp, 0, 0); bmp.close();
    Object.assign(el.style, { position: 'absolute', left: left + 'px', top: top + 'px', width: el.width / k + 'px', height: el.height / k + 'px', transformOrigin: `${-left}px ${-top}px`, pointerEvents: 'auto', touchAction: 'none' });
    const W = el.width / k, H = el.height / k, dot = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); dot.imageSmoothingQuality = 'high';
    let t = { k: 1, x: 0, y: 0 };
    const at = cam => { const z = cam.s / base.s; return { k: z, x: o.x + cam.x - z * (o.x + base.x), y: o.y + cam.y - z * (o.y + base.y) }; };
    const map = r => ({ x: t.x + t.k * r.x, y: t.y + t.k * r.y, w: r.w * t.k, h: r.h * t.k });
    const paint = r => { g.fillStyle = GREY; g.fillRect((r.x - left) * k - 1, (r.y - top) * k - 1, r.width * k + 2, r.height * k + 2); };
    const still = e => { const was = page.all.get(e).r, r = e.isConnected ? e.getBoundingClientRect() : null; return r && Math.abs(r.x - was.x) < 2 && Math.abs(r.y - was.y) < 2 && Math.abs(r.width - was.w) < 3 && Math.abs(r.height - was.h) < 3 && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }); };
    const known = new Set([...hidden.words, ...hidden.boxes]);
    let found = null;
    return {
      el, o, cam: { s: base.s, x: base.x, y: base.y }, map,
      turn(cam) { t = at(cam); el.style.transform = t.k === 1 && !t.x && !t.y ? '' : `translate(${t.x}px,${t.y}px) scale(${t.k})`; },
      back: (x, y) => [(x - t.x) / t.k, (y - t.y) / t.k],
      // Keep the picture covering the window while zoomed.
      hold(cam) { const p = at(cam), fix = (v, size, all) => Math.min(0, Math.max(all - size * p.k, v)); cam.x += fix(p.x, W, W) - p.x; cam.y += fix(p.y, H, H) - p.y; return cam; },
      box: e => { const i = page.all.get(e); return i ? map(i.r) : null; },
      selector: e => (page.all.has(e) ? selector(page, e) : null),
      find(sel) { if (!found) { found = new Map(); for (const e of page.all.keys()) found.set(selector(page, e), e); } return found.get(sel) || null; },
      // In the picture at this spot (picture position), but not on the page any more. The smallest part first.
      gone: (x, y) => page.seen.filter(e => { const { r } = page.all.get(e); return x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h && !still(e); }),
      dark(r) { r = { x: (r.x - t.x) / t.k, y: (r.y - t.y) / t.k, w: r.w / t.k, h: r.h / t.k }; dot.clearRect(0, 0, 1, 1); dot.drawImage(el, (r.x - left) * k, (r.y - top) * k, Math.max(1, r.w * k), Math.max(1, r.h * k), 0, 0, 1, 1); const [a, b, c] = dot.getImageData(0, 0, 1, 1).data; return 0.299 * a + 0.587 * b + 0.114 * c < 110; },
      // Something private found after the picture was taken (the AI needs a moment) is covered in the picture too.
      cover() {
        const now = covers();
        for (const w of now.words) if (!known.has(w)) { known.add(w); if (!w.startContainer.isConnected) continue; const r = document.createRange(); r.setStart(w.startContainer, w.startOffset); r.setEnd(w.endContainer, w.endOffset); [...r.getClientRects()].forEach(paint); }
        for (const b of now.boxes) if (!known.has(b)) { known.add(b); paint(b.getBoundingClientRect()); }
      },
    };
  }
  return { snap, selector, covers, make };
})();
