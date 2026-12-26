// A hidden page that keeps the optional AI ready while a page needs it, and closes when nothing has asked for a few minutes.
const worker = new Worker('ai/worker.mjs', { type: 'module' }), waits = new Map(); let n = 0, last = Date.now();
const ask = m => new Promise((ok, no) => { const id = ++n; waits.set(id, [ok, no]); worker.postMessage({ ...m, id }); });
worker.onmessage = ({ data: m }) => {
  if (!m.id) { last = Date.now(); chrome.runtime.sendMessage({ type: 'ai-state', ...m }).catch(() => {}); return; }
  const [ok, no] = waits.get(m.id); waits.delete(m.id); last = Date.now(); if (m.error) no(new Error(m.error)); else ok(m.v);
};
worker.onerror = () => { for (const [, no] of waits.values()) no(new Error('stopped')); waits.clear(); };
chrome.runtime.onMessage.addListener((m, sender, reply) => {
  if (m.to !== 'ai') return;
  last = Date.now();
  if (m.op === 'cancel') { worker.postMessage(m); return; }
  if (m.op === 'get') { ask(m).then(v => chrome.runtime.sendMessage({ type: 'ai-state', state: 'ready', ...v }), e => chrome.runtime.sendMessage({ type: 'ai-state', state: 'none', why: e.message })).catch(() => {}); return; }
  ask(m).then(v => reply({ v }), e => reply({ error: e.message }));
  return true;
});
setInterval(() => { if (!waits.size && Date.now() - last > 240000) window.close(); }, 20000);
