// The optional AI, away from every page: downloads the model once, checks it is the exact file expected, and reads text on this computer.
import * as ort from './ort.mjs';
import { Tokenizer } from './tokenizers.mjs';
import { tokens, spans, windows, WINDOW } from './tags.mjs';

const BASE = 'https://huggingface.co/amyrmahdy/decima-pii/resolve/75f73aa00bb09a6e74af679e8a1ad0cf27e7d585/', BOX = 'sharh-ai-1';
const WORDS = { name: 'tokenizer.json', size: 34363286, sha: '4379fe7f4a7af10b1ac15ffc8ae90f446f92082393699e9dd54b8c3b5ec0abad' };
const MODEL = {
  gpu: { name: 'onnx/model_nbits8.onnx', size: 147565520, sha: '0b09f47226c8a10c785013d6a7f897493b8bb2e9654ba1c8e938b4fccf559ea0' },
  cpu: { name: 'onnx/model_quantized.onnx', size: 143051135, sha: '75d1ddc8cbb2470225aaeef92977ffabb0e6c7aecab5546c986ab36439257e6d' },
};
ort.env.wasm.wasmPaths = { wasm: new URL('./ort-wasm-simd-threaded.jspi.wasm', import.meta.url).href };
ort.env.wasm.numThreads = 1; ort.env.logLevel = 'error';

let stop = null, ready = null;
const device = async () => ((await navigator.gpu?.requestAdapter().catch(() => null)) ? 'gpu' : 'cpu');

async function fetchAll(kind, tell) {
  if (!WebAssembly.Suspending) throw new Error('old');  // Chrome 137 or later
  const box = await caches.open(BOX), files = [WORDS, MODEL[kind]], all = files.reduce((s, f) => s + f.size, 0); let done = 0, told = 0;
  stop = new AbortController();
  for (const f of files) {
    if (await box.match(BASE + f.name)) { done += f.size; continue; }
    const res = await fetch(BASE + f.name, { signal: stop.signal, credentials: 'omit', referrerPolicy: 'no-referrer' }); if (!res.ok) throw new Error('net');
    const data = new Uint8Array(f.size); let at = 0;
    for (const r = res.body.getReader(); ;) {
      const { done: end, value } = await r.read(); if (end) break;
      if (at + value.length > f.size) throw new Error('bad');
      data.set(value, at); at += value.length;
      if (Date.now() - told > 400) { told = Date.now(); tell({ state: 'loading', part: (done + at) / all }); }
    }
    const sha = [...new Uint8Array(await crypto.subtle.digest('SHA-256', data))].map(b => b.toString(16).padStart(2, '0')).join('');
    if (at !== f.size || sha !== f.sha) throw new Error('bad');
    await box.put(BASE + f.name, new Response(data)); done += f.size;
  }
}
async function start(kind) {
  const box = await caches.open(BOX), get = async f => { const r = await box.match(BASE + f.name); if (!r) throw new Error('gone'); return r; };
  const words = await (await get(WORDS)).json(); delete words.truncation; delete words.padding;
  const tok = new Tokenizer(words, {}), model = new Uint8Array(await (await get(MODEL[kind])).arrayBuffer());
  const session = await ort.InferenceSession.create(model, { executionProviders: [kind === 'gpu' ? 'webgpu' : 'wasm'], graphOptimizationLevel: 'all' });
  return { tok, session, kind, a: tok.token_to_id('<bos>'), z: tok.token_to_id('<eos>') };
}
// kind is what was downloaded. If the graphics card is gone or refuses, the same file still runs on the processor.
const model = kind => (ready ??= (async () => {
  if (kind === 'gpu' && await device() === 'gpu') try { const m = await start('gpu'); await run(m, [[m.a, m.z]]); return m; } catch (e) { if (e.message === 'gone') throw e; }
  const box = await caches.open(BOX), have = (await box.match(BASE + MODEL.cpu.name)) ? 'cpu' : 'gpu', m = await start(have === 'cpu' ? 'cpu' : 'gpu-on-cpu'); return m;
})().catch(e => { ready = null; throw e; }));
MODEL['gpu-on-cpu'] = MODEL.gpu;

async function run(m, rows) {
  const wide = Math.max(...rows.map(r => r.length)), size = [rows.length, wide], ids = new BigInt64Array(rows.length * wide), mask = new BigInt64Array(rows.length * wide);
  rows.forEach((r, y) => r.forEach((id, x) => { ids[y * wide + x] = BigInt(id); mask[y * wide + x] = 1n; }));
  const out = await m.session.run({ input_ids: new ort.Tensor('int64', ids, size), attention_mask: new ort.Tensor('int64', mask, size) });
  const { data, dims } = out[m.session.outputNames[0]], n = dims[2];
  const tags = rows.map((r, y) => r.slice(1, -1).map((_, x) => { const at = (y * wide + x + 1) * n; let best = 0; for (let k = 1; k < n; k++) if (data[at + k] > data[at + best]) best = k; return best; }));
  for (const t of Object.values(out)) t.dispose?.();
  return tags;
}
async function read(kind, texts) {
  const m = await model(kind), lists = texts.map(t => { try { return tokens(m.tok, t); } catch { return []; } }), jobs = [];
  lists.forEach((list, i) => { if (list.length) for (const s of windows(list.length)) jobs.push({ i, s, ids: [m.a, ...list.slice(s, s + WINDOW).map(t => t[0]), m.z] }); });
  jobs.sort((x, y) => x.ids.length - y.ids.length);    // similar lengths together, so little is wasted on padding
  const best = lists.map(l => new Int16Array(l.length).fill(-1)), tags = lists.map(l => new Uint8Array(l.length));
  for (const many = m.kind === 'gpu' ? 16 : 1; jobs.length;) {
    const group = jobs.splice(0, many), answers = await run(m, group.map(j => j.ids));
    group.forEach((j, y) => answers[y].forEach((tag, x) => { const edge = Math.min(x, answers[y].length - 1 - x); if (edge > best[j.i][j.s + x]) { best[j.i][j.s + x] = edge; tags[j.i][j.s + x] = tag; } }));
  }
  return texts.map((t, i) => spans(t, lists[i], tags[i]));
}

let line = Promise.resolve();
onmessage = ({ data: m }) => {
  const reply = p => p.then(v => postMessage({ id: m.id, v }), e => postMessage({ id: m.id, error: e.name === 'AbortError' ? 'stopped' : e.name === 'QuotaExceededError' ? 'space' : ['old', 'bad', 'gone'].includes(e.message) ? e.message : m.op === 'get' ? 'net' : String(e.message || e) }));
  if (m.op === 'cancel') { stop?.abort(); return; }
  if (m.op === 'get') { reply((async () => { const kind = await device(); await fetchAll(kind, s => postMessage(s)); await model(kind); return { kind }; })()); return; }
  line = line.then(() => reply(read(m.kind, m.texts)));   // one at a time
};
