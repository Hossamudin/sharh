// Send to a webhook, on the guide page. The only place where a guide leaves this computer, and only from the click on Send.
// What you see in the window is built first and kept: Send passes on exactly those texts and pictures.
{
  const S = SendCore, box = $('send'), WAIT = 120, SHOW = 200000, wants = [...document.querySelectorAll('[data-want]')], DOTS = '••••••••';
  const wait = { seconds: WAIT }; globalThis.SharhSend = wait;
  let hooks = [], hook = null, secret = null, editing = null, old = null, want = {}, asked = false, load = null, made = new Map(), turn = 0, going = null, had = false, urls = [];
  const size = n => (n >= 1024 * 1024 ? T('sd_mb', (n / 1048576).toFixed(1)) : T('sd_kb', Math.max(1, Math.round(n / 1024))));
  const tell = (text, bad = false) => { $('sendMsg').textContent = text; $('sendMsg').classList.toggle('bad', bad); };
  // Kept beside the folder you chose, not with the settings: nothing here is read when a backup is made (Store.pack).
  const secretOf = id => Store.kept('hook-secret:' + id), forget = id => Store.run('kept', 'readwrite', s => s.delete(id)), keepHooks = () => Store.keep('hooks', hooks);
  const allowed = h => chrome.permissions.contains({ origins: S.address(h.url).origins }).catch(() => false);
  // The permission goes back when no address needs it any more, but only if it was given here.
  const giveBack = async (h, url = h.url) => { const o = S.address(url).origins; if (h.asked && o && !hooks.some(x => S.address(x.url).origins?.[0] === o[0])) await chrome.permissions.remove({ origins: o }).catch(() => {}); };

  /* ---- the addresses ---- */
  async function choose(h) { hook = h; secret = h ? await secretOf(h.id) : null; had = !!h && await allowed(h); if (h?.like && !asked) { want.json = !!h.like.json; want.clean = !!h.like.clean; want.small = !!h.like.small; } }
  function list() {
    $('hookList').replaceChildren(...hooks.map(h => {
      const r = el('input', { type: 'radio', name: 'hook', checked: h === hook, onchange: async () => { await choose(h); prepare(); } });
      const edit = el('button', { type: 'button', textContent: '✎', title: T('sd_edit', h.name), onclick: () => form(h) }), del = el('button', { type: 'button', textContent: '✕', title: T('sd_del', h.name), onclick: () => drop(h) });
      for (const b of [edit, del]) b.setAttribute('aria-label', b.title);
      return el('div', { className: 'hook' }, el('label', {}, r, el('span', {}, el('span', { dir: 'auto', textContent: h.name }), el('small', { dir: 'ltr', textContent: new URL(h.url).host }))), edit, del);
    }));
  }
  function form(h) {
    editing = h || {}; $('hookName').value = h?.name || ''; $('hookUrl').value = h?.url || ''; $('hookValue').value = ''; $('hookKey').value = ''; $('hookBad').textContent = ''; $('hookUrl').removeAttribute('aria-invalid');
    old = null; if (h) secretOf(h.id).then(s => { if (editing !== h || !s) return; old = s; $('hookKey').value = s.name; $('hookValue').placeholder = T('sd_hKept'); $('hookDrop').hidden = false; $('hookSecret').open = true; });
    $('hookValue').placeholder = ''; $('hookDrop').hidden = true; $('hookSecret').open = false; $('hookCancel').hidden = !hooks.length; tell(''); $('answer').hidden = true; panes(); $(h ? 'hookUrl' : 'hookName').focus();
  }
  function panes() { const f = !!editing; $('hookForm').hidden = !f; for (const id of ['hookBox', 'sendMain']) $(id).hidden = f; box.querySelector('.foot').hidden = f; }
  async function drop(h) {
    if (!confirm(T('sd_delAsk', h.name))) return;
    hooks = hooks.filter(x => x !== h); await keepHooks(); await forget('hook-secret:' + h.id); await giveBack(h);
    if (hook === h) await choose(hooks[0] || null); if (hooks.length) { list(); prepare(); $('hookList').querySelector('input').focus(); } else form();
  }
  $('hookAdd').onclick = () => form(); $('hookCancel').onclick = () => { editing = null; panes(); $('hookAdd').focus(); };
  $('hookDrop').onclick = () => { old = null; $('hookKey').value = $('hookValue').value = $('hookValue').placeholder = ''; $('hookDrop').hidden = true; $('hookKey').focus(); };
  $('hookForm').onsubmit = async e => {
    e.preventDefault(); const h = editing, to = S.address($('hookUrl').value), bad = (key, input) => { $('hookBad').textContent = T(key); $('hookUrl').setAttribute('aria-invalid', input === 'hookUrl'); if (input !== 'hookUrl') $('hookSecret').open = true; $(input).focus(); };
    if (to.bad) return bad(to.bad, 'hookUrl');
    const moved = h.url && S.address(h.url).origins[0] !== to.origins[0], key = $('hookKey').value, typed = $('hookValue').value, stay = old && !typed.trim() && key.trim();
    if (stay && moved) return bad('sd_again', 'hookValue');      // a secret never follows an address to another place by itself
    const s = S.header(key, stay ? old.value : typed); if (s.bad) return bad(s.bad, s.bad === 'sd_badName' ? 'hookKey' : 'hookValue');
    const was = h.url, name = $('hookName').value.trim() || to.host, id = h.id || Store.id(); old = null;
    Object.assign(h, { id, name, url: to.url }); if (moved) { await giveBack(h, was); h.asked = false; } if (!hooks.includes(h)) hooks.push(h);
    await (s.none ? forget('hook-secret:' + id) : Store.keep('hook-secret:' + id, { name: s.name, value: s.value })); await keepHooks();
    editing = null; $('hookValue').value = ''; await choose(h); list(); panes(); prepare(); $('hookList').querySelector('input:checked').focus();
  };

  /* ---- what goes ---- */
  for (const w of wants) w.onchange = () => { want[w.dataset.want] = w.checked; asked = true; prepare(); };
  for (const b of box.querySelectorAll('[data-json]')) b.onclick = () => { want.json = !!b.dataset.json; asked = true; prepare(); };
  const picture = async (s, clean, small) => { const key = `${s.id} ${clean} ${small}`; if (!made.has(key)) made.set(key, await (small ? (await draw(s, { max: S.WIDE, clean })).convertToBlob({ type: 'image/jpeg', quality: 0.82 }) : png(s, clean))); return made.get(key); };
  const shape = (guide, files) => (want.json ? 'Content-Type: application/json\n\n{ "format": "sharh-guide", "version": 1, "title", "intro", "lang", "dir", "made", "markdown", "steps": [...] }'
    : `Content-Type: multipart/form-data\n\nguide       text, JSON: { "format": "sharh-guide", "version": 1, "title", "intro", "lang", "dir", "made", "steps": [...] }\nmarkdown    text\n${files.slice(0, 4).map(f => `${f.field}${' '.repeat(12 - f.field.length)}file, ${f.name}`).join('\n')}${files.length > 4 ? '\n…' : ''}`)
    + `\n\nsteps[0]: { "n", "title", "text", "note", "url", "pageTitle", "pageText", "size": [w, h], "marks": [...],\n  "pictureField": ${JSON.stringify(guide.steps[0]?.pictureField ?? null)}, "pictureCleanField": ${JSON.stringify(guide.steps[0]?.pictureCleanField ?? null)} }`;
  async function prepare() {
    const mine = ++turn; load = null; tell(''); $('answer').hidden = true; buttons();
    for (const w of wants) { const k = w.dataset.want; w.checked = !!want[k]; w.parentNode.hidden = want.json && /marked|clean|small/.test(k); } $('jsonHow').hidden = !want.json; $('want').querySelector('[data-want=small]').disabled = !want.marked && !want.clean;
    for (const b of box.querySelectorAll('[data-json]')) b.setAttribute('aria-pressed', !!b.dataset.json === !!want.json);
    $('sendUrl').textContent = hook?.url || ''; $('sendKey').hidden = !secret; $('sendKey').querySelector('bdi').textContent = secret ? `${secret.name}: ${DOTS}` : '';
    try {
      const all = await ready(), from = ordered(); if (mine !== turn) return;     // the same finished guide every other way out uses, already cleaned when hiding is on
      $('pageOff').hidden = S.pageTextSafe(from); $('want').querySelector('[data-want=pageText]').disabled = !all.steps.some(s => s.pageText);
      const { guide, files } = S.pick(all, want, Core.scale), out = [];
      for (const f of files) { $('sendSum').textContent = T('gd_working', f.n, all.steps.length); const blob = await picture(from[f.n - 1], f.clean, want.small); if (mine !== turn) return; out.push({ ...f, blob }); }
      const markdown = Core.markdown(guide), text = JSON.stringify(want.json ? { ...guide, markdown } : guide), bytes = new Blob(want.json ? [text] : [text, markdown]).size + out.reduce((n, f) => n + f.blob.size, 0);
      const nothing = !(want.words || (want.links && all.steps.some(s => s.url)) || (want.pageText && all.steps.some(s => s.pageText)) || out.length), open = covering() ? from.filter(s => s.shot && !s.hid).length : 0;
      $('sendSum').textContent = nothing ? T('sd_none') : T('sd_sum', out.length, want.json ? 1 : 2, size(bytes));
      const warn = [bytes > S.LIMIT && T(want.small && !want.json ? 'sd_large2' : 'sd_large'), open && out.length && T('gd_openN', open)].filter(Boolean).join(' '); $('sendWarn').hidden = !warn; $('sendWarn').textContent = warn;
      urls.forEach(u => URL.revokeObjectURL(u)); urls = [];
      $('sendPics').replaceChildren(...out.map(f => { const u = URL.createObjectURL(f.blob); urls.push(u); return el('figure', {}, el('img', { src: u, alt: f.name, loading: 'lazy' }), el('figcaption', { dir: 'ltr', textContent: `${f.name} · ${size(f.blob.size)}` })); }));
      $('sendText').textContent = JSON.stringify(JSON.parse(text), null, 2) + (want.json ? '' : '\n\n' + markdown); $('sendShape').textContent = shape(guide, out);
      load = nothing ? null : { json: want.json, text, markdown, files: out, bytes };
    } catch (e) { console.warn(e); $('sendSum').textContent = T('failed'); }
    buttons();
  }
  const buttons = () => { $('sendGo').textContent = T('sd_go', hook?.name || ''); $('sendGo').disabled = !load || !hook || !!going; $('sendStop').hidden = !going; $('want').disabled = $('hookBox').disabled = !!going; };

  /* ---- sending ---- */
  function body({ json, text, markdown, files }) {
    if (json) return new Blob([text], { type: 'application/json' });
    const f = new FormData(); f.append('guide', text); f.append('markdown', markdown); for (const p of files) f.append(p.field, p.blob, p.name); return f;
  }
  // The beginning of the answer. An answer without end is cut off.
  async function read(res) {
    if (!res.body) return { text: '', cut: false };
    const from = res.body.getReader(), parts = []; let n = 0, cut = false;
    for (;;) { const { done, value } = await from.read(); if (done) break; parts.push(value); n += value.length; if (n > SHOW) { cut = true; from.cancel().catch(() => {}); break; } }
    return { text: new TextDecoder().decode(await new Blob(parts).slice(0, SHOW).arrayBuffer()), cut };
  }
  $('sendGo').onclick = async () => {
    if (going || !load || !hook) return;
    const what = load, to = hook, key = secret, { url, host, origins } = S.address(to.url), stop = going = new AbortController(), t0 = Date.now(); let tick, late;
    $('answer').hidden = true; tell(''); buttons();
    try {
      // Asked straight from the click, for this one place. Without it Chrome would hide the answer from Sharh.
      if (!await chrome.permissions.request({ origins }).catch(() => false)) { tell(T('sd_deny', host), true); return; }
      if (!had) { had = to.asked = true; await keepHooks(); }
      tell(T('sd_sending')); $('sendStop').focus(); $('sendTime').textContent = '0:00'; tick = setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000); $('sendTime').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }, 500);
      late = setTimeout(() => stop.abort('late'), wait.seconds * 1000);
      // No cookies, no page address, and no following to another place, which would take your guide and secret along.
      const res = await fetch(url, { method: 'POST', body: body(what), headers: key ? { [key.name]: key.value } : {}, credentials: 'omit', redirect: 'manual', referrerPolicy: 'no-referrer', cache: 'no-store', signal: stop.signal });
      const { text, cut } = /^(image|video|audio|font)\/|octet-stream|zip|pdf/.test(res.headers.get('content-type') || '') ? { text: '' } : await read(res), m = S.meaning(res.status, text, url);
      tell(T(m.key, m.ok ? to.name : host) + (m.ok || !res.status ? '' : ` (${T('sd_code', res.status)})`), !m.ok);
      if (text.trim()) { $('answer').hidden = false; $('answerText').value = text; $('answerCut').hidden = !cut; }
      if (m.ok) { to.used = Date.now(); to.like = { json: want.json, clean: want.clean, small: want.small }; await keepHooks(); }
    } catch (e) {
      const why = stop.signal.aborted ? stop.signal.reason : ''; if (!why) console.warn(e);
      tell(why === 'late' ? T('sd_wait', wait.seconds) : why ? T('sd_stopped') : T('sd_off', host) + (what.bytes > 1e6 ? ' ' + T('sd_offBig') : ''), true);
    } finally { clearInterval(tick); clearTimeout(late); $('sendTime').textContent = ''; going = null; buttons(); if (box.open) $('sendGo').focus(); }
  };
  $('sendStop').onclick = () => going?.abort('stop');
  $('answerCopy').onclick = async () => { await navigator.clipboard.writeText($('answerText').value); tell(T('sd_copied')); };

  /* ---- the window ---- */
  $('sendMore').href = 'https://github.com/Hossamudin/sharh/blob/main/docs/webhook.md';
  $('hook').onclick = async () => {
    hooks = await Store.kept('hooks') || []; editing = null; asked = false; made = new Map(); await flush();
    want = { json: false, words: true, links: true, pageText: S.pageTextSafe(ordered()), marked: true, clean: false, small: false };
    await choose([...hooks].sort((a, b) => (b.used || 0) - (a.used || 0))[0] || null);
    list(); tell(''); $('answer').hidden = true; for (const d of box.querySelectorAll('details')) d.open = false; box.showModal(); if (hook) { panes(); prepare(); $('hookList').querySelector('input:checked').focus(); } else form();
  };
  $('sendClose').onclick = () => { if (going) going.abort('stop'); else box.close(); };
  box.oncancel = e => { if (going) { e.preventDefault(); going.abort('stop'); } else if (editing && hooks.length) { e.preventDefault(); $('hookCancel').onclick(); } };     // Esc: one thing at a time
  box.onclose = () => { going?.abort('stop'); editing = old = null; turn++; load = null; made.clear(); urls.forEach(u => URL.revokeObjectURL(u)); urls = []; $('sendPics').replaceChildren(); $('sendText').textContent = ''; $('hookValue').value = ''; };
}
