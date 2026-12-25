// Covers private details (emails, phone numbers, cards, passwords, keys, your own words) before they are drawn.
// The browser itself paints the cover over the letters, so it moves with the page and never lags behind it.
// Everything happens on this page and nothing is sent. Only your own list of words is kept, with the other settings on this computer.
globalThis.SharhGuard ??= (() => {
  /* ---------------------------------------------------------------- what counts as private */
  const luhn = s => { let sum = 0, two = false; for (let i = s.length - 1; i >= 0; i--) { let d = +s[i]; if (two && (d *= 2) > 9) d -= 9; sum += d; two = !two; } return sum % 10 === 0; };
  const iban = s => { s = s.replace(/\s/g, '').toUpperCase(); let r = 0; for (const c of s.slice(4) + s.slice(0, 4)) for (const d of String(parseInt(c, 36))) r = (r * 10 + +d) % 97; return r === 1; };
  const digits = s => s.replace(/\D/g, '');
  const date = s => /^(?:(?:19|20)\d\d[-./ ]\d{1,2}[-./ ]\d{1,2}|\d{1,2}[-./ ]\d{1,2}[-./ ](?:19|20)\d\d)/.test(s);
  const RULES = {
    email: [[/[\p{L}\d._%+-]{2,}@(?![\p{L}\d])/gu], [/[\p{L}\d._%+-]+(?:@|\s?[[(](?:at|@)[\])]\s?)[\p{L}\d-]+(?:\.[\p{L}\d-]+)*\.?/giu]],
    phone: [
      [/(?<![\w.,/#=-])(?:\+|00)\d(?:[\s().-]{0,2}\d){7,14}(?!\d)/g],
      [/(?<![\w.,/#=+-])\(?0\d{1,4}\)?(?:[\s.-]?\d){6,9}(?![\d%])/g, s => !date(s)],
      [/(?<![\w.,/#=+-])(?:\(\d{3}\)\s?|\d{3}[-. ])\d{3}[-. ]\d{4}(?!\d)/g],
    ],
    card: [
      [/(?<![\w.])\d(?:[ -]?\d){12,18}(?![\w])/g, s => { const d = digits(s); return /^(?:[3-6]|2[2-7])/.test(d) && !/^(\d)\1+$/.test(d) && luhn(d); }],
      [/\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){2,7}(?:\s?[A-Z0-9]{1,3})?\b/g, iban],
      [/(?<!\d)[23]\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\d{7}(?!\d)/g],          // Egyptian national ID
      [/(?<![\w-])784-?(?:19|20)\d{2}-?\d{7}-?\d(?![\w-])/g],                            // Emirates ID
      [/(?<![\w-])(?!000|666|9)\d{3}-(?!00)\d{2}-(?!0000)\d{4}(?![\w-])/g],              // US social security
    ],
    // Published formats of well-known services, the same ones secret scanners look for.
    secret: [
      [/\b(?:sk|pk|rk)[-_](?:live|test|proj|ant|or|svcacct|admin)?[-_]?[A-Za-z0-9_-]{16,}/g],
      [/\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_\w{20,}|glpat-[\w-]{16,}|xox[abeoprs]-[\w-]{10,}|hf_[A-Za-z0-9]{20,}|npm_[A-Za-z0-9]{30,}|SG\.[\w-]{16,}\.[\w-]{16,}|sbp_[a-f0-9]{30,}|sb_secret_[\w-]{16,}|whsec_[A-Za-z0-9+/=]{20,}|EAA[A-Za-z0-9]{40,}|ya29\.[\w-]{20,})/g],
      [/\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g], [/\bAIza[\w-]{30,}/g],
      [/\b\d{8,10}:[A-Za-z0-9_-]{32,}/g],                                                // Telegram bot token
      [/\beyJ[\w-]{8,}\.[\w-]{8,}(?:\.[\w-]*)?/g],
      [/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/g],
      [/\b[a-z][a-z0-9+]*:\/\/[^\s:/@]+:[^\s@]+@[^\s]+/gi],                              // user:password inside a link
      [/(?:pass(?:word|code|phrase)?|pwd|secret|token|api[ _-]?key|access[ _-]?key|كلمة (?:السر|المرور)|الرقم السري)["']?\s*[:=：]\s*["']?([^\s"',;<>]{4,})/gi],
    ],
  };
  const KINDS = Object.keys(RULES);
  let mine = null;                                    // your own words, as one pattern
  // Every private stretch in a piece of text: [[from, to], …]
  function find(text, on) {
    const out = [];
    if (text.length < 3) return out;
    const run = (re, test) => { re.lastIndex = 0; for (let m; (m = re.exec(text));) { if (!m[0]) { re.lastIndex++; continue; } if (test && !test(m[0])) continue; const v = m[1] || m[0], a = m.index + m[0].length - v.length; out.push(m[1] && !m[0].endsWith(v) ? [m.index, m.index + m[0].length] : [a, a + v.length]); } };
    const at = /@|\bat\b/i.test(text), num = /\d/.test(text);
    if (on.email && at) for (const r of RULES.email) run(...r);
    if (num && text.length > 7) { if (on.phone) for (const r of RULES.phone) run(...r); if (on.card) for (const r of RULES.card) run(...r); }
    if (on.secret && text.length > 7) for (const r of RULES.secret) run(...r);
    if (mine) run(mine);
    return out;
  }
  const words = list => { const w = String(list || '').split('\n').map(x => x.trim()).filter(x => x.length > 1).sort((a, b) => b.length - a.length); mine = w.length ? new RegExp(w.map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')).join('|'), 'giu') : null; };
  const redact = text => { let out = '', p = 0; for (const [a, b] of find(text, { email: true, phone: true, card: true, secret: true }).sort((x, y) => x[0] - y[0])) { if (b <= p) continue; out += text.slice(p, Math.max(a, p)) + (a >= p ? '[hidden]' : ''); p = b; } return out + text.slice(p); };

  /* ---------------------------------------------------------------- covering it on the page */
  const NAME = 'sharh-private', FLAG = 'data-sharh-private';
  const INLINE = new Set('A ABBR B BDI BDO BIG CITE CODE DATA DEL DFN EM FONT I INS KBD LABEL MARK Q S SAMP SMALL SPAN STRONG SUB SUP TIME TT U VAR WBR'.split(' '));
  const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'TEXTAREA', 'TITLE']);
  const LOCKED = /pass(word|code|wd)?|pwd|secret|token|api[-_ ]?key|otp|one-time-code|card-?number|cc-(number|csc|exp)|cvv|cvc|iban|ssn/i;
  let on = false, conf = null, cover = null, sheet = null, watch = null, poll = 0;
  const kept = new WeakMap(), roots = new Set();      // text node -> its covers; every document or shadow root being watched
  const CSS_COVER = `::highlight(${NAME}){color:transparent!important;-webkit-text-fill-color:transparent!important;background-color:#8b8e97!important;text-shadow:none!important;text-decoration:none!important}
    [${FLAG}]{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;background:#8b8e97!important;caret-color:#17181c!important}
    [${FLAG}]::selection,[${FLAG}] *::selection{color:transparent!important;-webkit-text-fill-color:transparent!important;background:#6f727b!important}`;

  function drop(node) { for (const r of kept.get(node) || []) cover.delete(r); kept.delete(node); }
  function put(nodes) {                               // text nodes that read as one line
    const text = nodes.map(n => n.data).join('');
    for (const n of nodes) drop(n);
    let hits = find(text, conf);
    // A label can touch its value ("API key" + "sk_live…"), so each piece is also read by itself.
    if (nodes.length > 1) { let at = 0; for (const n of nodes) { for (const [a, b] of find(n.data, conf)) hits.push([a + at, b + at]); at += n.length; } }
    if (!hits.length) return;
    hits = hits.sort((x, y) => x[0] - y[0]).reduce((out, [x, y]) => { const last = out.at(-1); if (last && x < last[1]) last[1] = Math.max(last[1], y); else out.push([x, y]); return out; }, []);
    let pos = 0;
    for (const n of nodes) {
      const mineHere = [];
      for (const [a, b] of hits) { const x = Math.max(a - pos, 0), y = Math.min(b - pos, n.length); if (x < y) { const r = new StaticRange({ startContainer: n, startOffset: x, endContainer: n, endOffset: y }); cover.add(r); mineHere.push(r); } }
      if (mineHere.length) { kept.set(n, mineHere); }
      pos += n.length;
    }
  }
  const lineOf = n => { let e = n.parentElement; while (e && INLINE.has(e.tagName) && e.parentElement) e = e.parentElement; return e || n.parentNode; };
  const ours = e => e?.closest?.('[data-sharh]');
  // Read everything under a node, one line of text at a time.
  function scan(root) {
    if (root.nodeType === 3) { root = lineOf(root); if (!root) return; }
    if (root.nodeType === 1 && (SKIP.has(root.tagName) || ours(root))) return;
    if (root.nodeType === 1 && INLINE.has(root.tagName)) root = lineOf(root.firstChild || root) || root;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, n => (n.nodeType === 1 && (SKIP.has(n.tagName) || n.dataset?.sharh) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT));
    let line = null, nodes = [];
    const flush = () => { if (nodes.length) put(nodes); nodes = []; };
    if (root.nodeType === 1) field(root);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (n.nodeType === 1) { field(n); if (n.tagName === 'BR') flush(); if (n.tagName.includes('-')) { const s = shadow(n); if (s) attach(s); } continue; }
      const l = lineOf(n); if (l !== line) { flush(); line = l; }
      nodes.push(n);
    }
    flush();
  }
  function shadow(e) { try { return e.shadowRoot || globalThis.chrome?.dom?.openOrClosedShadowRoot?.(e); } catch { return null; } }
  // Boxes you type in have no text to paint over, so the whole box is covered.
  function field(e) {
    if (!/^(INPUT|TEXTAREA)$/.test(e.tagName) || ours(e)) return;
    if (/^(checkbox|radio|button|submit|reset|range|color|file|image|hidden)$/.test(e.type)) return;
    const names = `${e.name} ${e.id} ${e.autocomplete}`, was = e.getAttribute(FLAG);
    const hide = (conf.secret && (e.type === 'password' || was === 'lock' || LOCKED.test(names))) ? 'lock' : (conf.email && e.type === 'email') || (conf.phone && e.type === 'tel') || find(e.value, conf).length ? 'text' : null;
    if (hide !== was) hide ? e.setAttribute(FLAG, hide) : e.removeAttribute(FLAG);
  }
  function attach(root) {
    if (roots.has(root)) return;
    roots.add(root);
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
    watch.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['type'] });
    root.addEventListener('input', typed, true);
    scan(root === document ? document.documentElement || document : root);
  }
  const typed = e => { const t = e.composedPath()[0]; if (t?.tagName) field(t); };
  // Runs after a change and before the browser draws it, which is why new text does not flash.
  function seen(list) {
    const lines = new Set();
    for (const m of list) {
      if (m.type === 'attributes') { if (m.target.type === 'text' && m.target.getAttribute(FLAG) !== 'lock' && conf.secret && LOCKED.test(m.target.autocomplete)) m.target.setAttribute(FLAG, 'lock'); field(m.target); continue; }
      if (m.type === 'characterData') { lines.add(lineOf(m.target)); continue; }
      for (const n of m.addedNodes) if (n.nodeType === 1 && !INLINE.has(n.tagName)) lines.add(n); else if (n.nodeType === 1 || n.nodeType === 3) lines.add(lineOf(n));
      if (m.removedNodes.length && m.target.nodeType === 1 && INLINE.has(m.target.tagName)) lines.add(lineOf(m.target.firstChild || m.target));
    }
    for (const l of lines) if (l?.isConnected && ![...ups(l)].some(u => lines.has(u))) scan(l);
  }
  function* ups(e) { for (e = e.parentNode; e; e = e.parentNode) yield e; }
  function sweep() {                                  // values set by a script make no event, and old covers need clearing out
    for (const root of roots) { if (root !== document && !root.host?.isConnected) { roots.delete(root); continue; } if (!root.adoptedStyleSheets.includes(sheet)) root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet]; for (const e of root.querySelectorAll('input,textarea')) field(e); }
    for (const r of cover) if (!r.startContainer.isConnected) cover.delete(r);
    if (CSS.highlights.get(NAME) !== cover) CSS.highlights.set(NAME, cover);
  }
  function stop() {
    if (!on) return; on = false;
    watch.disconnect(); clearInterval(poll); CSS.highlights.delete(NAME);
    for (const root of roots) { root.adoptedStyleSheets = root.adoptedStyleSheets.filter(s => s !== sheet); root.removeEventListener('input', typed, true); for (const e of root.querySelectorAll(`[${FLAG}]`)) e.removeAttribute(FLAG); }
    for (const r of cover) kept.delete(r.startContainer);
    roots.clear();
  }
  function set(settings) {
    const g = settings.guard, sig = JSON.stringify(g); if (on && sig === conf.sig) return;
    stop();
    if (!g.on || !globalThis.CSS?.highlights) return;
    on = true; conf = { ...g, sig }; words(g.words);
    cover = new Highlight(); cover.priority = 1000; CSS.highlights.set(NAME, cover);
    sheet = new CSSStyleSheet(); sheet.replaceSync(CSS_COVER);
    watch = new MutationObserver(seen); attach(document); poll = setInterval(sweep, 250);
  }
  const count = () => { if (!on) return 0; let n = 0, last = null; for (const r of cover) { if (r.startContainer.isConnected && (r.startOffset > 0 || lineOf(r.startContainer) !== last)) n++; last = lineOf(r.startContainer); } for (const root of roots) n += root.querySelectorAll(`[${FLAG}]`).length; return n; };
  return { set, stop, count, find, redact, words, KINDS, get on() { return on; } };
})();
