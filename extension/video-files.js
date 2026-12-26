// Writes the finished file: MP4 (H.264 and AAC), WebM (VP9 and Opus) and GIF. Encoding is done by Chrome; this only packs the pieces, so there is no library.
// MP4 and WebM keep room at the start of the file for the index, which is written last. So the file plays while it still loads, and nothing has to be held in memory.
globalThis.VideoFiles ??= (() => {
  const str = s => new TextEncoder().encode(s);
  function join(...parts) {
    const all = parts.flat(Infinity).reduce((out, p) => { if (typeof p === 'number') { const l = out.at(-1); if (Array.isArray(l)) l.push(p); else out.push([p]); } else out.push(typeof p === 'string' ? str(p) : p); return out; }, []);
    const b = new Uint8Array(all.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of all) { b.set(p, at); at += p.length; } return b;
  }
  const u16 = v => [v >> 8 & 255, v & 255], u32 = v => [v >>> 24, v >>> 16 & 255, v >>> 8 & 255, v & 255], u64 = v => [...u32(Math.floor(v / 2 ** 32)), ...u32(v % 2 ** 32)];
  const list = (n, fn) => { const b = new Uint8Array(n * 4), d = new DataView(b.buffer); for (let i = 0; i < n; i++) d.setUint32(i * 4, fn(i)); return b; };

  /* ---- where the bytes go: a file you chose, or memory that Chrome may move to disk ---- */
  class Sink {
    constructor(file) { this.file = file; this.size = 0; this.parts = []; this.wait = []; this.held = 0; }
    write(b) { this.wait.push(b); this.held += b.length; }
    async drain(all) {
      if (!this.held || (!all && this.held < 4e6)) return;
      const b = new Blob(this.wait), at = this.size; this.wait = []; this.size += this.held; this.held = 0;
      if (this.file) await this.file.write({ type: 'write', position: at, data: b }); else this.parts.push(b);
    }
    async end(head, type) {
      await this.drain(true);
      if (!this.file) return new Blob([head, new Blob(this.parts).slice(head.length)], { type });
      await this.file.write({ type: 'write', position: 0, data: head }); await this.file.close(); return null;
    }
  }

  // What both have in common: pieces arrive from two encoders at their own pace and are written in groups, picture and sound of the same moments together.
  class Muxer {
    constructor(sink, info, room) { Object.assign(this, info); this.sink = sink; this.room = room; this.v = []; this.a = []; sink.write(new Uint8Array(room)); this.at = room; }
    // { data, t, key }, t in microseconds
    video(p) { this.v.push(p); } sound(p) { this.a.push(p); }
    async group(end = false) {                         // everything before the newest key frame is complete once the sound has got that far too
      for (;;) {
        let n = this.v.findIndex((p, i) => i && p.key); if (n < 0) { if (!end || !this.v.length) break; n = this.v.length; }
        const last = n === this.v.length, t = last ? Infinity : this.v[n].t; if (!end && this.audio && !(this.a.at(-1)?.t >= t)) break;
        let m = this.audio ? this.a.findIndex(p => p.t >= t) : 0; if (m < 0) m = this.a.length;
        this.pack(this.v.splice(0, n), this.a.splice(0, m));
      }
      await this.sink.drain();
    }
    put(b) { this.sink.write(b); this.at += b.length; }
  }

  /* ---- MP4 ---- */
  const box = (type, ...parts) => { const b = join(...parts); return join(u32(b.length + 8), type, b); }, full = (type, v, flags, ...parts) => box(type, [v, ...u32(flags).slice(1)], ...parts);
  const MATRIX = [0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000].flatMap(u32), CLOCK = 90000;
  class Mp4 extends Muxer {
    // info: { w, h, fps, frames, groups, lang, audio: null|{ rate, channels, skip } }. skip: samples the encoder puts before the sound.
    constructor(sink, info) { super(sink, info, 4096 + info.frames * 12 + (info.audio ? Math.ceil(info.frames / info.fps * info.audio.rate / 1024 + 8) * 4 : 0) + (info.groups + 4) * 48); this.V = { size: [], key: [], t: [], runs: [], at: [] }; this.A = { size: [], runs: [], at: [] }; }
    run(q, p) { if (!p.length) return; q.at.push(this.at); q.runs.push(p.length); for (const x of p) { q.size.push(x.data.length); this.put(x.data); } }
    pack(v, a) { for (const x of v) { this.V.t.push(x.t); if (x.key) this.V.key.push(this.V.t.length); } this.run(this.V, v); this.run(this.A, a); }
    table(q, desc, delta, extra) {
      const runs = []; q.runs.forEach((n, i) => { if (runs.at(-1)?.[1] !== n) runs.push([i + 1, n]); }); const big = q.at.at(-1) > 0xffffffff;
      return box('stbl', full('stsd', 0, 0, u32(1), desc), full('stts', 0, 0, u32(1), u32(q.size.length), u32(delta)), ...extra, full('stsc', 0, 0, u32(runs.length), runs.map(([i, n]) => [...u32(i), ...u32(n), ...u32(1)])),
        full('stsz', 0, 0, u32(0), u32(q.size.length), list(q.size.length, i => q.size[i])), big ? full('co64', 0, 0, u32(q.at.length), q.at.map(u64)) : full('stco', 0, 0, u32(q.at.length), q.at.map(u32)));
    }
    track(id, kind, name, scale, len, w, h, head, table, from, total) {
      const lang = this.lang === 'ar' ? 'ara' : 'eng', code = [...lang].reduce((n, c) => n << 5 | c.charCodeAt(0) - 96, 0);
      return box('trak', full('tkhd', 0, 3, u32(0), u32(0), u32(id), u32(0), u32(total), u32(0), u32(0), u16(0), u16(id - 1), u16(w ? 0 : 0x100), u16(0), MATRIX, u32(w * 65536), u32(h * 65536)),
        box('edts', full('elst', 0, 0, u32(1), u32(total), u32(from), u16(1), u16(0))),
        box('mdia', full('mdhd', 0, 0, u32(0), u32(0), u32(scale), u32(len), u16(code), u16(0)), full('hdlr', 0, 0, u32(0), kind, u32(0), u32(0), u32(0), name, [0]),
          box('minf', head, box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1))), table)));
    }
    async end() {
      await this.group(true);
      const { V, A, w, h, audio } = this, n = V.size.length, step = CLOCK / this.fps, total = n * step, order = V.t.map(t => Math.round(t * this.fps / 1e6));
      // Pieces come in the order they are decoded. If the encoder shows them in another order, each one says by how much.
      const late = Math.max(0, ...order.map((o, i) => i - o)), odd = order.some((o, i) => o !== i), c = this.videoConfig.colorSpace || {}, P = { bt709: 1, bt470bg: 5, smpte170m: 6 }, X = { bt709: 1, smpte170m: 6, 'iec61966-2-1': 13 }, M = { rgb: 0, bt709: 1, bt470bg: 5, smpte170m: 6 };
      const avc = box('avc1', new Uint8Array(6), u16(1), new Uint8Array(16), u16(w), u16(h), u32(0x480000), u32(0x480000), u32(0), u16(1), new Uint8Array(32), u16(24), u16(0xffff), box('avcC', new Uint8Array(this.videoConfig.description)),
        box('colr', 'nclx', u16(P[c.primaries] || 1), u16(X[c.transfer] || 1), u16(M[c.matrix] ?? 1), [c.fullRange ? 128 : 0]), box('pasp', u32(1), u32(1)));
      const tracks = [this.track(1, 'vide', 'Video', CLOCK, total, w, h, full('vmhd', 0, 1, new Uint8Array(8)), this.table(V, avc, step, [full('stss', 0, 0, u32(V.key.length), V.key.map(u32)), ...(odd ? [full('ctts', 0, 0, u32(n), order.map((o, i) => [...u32(1), ...u32((o - i + late) * step)]))] : [])]), late * step, total)];
      if (audio && A.size.length) {
        const spec = new Uint8Array(this.audioConfig.description), tag = (t, ...p) => { const b = join(...p); return [t, 0x80, 0x80, 0x80, b.length, ...b]; };
        const esds = full('esds', 0, 0, tag(3, u16(2), [0], tag(4, [0x40, 0x15, 0, 0, 0], u32(192000), u32(128000), tag(5, spec)), tag(6, [2])));
        const mp4a = box('mp4a', new Uint8Array(6), u16(1), new Uint8Array(8), u16(audio.channels), u16(16), u32(0), u32(audio.rate * 65536), esds);
        tracks.push(this.track(2, 'soun', 'Sound', audio.rate, A.size.length * 1024, 0, 0, full('smhd', 0, 0, u32(0)), this.table(A, mp4a, 1024, []), audio.skip || 0, total));
      }
      const top = [box('ftyp', 'isom', u32(512), 'isomiso2avc1mp41'), box('moov', full('mvhd', 0, 0, u32(0), u32(0), u32(CLOCK), u32(total), u32(0x10000), u16(0x100), u16(0), u32(0), u32(0), MATRIX, new Uint8Array(24), u32(3)), ...tracks)];
      const used = top[0].length + top[1].length, left = this.room - used - 16, data = this.at - this.room; if (left < 8) throw new Error('No room for the index');
      return this.sink.end(join(...top, u32(left), 'free', new Uint8Array(left - 8), u32(1), 'mdat', u64(data + 16)), 'video/mp4');
    }
  }

  /* ---- WebM ---- */
  const size = n => { let l = 1; while (n >= 2 ** (7 * l) - 1) l++; const b = []; for (let i = 0; i < l; i++) { b.unshift(n % 256); n = Math.floor(n / 256); } b[0] |= 1 << (8 - l); return b; };
  const id = v => { const b = u32(v); while (!b[0]) b.shift(); return b; }, num = v => { const b = u64(v); while (b.length > 1 && !b[0]) b.shift(); return b; }, float = v => { const d = new DataView(new ArrayBuffer(8)); d.setFloat64(0, v); return new Uint8Array(d.buffer); };
  const el = (tag, ...parts) => { const b = join(...parts); return join(id(tag), size(b.length), b); }, wide = n => [1, ...u64(n).slice(1)];
  class Webm extends Muxer {
    constructor(sink, info) { super(sink, info, 1024 + (info.groups + 4) * 32); this.cues = []; }
    pack(v, a) {
      const from = Math.round(v[0].t / 1000), blocks = [...v.map(p => ({ ...p, n: 1 })), ...a.map(p => ({ ...p, n: 2, key: true }))].sort((x, y) => x.t - y.t || y.n - x.n);
      this.cues.push([from, this.at]);
      this.put(el(0x1f43b675, el(0xe7, num(from)), ...blocks.map(p => el(0xa3, [0x80 | p.n], u16(Math.round(p.t / 1000) - from & 0xffff), [p.key ? 0x80 : 0], p.data))));
    }
    async end() {
      await this.group(true);
      const { w, h, audio } = this, lang = this.lang === 'ar' ? 'ara' : 'eng', c = this.videoConfig.colorSpace || {};
      const top = el(0x1a45dfa3, el(0x4286, [1]), el(0x42f7, [1]), el(0x42f2, [4]), el(0x42f3, [8]), el(0x4282, 'webm'), el(0x4287, [4]), el(0x4285, [2])), body = top.length + 12;   // everything below is counted from here
      const info = el(0x1549a966, el(0x2ad7b1, num(1e6)), el(0x4489, float(this.frames / this.fps * 1000)), el(0x4d80, 'Sharh'), el(0x5741, 'Sharh'));
      const colour = el(0x55b0, el(0x55b1, [c.matrix === 'smpte170m' ? 6 : 1]), el(0x55b9, [c.fullRange ? 2 : 1]), el(0x55ba, [1]), el(0x55bb, [1]));
      const tracks = el(0x1654ae6b, el(0xae, el(0xd7, [1]), el(0x73c5, [1]), el(0x83, [1]), el(0x9c, [0]), el(0x22b59c, lang), el(0x86, 'V_VP9'), el(0x23e383, num(Math.round(1e9 / this.fps))), el(0xe0, el(0xb0, num(w)), el(0xba, num(h)), colour)),
        audio ? el(0xae, el(0xd7, [2]), el(0x73c5, [2]), el(0x83, [2]), el(0x9c, [0]), el(0x22b59c, lang), el(0x86, 'A_OPUS'), el(0x56aa, num(Math.round(audio.skip / audio.rate * 1e9))), el(0x56bb, num(8e7)), el(0x63a2, new Uint8Array(this.audioConfig.description)), el(0xe1, el(0xb5, float(audio.rate)), el(0x9f, [audio.channels]))) : []);
      const cues = el(0x1c53bb6b, ...this.cues.map(([t, at]) => el(0xbb, el(0xb3, num(t)), el(0xb7, el(0xf7, [1]), el(0xf1, num(at - body))))));
      const seek = at => el(0x114d9b74, ...[[0x1549a966, 0], [0x1654ae6b, info.length], [0x1c53bb6b, info.length + tracks.length]].map(([t, o]) => el(0x4dbb, el(0x53ab, id(t)), el(0x53ac, u32(at + o))))), seeks = seek(seek(0).length);
      const used = body + seeks.length + info.length + tracks.length + cues.length, left = this.room - used - 9; if (left < 0) throw new Error('No room for the index');
      return this.sink.end(join(top, id(0x18538067), wide(this.at - body), seeks, info, tracks, cues, id(0xec), wide(left), new Uint8Array(left)), 'video/webm');
    }
  }

  /* ---- GIF: 255 colours chosen from the video itself, and only what changed from one picture to the next ---- */
  class Gif {
    constructor(w, h, delay) { Object.assign(this, { w, h, delay }); this.seen = new Map(); this.parts = []; }
    look(px) { for (let i = 0; i < px.length; i += 12) { const k = (px[i] >> 3) << 11 | (px[i + 1] >> 2) << 5 | px[i + 2] >> 3; let c = this.seen.get(k); if (!c) this.seen.set(k, c = [0, 0, 0, 0]); c[0] += px[i]; c[1] += px[i + 1]; c[2] += px[i + 2]; c[3]++; } }
    // Cuts the box of colours with the largest spread in two, until there are 255. Counts are softened, so a small coloured button is not lost beside a white page.
    palette() {
      const cols = [...this.seen.values()].map(([r, g, b, n]) => ({ c: [r / n, g / n, b / n], n: Math.sqrt(n) })), wide = [0.55, 1, 0.45];
      const box = l => { let n = 0; const m = [0, 0, 0], v = [0, 0, 0]; for (const q of l) { n += q.n; for (let i = 0; i < 3; i++) m[i] += q.c[i] * q.n; } for (let i = 0; i < 3; i++) m[i] /= n; for (const q of l) for (let i = 0; i < 3; i++) v[i] += (q.c[i] - m[i]) ** 2 * q.n * wide[i]; const a = v.indexOf(Math.max(...v)); return { l, m, a, v: l.length > 1 ? v[a] : 0 }; };
      const all = [box(cols)];
      while (all.length < 255) { let k = 0; all.forEach((b, i) => { if (b.v > all[k].v) k = i; }); const b = all[k]; if (!b.v) break; const x = b.l.filter(q => q.c[b.a] <= b.m[b.a]), y = b.l.filter(q => q.c[b.a] > b.m[b.a]); if (!x.length || !y.length) { b.v = 0; continue; } all.splice(k, 1, box(x), box(y)); }
      // A flat colour that fills a lot of the picture is kept exactly as it is.
      this.pal = all.map(b => { const top = b.l.reduce((p, q) => (q.n > p.n ? q : p)), sum = b.l.reduce((n, q) => n + q.n, 0); return (top.n > sum / 3 ? top.c : b.m).map(Math.round); });
      this.map = new Int16Array(65536).fill(-1); this.seen = null;
    }
    near(r, g, b) { const k = (r >> 3) << 11 | (g >> 2) << 5 | b >> 3; let i = this.map[k]; if (i >= 0) return i; let best = Infinity; this.pal.forEach((p, j) => { const d = (p[0] - r) ** 2 * 0.55 + (p[1] - g) ** 2 + (p[2] - b) ** 2 * 0.45; if (d < best) { best = d; i = j; } }); return this.map[k] = i; }
    frame(px, hold = 1) {
      if (!this.pal) this.palette();
      const { w, h, last } = this, now = new Uint8Array(w * h); let x0 = w, y0 = h, x1 = -1, y1 = -1;
      for (let i = 0, j = 0; i < now.length; i++, j += 4) { const c = now[i] = this.near(px[j], px[j + 1], px[j + 2]); if (!last || last[i] !== c) { const x = i % w, y = i / w | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
      this.last = now; if (x1 < 0) { this.time += hold; return; }
      const fw = x1 - x0 + 1, fh = y1 - y0 + 1, out = new Uint8Array(fw * fh); for (let y = 0, i = 0; y < fh; y++) for (let x = 0; x < fw; x++, i++) { const k = (y + y0) * w + x + x0; out[i] = last && last[k] === now[k] ? 255 : now[k]; }
      this.close(); this.time = hold; this.open = [x0, y0, fw, fh, lzw(out)];
    }
    close() { if (!this.open) return; const [x, y, w, h, data] = this.open, lo = v => [v & 255, v >> 8]; this.parts.push(join([0x21, 0xf9, 4, 5], lo(Math.min(65535, this.time * this.delay)), [255, 0, 0x2c], lo(x), lo(y), lo(w), lo(h), [0, 8], data, [0])); this.open = null; }
    end() { this.close(); const lo = v => [v & 255, v >> 8], pal = new Uint8Array(768); this.pal.forEach((c, i) => pal.set(c, i * 3)); return new Blob([join('GIF89a', lo(this.w), lo(this.h), [0xf7, 0, 0], pal, [0x21, 0xff, 11], 'NETSCAPE2.0', [3, 1, 0, 0, 0]), ...this.parts, new Uint8Array([0x3b])], { type: 'image/gif' }); }
  }
  // The packing GIF uses, in blocks of up to 255 bytes.
  function lzw(px) {
    const out = [], next = new Int32Array(4096 * 256); let part = new Uint8Array(256), n = 1, bits = 0, have = 0, wide = 9, top = 258;
    const byte = b => { part[n++] = b; if (n === 256) { part[0] = 255; out.push(part); part = new Uint8Array(256); n = 1; } }, put = c => { bits |= c << have; have += wide; while (have > 7) { byte(bits & 255); bits >>>= 8; have -= 8; } };
    put(256); let now = px[0];
    for (let i = 1; i < px.length; i++) {
      const k = now << 8 | px[i], c = next[k]; if (c) { now = c; continue; }
      put(now); if (top < 4096) { if (top === 1 << wide) wide++; next[k] = top++; } else { put(256); next.fill(0); wide = 9; top = 258; } now = px[i];
    }
    put(now); if (top === 1 << wide && wide < 12) wide++; put(257); if (have) byte(bits & 255); if (n > 1) { part[0] = n - 1; out.push(part.slice(0, n)); } return join(out);
  }
  return { Sink, Mp4, Webm, Gif, join, lzw };
})();
