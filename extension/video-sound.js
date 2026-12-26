// Sound of a video: your voice, recorded here or from a file, and music under it. The preview and the file are mixed by the same function.
globalThis.VideoSound ??= (() => {
  const RATE = 48000, PIECE = 10, held = new Map(), P = VideoPlan;
  const decode = async blob => new OfflineAudioContext(2, 1, RATE).decodeAudioData(await blob.arrayBuffer());
  // Decoded sound is large, so only what is needed now is kept.
  function get(key) { if (!held.has(key)) { const p = Store.kept(key).then(b => (b ? decode(b) : null)).catch(() => null); held.set(key, p); } return held.get(key); }
  const only = keys => { for (const k of held.keys()) if (!keys.includes(k)) held.delete(k); };
  const inside = (plan, from, to) => plan.voices.filter(v => v.at < to && v.at + v.dur > from);
  // Puts everything that sounds between `from` and `to` on a context, starting at its time `when`.
  async function mix(ctx, plan, from, to, when = () => 0) {
    const voices = inside(plan, from, to), keys = [...voices.map(v => v.key), ...(plan.music ? [plan.music.key] : [])], bufs = new Map(); for (const k of new Set(keys)) bufs.set(k, await get(k));
    const start = when(), all = [], put = (buf, line, loop) => {
      const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; s.loop = !!loop; s.connect(g).connect(ctx.destination); all.push(s);
      g.gain.setValueAtTime(P.level(line, from), start); for (const [t, v] of line) if (t > from && t < to) g.gain.linearRampToValueAtTime(v, start + t - from); g.gain.linearRampToValueAtTime(P.level(line, to), start + to - from); return s;
    };
    for (const v of voices) { const buf = bufs.get(v.key), end = v.at + v.dur; if (!buf) continue; const skip = Math.max(0, from - v.at); put(buf, [[v.at, 0], [v.at + 0.012, v.gain], [end - 0.03, v.gain], [end, 0]]).start(start + Math.max(0, v.at - from), v.from + skip, v.dur - skip); }
    const m = plan.music, song = m && bufs.get(m.key); if (song) put(song, m.line, true).start(start, from % song.duration);
    return () => all.forEach(s => { try { s.stop(); } catch { } });
  }
  // Ten seconds of the finished sound, both sides one after the other. A long video never has all its sound in memory.
  async function piece(plan, n) {
    const from = n * PIECE, to = Math.min(plan.total + 0.1, from + PIECE), len = n * PIECE >= plan.total + 0.1 ? RATE : Math.ceil((to - from) * RATE), ctx = new OfflineAudioContext(2, len, RATE);
    only([...inside(plan, from, from + PIECE * 2).map(v => v.key), ...(plan.music ? [plan.music.key] : [])]);
    if (to > from) await mix(ctx, plan, from, to); const b = await ctx.startRendering(), out = new Float32Array(len * 2); out.set(b.getChannelData(0)); out.set(b.getChannelData(1), len); return out;
  }
  // Brings quiet and loud microphones to about the same level, and finds where speaking begins and ends.
  function study(buf) {
    const d = buf.getChannelData(0), n = RATE / 50, loud = []; let peak = 0;
    for (let i = 0; i < d.length; i += n) { let sum = 0; const e = Math.min(d.length, i + n); for (let j = i; j < e; j++) { const v = Math.abs(d[j]); sum += v * v; if (v > peak) peak = v; } loud.push(Math.sqrt(sum / (e - i))); }
    const top = [...loud].sort((a, b) => b - a), ref = top[Math.floor(top.length * 0.05)] || 0, talk = loud.filter(v => v > ref * 0.25), mean = Math.sqrt(talk.reduce((s, v) => s + v * v, 0) / (talk.length || 1));
    const gain = peak > 0.002 ? Math.min(P.clamp(0.13 / mean, 0.4, 8), 0.95 / peak) : 1, is = v => v > Math.max(ref * 0.08, 0.0015), a = loud.findIndex(is), b = loud.findLastIndex(is);
    return { gain, silent: peak < 0.004, from: Math.max(0, a / 50 - 0.15), to: b < 0 ? buf.duration : Math.min(buf.duration, b / 50 + 0.35) };
  }
  // The microphone. Chrome asks for it here, so this is called only from a button.
  async function listen(onLevel) {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true } }), type = ['audio/webm;codecs=opus', 'audio/mp4'].find(t => MediaRecorder.isTypeSupported(t));
    const rec = new MediaRecorder(stream, { mimeType: type, audioBitsPerSecond: 128000 }), parts = [], ctx = new AudioContext(), an = ctx.createAnalyser(), d = new Float32Array(1024); ctx.createMediaStreamSource(stream).connect(an); an.fftSize = 1024;
    const t = setInterval(() => { an.getFloatTimeDomainData(d); onLevel(Math.min(1, Math.max(...d.map(Math.abs)) * 1.6)); }, 60); let from = 0;
    rec.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
    return {
      start: () => new Promise(ok => { rec.onstart = () => { from = performance.now(); ok(); }; rec.start(1000); }), now: () => (performance.now() - from) / 1000,
      stop: () => new Promise(ok => { clearInterval(t); const end = () => { stream.getTracks().forEach(k => k.stop()); ctx.close(); ok(parts.length ? new Blob(parts, { type: type.split(';')[0] }) : null); }; if (rec.state === 'inactive') end(); else { rec.onstop = end; rec.stop(); } }),
    };
  }
  return { RATE, PIECE, get, decode, mix, piece, study, listen, only };
})();
