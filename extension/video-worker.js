// Makes the file, away from the page, so the page stays quick. It gets the plan, reads the pictures from the Library itself, and asks the page only for the sound.
importScripts('store.js', 'guide-core.js', 'pen.js', 'guide-draw.js', 'video-plan.js', 'video-draw.js', 'video-files.js');
const RATE = 48000, load = async name => (name === 'logo' ? Store.kept('logo') : (await Store.shot(name))?.blob);
let stopped = false, answer = null;
const ask = n => new Promise(ok => { answer = ok; postMessage({ type: 'sound', n }); });
onmessage = async e => {
  const m = e.data;
  if (m.type === 'sound') { answer(m.data); return; } if (m.type === 'stop') { stopped = true; answer?.(null); return; }
  stopped = false; const file = m.file && await m.file.createWritable().catch(() => null);
  if (m.file && !file) { postMessage({ type: 'error', name: 'NotAllowedError' }); return; }
  try {
    let blob, safe = false; const work = () => (m.kind === 'gif' ? gif(m) : video(m, file, safe));
    if (m.test) { postMessage({ type: 'done', speed: await speed(m) }); return; }
    // If one encoder fails in the middle, everything is made again with the other.
    try { blob = await work(); } catch (x) { if (stopped || m.kind !== 'mp4' || x.name === 'QuotaExceededError') throw x; console.warn(x); safe = true; await file?.truncate(0); blob = await work(); }
    if (file && blob) { await file.write(blob); await file.close(); }
    postMessage({ type: 'done', blob: file ? null : blob });
  } catch (x) { await file?.abort().catch(() => {}); postMessage({ type: 'error', name: stopped ? 'AbortError' : x.name, message: x.message }); }
};
const rate = { mp4: { 1080: 7e6, 720: 3.5e6 }, webm: { 1080: 5e6, 720: 2.5e6 } };
async function choose(kind, w, h, safe) {
  const bitrate = rate[kind][Math.min(w, h)], names = kind === 'mp4' ? ['avc1.640028', 'avc1.4d0028', 'avc1.42e028', 'avc1.42001f'] : ['vp09.00.40.08', 'vp8'];
  // Chrome's own encoder comes first. A graphics card's is hardly faster for this, can need 20 seconds to start, and writes full-range colours that some players show wrong.
  for (const hardwareAcceleration of safe ? ['no-preference'] : ['prefer-software', 'no-preference']) for (const codec of names) {
    const c = { codec, width: w, height: h, bitrate, framerate: VideoPlan.FPS, latencyMode: 'quality', bitrateMode: 'variable', hardwareAcceleration, ...(kind === 'mp4' && { avc: { format: 'avc' } }) };
    if ((await VideoEncoder.isConfigSupported(c).catch(() => null))?.supported) return c;
  }
  throw Object.assign(new Error('No encoder'), { name: 'NotSupportedError' });
}
const AUDIO = { mp4: { codec: 'mp4a.40.2', bitrate: 160000, aac: { format: 'aac' } }, webm: { codec: 'opus', bitrate: 128000 } };
// Every sound encoder puts a little silence first. How much depends on the computer, so it is measured with one click of sound.
async function silence(config) {
  let conf, n = 0; const parts = [], bits = [], fail = e => { throw e; }, enc = new AudioEncoder({ output: (c, i) => { conf ??= i.decoderConfig; parts.push(c); }, error: fail }), at = 6000;
  enc.configure(config); const d = new Float32Array(2 * 24000); for (let i = 0; i < 24; i++) d[at + i] = d[24000 + at + i] = 0.8 * Math.sin(i / 24 * Math.PI);
  enc.encode(new AudioData({ format: 'f32-planar', sampleRate: RATE, numberOfFrames: 24000, numberOfChannels: 2, timestamp: 0, data: d })); await enc.flush(); enc.close();
  if (config.codec === 'opus') return new DataView(new Uint8Array(conf.description).buffer).getUint16(10, true);
  const dec = new AudioDecoder({ output: a => { const p = new Float32Array(a.numberOfFrames); a.copyTo(p, { planeIndex: 0, format: 'f32-planar' }); bits.push([n, p]); n += p.length; a.close(); }, error: fail });
  dec.configure(conf); parts.forEach(p => dec.decode(p)); await dec.flush(); dec.close();
  let top = 0, where = at + 12; for (const [o, p] of bits) p.forEach((v, i) => { if (Math.abs(v) > top) { top = Math.abs(v); where = o + i; } }); return Math.max(0, where - at - 12);
}

async function video(m, file, safe) {
  const { plan, kind } = m, show = new VideoDraw.Show(plan, load), canvas = new OffscreenCanvas(plan.w, plan.h), ctx = canvas.getContext('2d', { alpha: false }), keys = new Set(); let since = 0;
  for (let n = 0, i = -1; n < plan.frames; n++) { const j = show.index(n / plan.fps); if (j !== i || n - since >= plan.fps * 4) { keys.add(n); since = n; i = j; } }   // a key frame at every step, so jumping to it is exact
  const heard = m.sound ? { ...AUDIO[kind], sampleRate: RATE, numberOfChannels: 2 } : null, skip = heard ? await silence(heard) : 0;
  const out = new VideoFiles[kind === 'mp4' ? 'Mp4' : 'Webm'](new VideoFiles.Sink(file), { w: plan.w, h: plan.h, fps: plan.fps, frames: plan.frames, groups: keys.size, lang: plan.lang, audio: heard && { rate: RATE, channels: 2, skip } });
  let broken; const failed = new Promise((_, no) => { broken = no; }); failed.catch(() => {});
  const bytes = c => { const b = new Uint8Array(c.byteLength); c.copyTo(b); return b; };
  const enc = new VideoEncoder({ output: (c, i) => { if (i?.decoderConfig) out.videoConfig ??= i.decoderConfig; out.video({ data: bytes(c), t: c.timestamp, key: c.type === 'key' }); }, error: broken });
  enc.configure(await choose(kind, plan.w, plan.h, safe));
  const mic = heard && new AudioEncoder({ output: (c, i) => { if (i?.decoderConfig) out.audioConfig ??= i.decoderConfig; out.sound({ data: bytes(c), t: c.timestamp }); }, error: broken }); mic?.configure(heard);
  const total = Math.ceil(plan.frames / plan.fps * RATE); let fed = 0, piece = 0, frame = null, was = null;
  const feed = async until => { while (heard && fed < Math.min(total, until)) { const d = await ask(piece++); if (stopped) return; const n = Math.min(d.length / 2, total - fed); for (let i = 0; i < n; i += 9600) { const l = Math.min(9600, n - i), b = new Float32Array(l * 2); b.set(d.subarray(i, i + l)); b.set(d.subarray(d.length / 2 + i, d.length / 2 + i + l), l); mic.encode(new AudioData({ format: 'f32-planar', sampleRate: RATE, numberOfFrames: l, numberOfChannels: 2, timestamp: Math.round((fed + i) / RATE * 1e6), data: b })); } fed += n; } };
  try {
    for (let n = 0; n < plan.frames; n++) {
      const t = n / plan.fps, timestamp = Math.round(n * 1e6 / plan.fps), duration = Math.round(1e6 / plan.fps); if (stopped) throw new Error('stopped');
      if (keys.has(n)) await show.ready(t);
      const now = show.state(t); if (now !== was) { show.frame(ctx, t); frame?.close(); frame = new VideoFrame(canvas, { timestamp, duration }); was = now; }
      const f = new VideoFrame(frame, { timestamp, duration }); enc.encode(f, { keyFrame: keys.has(n) }); f.close();
      while (enc.encodeQueueSize > 5) await Promise.race([failed, new Promise(r => enc.addEventListener('dequeue', r, { once: true }))]);
      if (n % 15 === 0) { await Promise.race([failed, feed((t + 1.5) * RATE)]); await out.group(); postMessage({ type: 'progress', n, of: plan.frames }); }
    }
    await Promise.race([failed, (async () => { await feed(total); await enc.flush(); await mic?.flush(); })()]); if (stopped) throw new Error('stopped');
    return await out.end();
  } finally { frame?.close(); for (const e of [enc, mic]) if (e && e.state !== 'closed') e.close(); }
}

async function gif(m) {
  const { plan } = m, [w, h] = { wide: [800, 450], tall: [450, 800], square: [600, 600] }[plan.shape], fps = 10, from = m.from, len = Math.min(m.len, plan.total - from), frames = Math.max(1, Math.round(len * fps));
  const show = new VideoDraw.Show({ ...plan, w, h, k: w / plan.W }, load), c = new OffscreenCanvas(w, h), ctx = c.getContext('2d', { alpha: false, willReadFrequently: true }), out = new VideoFiles.Gif(w, h, 100 / fps); let scene = -1;
  const at = async n => { const t = from + n / fps, i = show.index(t); if (i !== scene) { await show.ready(t); scene = i; } return t; }, px = () => ctx.getImageData(0, 0, w, h).data, all = frames * 1.3;
  // First every different moment is looked at for its colours, also the shades in the middle of a fade.
  let was = null; for (let n = 0; n < frames; n++) { const t = await at(n), now = show.state(t); if (now !== was) { was = now; show.frame(ctx, t); out.look(px()); if (n % 5 === 0) await new Promise(r => setTimeout(r)); } if (stopped) throw new Error('stopped'); postMessage({ type: 'progress', n: n * 0.3, of: all }); }
  was = null; for (let n = 0; n < frames; n++) { const t = await at(n), now = show.state(t); if (now === was) out.time++; else { show.frame(ctx, t); out.frame(px()); was = now; } if (stopped) throw new Error('stopped'); if (n % 5 === 0) { postMessage({ type: 'progress', n: frames * 0.3 + n, of: all }); await new Promise(r => setTimeout(r)); } }
  return out.end();
}
// Half a second of real work on this computer: how long a moving and a still frame take.
async function speed({ plan, kind }) {
  const show = new VideoDraw.Show(plan, load), canvas = new OffscreenCanvas(plan.w, plan.h), ctx = canvas.getContext('2d', { alpha: false }), enc = new VideoEncoder({ output() {}, error() {} }); enc.configure(await choose(kind, plan.w, plan.h));
  const i = plan.scenes.findIndex((s, i) => i && s.kind === 'step'), at = plan.scenes[Math.max(0, i)].at; await show.ready(at); let n = 0, last = null;
  const run = async (count, move) => { const a = performance.now(); for (let k = 0; k < count; k++, n++) { if (move || !k) { show.frame(ctx, at + (move ? k / 30 : 3)); last?.close(); last = new VideoFrame(canvas, { timestamp: 0 }); } const f = new VideoFrame(last, { timestamp: n * 33333 }); enc.encode(f, { keyFrame: !n }); f.close(); } await enc.flush(); return (performance.now() - a) / count; };
  await run(6, true); const moving = await run(36, true), still = await run(36, false); enc.close(); last.close(); return { moving, still };
}
