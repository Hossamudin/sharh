// Your private view while presenting: the steps, what you want to say, and a timer. Follows whichever page is presenting.
const $ = id => document.getElementById(id), T = Sharh.t;
let tab = null, state = null, t0 = 0, noteT;
const send = m => chrome.runtime.sendMessage(m).catch(() => null);
const cmd = (c, more) => tab !== null && send({ type: 'remote', tab, cmd: c, ...more });

function heads() { return state.steps.map((s, i) => i).filter(i => !state.steps[i].group || !i); }
function render() {
  const any = !!state?.steps.length || state?.presenting;
  $('none').hidden = any; $('page').textContent = state?.title || '';
  $('play').textContent = T(state?.presenting ? 'stop' : 'start'); $('play').disabled = !any;
  $('prev').disabled = $('next').disabled = !state?.presenting;
  if (!state) { $('where').textContent = ''; $('steps').replaceChildren(); return; }
  const h = heads(), at = h.filter(i => i < state.cursor).length;
  $('where').textContent = state.presenting ? `${at} / ${h.length}` : '';
  const sig = state.key + state.steps.map(s => s.id + s.group + s.detail).join();
  if (render.sig !== sig || Sharh.lang !== render.lang) {
    render.sig = sig; render.lang = Sharh.lang;
    $('steps').replaceChildren(...h.map((i, n) => {
      const group = state.steps.slice(i, h[n + 1] ?? state.steps.length), s = group[0];
      const li = document.createElement('li'), b = document.createElement('button'), dot = document.createElement('i'), name = document.createElement('b'), text = document.createElement('span'), note = document.createElement('textarea');
      b.type = 'button'; b.className = 'what'; dot.style.background = s.color; name.textContent = `${n + 1}. ${group.map(g => T('s_' + g.type)).join(' + ')}`;
      text.textContent = group.find(g => g.detail)?.detail || ''; text.dir = 'auto';
      b.append(dot, name, text); b.onclick = () => cmd('jump', { id: s.id });
      note.placeholder = T('noteHere'); note.setAttribute('aria-label', T('noteHere')); note.dir = 'auto'; note.value = s.note; note.rows = 1;
      const key = state.key; let timer;
      const put = () => { clearTimeout(timer); if (note.value !== s.note) { s.note = note.value; cmd('note', { id: s.id, key, text: note.value }); } };
      note.oninput = () => { clearTimeout(timer); timer = setTimeout(put, 400); }; note.onblur = put;
      li.append(b, note); return li;
    }));
  }
  [...$('steps').children].forEach((li, n) => { li.classList.toggle('now', state.presenting && n === at - 1); li.classList.toggle('done', state.presenting && n < at - 1); });
  if (state.presenting) $('steps').children[Math.max(0, at - 1)]?.scrollIntoView({ block: 'center', behavior: 'smooth' });
}
chrome.runtime.onMessage.addListener((m, sender) => {
  if (m.type !== 'state' || !sender.tab) return;
  if (sender.tab.id !== tab && !m.presenting && !sender.tab.active) return;   // a page in the background does not take over
  if (state?.presenting && !m.presenting && sender.tab.id !== tab) return;
  if (m.presenting && !state?.presenting) t0 = 0;
  if (m.presenting && m.cursor > 0 && !t0) t0 = Date.now();                   // the clock starts with your first step
  tab = sender.tab.id; state = m; render();
});
$('play').onclick = () => cmd(state?.presenting ? 'stop' : 'start');
$('next').onclick = () => cmd('next'); $('prev').onclick = () => cmd('prev');
$('clock').onclick = () => { t0 = Date.now(); tick(); };
const tick = () => { const s = t0 ? Math.floor((Date.now() - t0) / 1000) : 0; $('clock').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
setInterval(tick, 500);
addEventListener('keydown', e => {
  if (/^(TEXTAREA|INPUT)$/.test(e.target.tagName)) { if (e.key === 'Escape') e.target.blur(); return; }
  if (e.target.tagName === 'BUTTON' && /^(Space|Enter)$/.test(e.code)) return;
  if (['ArrowRight', 'PageDown', 'Space'].includes(e.code)) { e.preventDefault(); if (state?.presenting) cmd('next'); }
  else if (['ArrowLeft', 'PageUp'].includes(e.code)) { e.preventDefault(); cmd('prev'); }
});
Sharh.settings().then(async s => {
  Sharh.pickLang(s); Sharh.apply(); document.title = T('notesTitle'); render();
  const last = await send({ type: 'last' }); if (typeof last === 'number') { tab = last; cmd('state'); }
});
