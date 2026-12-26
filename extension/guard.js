// Covers private details (emails, phone numbers, cards, passwords, keys, your own words) before they are drawn.
// The browser itself paints the cover over the letters, so it moves with the page and never lags behind it.
// Everything happens on this page and nothing is sent. Only your own list of words is kept, with the other settings on this computer.
globalThis.SharhGuard ??= (() => {
  /* ---------------------------------------------------------------- what counts as private */
  const luhn = s => { let sum = 0, two = false; for (let i = s.length - 1; i >= 0; i--) { let d = +s[i]; if (two && (d *= 2) > 9) d -= 9; sum += d; two = !two; } return sum % 10 === 0; };
  const iban = s => { s = s.replace(/\s/g, '').toUpperCase(); let r = 0; for (const c of s.slice(4) + s.slice(0, 4)) for (const d of String(parseInt(c, 36))) r = (r * 10 + +d) % 97; return r === 1; };
  const digits = s => s.replace(/\D/g, '');
  // Read ٠١٢ and ۰۱۲ as 012, and invisible direction marks as spaces. Every change keeps the length, so positions still match the page.
  const plain = s => s.replace(/[٠-٩۰-۹]/g, c => c.charCodeAt(0) & 15).replace(/[\u200e\u200f\u061c\u202a-\u202e\u2066-\u2069]/g, ' ');
  const date = s => /^(?:(?:19|20)\d\d[-./ ]\d{1,2}[-./ ]\d{1,2}|\d{1,2}[-./ ]\d{1,2}[-./ ](?:19|20)\d\d)/.test(s);
  const RULES = {
    email: [[/[\p{L}\d._%+-]{2,}@(?![\p{L}\d])/gu], [/[\p{L}\d._%+-]+(?:@|\s?[[(](?:at|@)[\])]\s?)[\p{L}\d-]+(?:\.[\p{L}\d-]+)*\.?/giu]],
    phone: [
      [/(?<![\w.,/#=-])(?:\+|00)\d(?:[\s().-]{0,2}\d){7,14}(?!\d)/g],
      [/(?<![\w.,/#=+-])\(?0\d{1,4}\)?(?:[\s.-]?\d){6,9}(?![\d%])/g, s => !date(s)],
      [/(?<![\w.,/#=+-])(?:\(\d{3}\)\s?|\d{3}[-. ])\d{3}[-. ]\d{4}(?!\d)/g],
      [/(?<![\w.,/#=+-])(?:20[ -]?1[0125]|966[ -]?5|971[ -]?5)(?:[ -]?\d){8}(?!\d)/g],     // Egypt, Saudi Arabia and the Emirates written without the +
      [/(?<![\w.,/#=-])\d{10,14}\+(?!\w)/g],                                             // the + often ends up last in Arabic text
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
  /* Names, addresses and birthdays have no shape of their own, so without the AI they are found by the label next to them. */
  const LABELS = {
    name: "(?:full |first |last |middle |family |given |sur)?name|(?:customer|client|contact|patient|student|employee|recipient|sender|beneficiary|guest|passenger|member|subscriber|account ?holder|card ?holder)(?:'?s)?(?: (?:full )?name)?|contact person|bill(?:ed)? to|ship(?:ped)? to|user ?name|الاسم(?: (?:بالكامل|الكامل|الأول|الاول|الأخير|الاخير|الثلاثي|الرباعي))?|اسم (?:العميل|العميلة|المستخدم|المستلم|المرسل|الطالب|الطالبة|المريض|الموظف|العائلة|الأب|الاب|الأم|الام|المشترك|المتدرب|صاحب الحساب)|العميل|العميلة|المستلم|المرسل|الطالب|الطالبة|المتدرب|المريض|الموظف|المشترك|صاحب الحساب|جهة الاتصال",
    address: "(?:home |street |postal |mailing |billing |shipping |delivery |full )?address|street|عنوان (?:السكن|المنزل|التوصيل|الشحن|العميل|المستلم|الإقامة|الاقامة)|العنوان(?: بالكامل| بالتفصيل)?|الشارع",
    born: "date of birth|birth ?date|birthday|d\\.?o\\.?b\\.?|تاريخ (?:الميلاد|الولادة)",
    number: "(?:phone|mobile|telephone|tel|cell|whats ?app|national id|id number|passport(?: number| no)?|iban|account number|card number)(?: (?:number|no\\.?))?|(?:رقم )?(?:الهاتف|الموبايل|الجوال|المحمول|التليفون|التلفون|الواتساب|واتساب|موبايل|جوال|هاتف|تليفون)|الرقم القومي|رقم (?:الهوية|البطاقة|الجواز|الحساب|جواز السفر)|رقم الحساب البنكي|الآيبان|الايبان",
    mail: "e-?mail(?: address)?|(?:البريد الإلكتروني|البريد الالكتروني|الإيميل|الايميل|البريد)",
  };
  const EXACT = Object.entries(LABELS).map(([k, v]) => [k, new RegExp(`^(?:${v})$`, 'iu')]);
  const GENERIC = /^(?:name|الاسم|street|العنوان|user ?name)$/iu;            // also used for files, products and titles
  // What a piece of text labels: 'name', 'address', 'born', 'number', 'mail' or nothing.
  const labelled = s => { s = s.replace(/[\s:：*]+/g, ' ').trim(); return s.length > 1 && s.length < 36 ? EXACT.find(([, re]) => re.test(s))?.[0] : undefined; };
  const EMPTY = /^(?:n\/?a|none|null|required|optional|unknown|edit|change|add|update|remove|delete|search|view|copy|save|cancel|show|hide|yes|no|لا يوجد|غير محدد|تعديل|إضافة|حذف|تغيير|بحث|عرض|مطلوب|اختياري|-+|—|\.+)$/iu;
  const fits = {
    name: s => /^[\p{L}\p{M}][\p{L}\p{M}.,'’\-\s]{1,70}$/u.test(s) && s.trim().split(/\s+/).length <= 7,
    address: s => s.length > 3 && s.length < 260 && /\p{L}/u.test(s), born: s => /\d/.test(s) && s.length < 40, number: s => digits(s).length > 4 && s.length < 60, mail: () => false,
  };
  const isValue = (kind, s) => { s = plain(s).trim(); return !!kind && s.length > 1 && !EMPTY.test(s) && !labelled(s) && fits[kind](s); };
  const EN_NAME = "\\p{Lu}[\\p{L}\\p{M}'’-]*\\.?(?:[ \\u00a0]+(?:(?:al|el|bin|ben|ibn|abu|van|von|de|da|la)[ -])?\\p{Lu}[\\p{L}\\p{M}'’-]*\\.?){0,3}", AR_NAME = "[\\u0621-\\u065f\\u0671-\\u06d3]{2,}(?:[ \\u00a0]+[\\u0621-\\u065f\\u0671-\\u06d3]{2,}){0,3}";
  const STOP = "(?=\\s*(?:[,،;؛|()\\n\\d]|\\.(?:\\s|$)|$|[-–—]\\s|\\s{2}))", START = "(?<![\\p{L}\\p{M}\\d_-])";
  RULES.person = [
    [new RegExp(`${START}(?:${LABELS.name})\\s*[:：]\\s*(${EN_NAME}|${AR_NAME}${STOP}|[\\p{L}\\p{M}'’-]+(?: [\\p{L}\\p{M}'’-]+){0,3}${STOP})`, 'giu'), (s, v) => isValue('name', v)],
    [new RegExp(`${START}(?:${LABELS.address})\\s*[:：]\\s*([^\\n|;؛]{4,160})`, 'giu'), (s, v) => isValue('address', v)],
    [new RegExp(`${START}(?:${LABELS.born})\\s*[:：]?\\s*(\\d{1,4}[-/. ](?:\\d{1,2}|\\p{L}{3,9})[-/. ,]{1,2}\\d{2,4})`, 'giu')],
    [new RegExp(`${START}(?:[Mm]y (?:full )?name is|MY NAME IS) (${EN_NAME})`, 'gu')],
    [new RegExp(`${START}(?:اسمي|إسمي) (?:هو )?([\\u0621-\\u065f]{2,}(?: (?!و|من |في |على |عند|أنا |انا )[\\u0621-\\u065f]{2,}){0,2})`, 'gu')],
  ];
  // "From: Mona Salem <mona@…>". These words mean many things, so they only count when an email comes right after the name.
  const BESIDE = [new RegExp(`${START}(?:from|to|cc|bcc|reply[- ]to|من|إلى|الى|نسخة إلى|الرد على)\\s*[:：]\\s*["“«]?(${EN_NAME}|${AR_NAME}|[\\p{L}\\p{M}'’-]+(?: [\\p{L}\\p{M}'’-]+){0,3})(?=[\\s"”»<(\\[|·•,،–—-]{0,6}[\\p{L}\\d._%+-]+@)`, 'giu'), (s, v) => isValue('name', v)];
  RULES.phone.push([new RegExp(`${START}(?:${LABELS.number})\\s*[:：]\\s*(\\+?[\\d(][\\d ().-]{4,24}\\d)`, 'giu')]);
  const KINDS = Object.keys(RULES);
  let mine = null, fine = null;                       // your own words, as one pattern; words you said may show
  // package@latest in an install command is a version, not an email.
  const INSTALL = /\b(?:npm|npx|pnpm|pnpx|yarn|bunx?|deno|install|add)\b/i, VERSION = /@(?:latest|next|beta|alpha|canary|stable|nightly|rc|[\^~]?v?\d+(?:\.[\dx]+)*)\.?$/i;
  // Every private stretch in a piece of text: [[from, to], …]
  function find(raw, on) {
    const out = [], text = plain(raw);
    if (text.length < 3) return out;
    const run = (re, test, s = text) => { re.lastIndex = 0; for (let m; (m = re.exec(s));) { if (!m[0]) { re.lastIndex++; continue; } if (test && !test(m[0], m[1])) continue; const v = (m[1] || m[0]).trimEnd(), a = m[1] ? m.index + m[0].lastIndexOf(m[1]) : m.index; out.push([a, a + v.length]); } };
    const at = /@|\bat\b/i.test(text), num = /\d/.test(text);
    if (on.email && at) { for (const r of RULES.email) run(...r); const install = INSTALL.test(text); for (let i = out.length; i--;) { const s = text.slice(...out[i]); if (/@latest$/i.test(s) || (install && VERSION.test(s))) out.splice(i, 1); } }
    if (num && text.length > 7) { if (on.phone) for (const r of RULES.phone) run(...r); if (on.card) for (const r of RULES.card) run(...r); }
    // Most lines hold none of the signs a pattern needs, so those are looked for first.
    const colon = /[:=：]/.test(text);
    if (on.secret && text.length > 7) { if (/[\w./+-]{10}|PRIVATE KEY/.test(text)) for (const r of RULES.secret.slice(0, -1)) run(...r); else if (text.includes('://')) run(...RULES.secret.at(-2)); if (colon) run(...RULES.secret.at(-1)); }
    if (on.person && text.length > 5) { const [name, address, born, ...said] = RULES.person; if (colon) { run(...name); run(...address); if (at) run(...BESIDE); } if (num) run(...born); if (/name is|سمي/i.test(text)) for (const r of said) run(...r); }
    if (mine) run(mine, null, same(raw));
    return out;
  }
  // Your own words match however they are spelled: أحمد, احمد and أَحمد are one name.
  const same = s => plain(s).replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\u00a0/g, ' ');
  const words = list => { const w = same(String(list || '')).replace(/[\u064b-\u0652\u0640]/g, '').split('\n').map(x => x.trim()).filter(x => x.length > 1).sort((a, b) => b.length - a.length); mine = w.length ? new RegExp(w.map(x => [...x].map(c => (/\s/.test(c) ? '\\s+' : c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + (/[\u0621-\u064a]/.test(c) ? '[\\u064b-\\u0652\\u0640]*' : ''))).join('')).join('|'), 'giu') : null; };
  const joined = hits => hits.sort((x, y) => x[0] - y[0]).reduce((out, [x, y]) => { const last = out.at(-1); if (last && x < last[1]) last[1] = Math.max(last[1], y); else out.push([x, y]); return out; }, []);
  const swap = (text, hits, put) => { let out = '', p = 0; for (const [a, b] of joined(hits)) { out += text.slice(p, a) + put(text.slice(a, b)); p = b; } return out + text.slice(p); };
  const redact = (text, by = '[hidden]') => swap(text, find(text, { email: true, phone: true, card: true, secret: true, person: true }), () => by);
  const allowed = (text, hits) => (fine ? hits.filter(([a, b]) => !fine.has(same(text.slice(a, b)).toLowerCase().trim())) : hits);

  /* ---------------------------------------------------------------- covering it on the page */
  const NAME = 'sharh-private', FLAG = 'data-sharh-private';
  const INLINE = new Set('A ABBR B BDI BDO BIG CITE CODE DATA DEL DFN EM FONT I INS KBD LABEL MARK Q S SAMP SMALL SPAN STRONG SUB SUP TIME TT U VAR WBR'.split(' '));
  const HOSTS = new Set('ARTICLE ASIDE BLOCKQUOTE BODY DIV FOOTER H1 H2 H3 H4 H5 H6 HEADER MAIN NAV P SECTION SPAN'.split(' '));   // the plain tags that can hold a page within the page
  const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'TEXTAREA', 'TITLE']);
  const ABOUT = /(?:^|[^a-z])(?:(?:full|first|last|given|family|middle|sur|customer|client|contact|user|cc)[-_ ]?name|name|bday|birth[-_ ]?(?:day|date)?|dob|(?:street|home|billing|shipping)?[-_ ]?address(?:[-_ ]?(?:line)?\d)?|street|postal[-_ ]?code|zip)(?:[^a-z]|$)/i;   // boxes about a person
  const LOCKED = /pass(word|code|wd)?|pwd|secret|token|api[-_ ]?key|otp|one-time-code|card-?number|cc-(number|csc|exp)|cvv|cvc|iban|ssn/i;
  let on = false, conf = null, cover = null, fog = null, sheet = null, watch = null, poll = 0;
  const kept = new WeakMap(), roots = new Set();      // text node -> its covers; every document or shadow root being watched
  // Chrome paints a selection above everything else, with letters of its own colour. Here it takes the colour below it, which is none on covered text.
  const CSS_COVER = `::highlight(${NAME}-wait){color:transparent!important;-webkit-text-fill-color:transparent!important;background-color:rgba(139,142,151,.28)!important;text-shadow:none!important;text-decoration:none!important}
    ::highlight(${NAME}){color:transparent!important;-webkit-text-fill-color:transparent!important;background-color:#8b8e97!important;text-shadow:none!important;text-decoration:none!important}
    ::selection{color:currentcolor!important;-webkit-text-fill-color:currentcolor!important;background-color:rgba(62,130,247,.42)!important;text-shadow:none!important}
    [${FLAG}]{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;background:#8b8e97!important;caret-color:#17181c!important}
    [${FLAG}]::selection,[${FLAG}] *::selection{color:transparent!important;-webkit-text-fill-color:transparent!important;background:#6f727b!important}`;

  function drop(node) { for (const r of kept.get(node) || []) { cover.delete(r); fog.delete(r); } kept.delete(node); }
  const keep = (node, set, a, b) => { const r = new StaticRange({ startContainer: node, startOffset: a, endContainer: node, endOffset: b }); set.add(r); kept.set(node, [...(kept.get(node) || []), r]); };

  /* ---- the optional AI. It reads one line at a time, on this computer, and answers a moment later ---- */
  const known = new Map(), waiting = new Map();       // line of text -> what it holds; line of text -> the places it stands
  let busy = false, round = 0, many = 6;               // lines in one go: more on a fast computer, fewer on a slow one
  const readable = text => conf.ai && text.length < 8000 && /\p{L}[\p{L}\p{M}]/u.test(text);
  const wanted = k => (k === 'phone' ? conf.phone : k === 'email' ? conf.email : k === 'number' ? conf.card : conf.person);
  const ready = nodes => nodes.every(n => n.isConnected);
  const onScreen = nodes => { const r = nodes[0].parentElement?.getBoundingClientRect(); return !!r && r.bottom > 0 && r.top < innerHeight && r.width > 0; };
  async function think() {
    if (busy) return; busy = true;
    const mine = round, call = m => chrome.runtime.sendMessage(m).catch(e => { if (/context invalidated/i.test(e.message)) throw e; });
    try {
      await null;                                     // let the whole page be read first
      while (on && mine === round && waiting.size) {
        const all = [...waiting].slice(0, 1500).map(([text, spots]) => [text, spots, spots.some(s => ready(s) && onScreen(s))]).sort((a, b) => b[2] - a[2]), pack = []; let size = 0;
        const idle = document.hidden;                 // a tab in the background only prepares what you will see first
        for (const x of all) { if (!x[1].some(ready)) { waiting.delete(x[0]); continue; } if ((idle && !x[2]) || pack.length && (pack.length >= many || size + x[0].length > many * 110)) break; pack.push(x); size += x[0].length; }
        if (!pack.length) { if (idle) break; continue; }
        const sent = performance.now(), got = await call({ to: 'ai', op: 'read', kind: conf.ai, texts: pack.map(x => x[0]) });
        if (mine !== round || !on) break;
        if (!got?.v) { await call({ type: 'ai-wake' }); await new Promise(r => setTimeout(r, got?.error ? 1500 : 150)); continue; }
        const took = performance.now() - sent; if (took > 500) many = Math.max(2, many >> 1); else if (took < 200) many = Math.min(24, many * 2);
        pack.forEach(([text, spots], i) => { known.set(text, got.v[i]); waiting.delete(text); for (const s of spots) if (ready(s) && s.map(n => n.data).join('') === text) put(s); }); name(true);
        while (known.size > 6000) known.delete(known.keys().next().value);
      }
    } catch { /* Sharh was updated or removed */ }
    busy = false; if (on && mine !== round && waiting.size) think();
  }
  globalThis.document?.addEventListener('visibilitychange', () => { if (on && waiting.size && !document.hidden) think(); });
  const names = () => { const s = new Set(); for (const [line, got] of known) for (const [a, b, k] of got) if (b - a > 2 && wanted(k)) s.add(line.slice(a, b)); return s; };
  /* ---- the name of the tab, where Gmail puts your address. It cannot be painted over, so it is written with dots and the true name is put back afterwards ---- */
  const DOTS = '•••\u2060•••';                        // with an invisible mark inside, so they are never mistaken for dots of the page's own
  let title = '', gone = [], puts = 0, since = 0, again = 0, stuck = false;
  const truth = t => { let i = 0; return gone.length ? t.replaceAll(DOTS, () => gone[i++] ?? DOTS) : t; };   // a page may build its next name from the covered one
  function name(anew) {
    if (window !== window.top || (document.title === title && !anew)) return;
    const real = truth(document.title), hits = find(real, conf); let hid = [];
    if (conf.ai) for (const n of names()) for (let i = real.indexOf(n); i >= 0; i = real.indexOf(n, i + 1)) hits.push([i, i + n.length]);
    const out = swap(real, allowed(real, hits), s => { hid.push(s); return DOTS; }), now = performance.now();
    if (now - since > 1000) { since = now; puts = 0; }
    stuck = out !== real && ++puts > 40;               // a page that insists on its own name would go round for ever: let it win, and try again later
    if (stuck) { clearTimeout(again); again = setTimeout(name, 1000, true); hid = []; }
    gone = hid; if (!stuck && out !== document.title) document.title = out;
    title = document.title;
  }
  function unname() { clearTimeout(again); const t = truth(document.title); if (t !== document.title) document.title = t; gone = []; title = ''; stuck = false; }
  /* What a line is, going by the page around it: the heading of its column, or the short text it sits next to. */
  let heads = new Map();                              // table -> what each column holds, worked out again for every round of reading
  const TABLE = 'table,[role=grid],[role=treegrid],[role=table]', CELL = 'td,[role=cell],[role=gridcell]';
  const brief = e => (e && e.childElementCount < 5 && e.textContent.length < 60 ? e.textContent : '');
  function columns(table) {
    let kinds = heads.get(table); if (kinds) return kinds;
    let cells = [...(table.tagName === 'TABLE' ? (table.tHead?.rows[table.tHead.rows.length - 1] || table.rows[0])?.cells || [] : table.querySelectorAll('[role=columnheader]'))];
    const texts = cells.map(c => brief(c).trim()), all = texts.map(labelled);
    if (!cells.some(c => c.tagName === 'TH' || c.getAttribute('role') === 'columnheader') && all.filter(Boolean).length < 2) cells = [];
    const people = all.some((k, i) => k && !GENERIC.test(texts[i]));     // "Name" alone may be a list of files or products
    kinds = []; cells.forEach((c, i) => { for (let n = c.colSpan || 1; n--;) kinds.push(people || !GENERIC.test(texts[i]) ? all[i] : undefined); });
    kinds.head = cells[0]?.parentElement; heads.set(table, kinds);
    return kinds;
  }
  function kindOf(e) {
    if (e.closest?.('th,thead,[role=columnheader]')) return;
    const cell = e.closest?.(CELL), table = cell?.closest(TABLE);
    if (table) {
      const kinds = columns(table), row = cell.parentElement; if (row === kinds.head) return;
      const at = cell.cellIndex ?? (cell.ariaColIndex ? cell.ariaColIndex - 1 : [...row.children].indexOf(cell));
      return kinds[at] || (cell.previousElementSibling && (cell.previousElementSibling.tagName === 'TH' || row.childElementCount === 2) ? labelled(brief(cell.previousElementSibling)) : undefined);
    }
    for (let i = 0; i < 3 && e?.parentElement; i++, e = e.parentElement) {
      const before = e.previousElementSibling; if (!before) { if (e.nextElementSibling) return; continue; }
      return e.tagName === 'DD' || e.parentElement.childElementCount === 2 ? labelled(brief(before)) : undefined;
    }
  }
  const wants = k => (k === 'number' ? conf.phone || conf.card : k && conf.person);
  function put(nodes) {                               // text nodes that read as one line
    const text = nodes.map(n => n.data).join('');
    for (const n of nodes) drop(n);
    if (!text.trim()) return;
    let hits = find(text, conf), unsure = false;
    if (readable(text)) { const got = known.get(text); if (got) { for (const [a, b, k] of got) if (wanted(k)) hits.push([a, b]); } else { waiting.set(text, [...(waiting.get(text) || []).filter(s => ready(s) && s[0] !== nodes[0]), nodes]); unsure = conf.strict; think(); } }
    const whole = (a, s) => hits.push([a + s.length - s.trimStart().length, a + s.trimEnd().length]);
    if (text.length < 300) {
      const kind = kindOf(lineOf(nodes[0])); if (wants(kind) && isValue(kind, text)) whole(0, text);
      const parts = nodes.filter(n => n.data.trim());   // <b>Name</b> Mona Salem
      if (parts.length === 2) { const k = labelled(parts[0].data); if (wants(k) && isValue(k, parts[1].data)) whole(nodes.slice(0, nodes.indexOf(parts[1])).reduce((s, n) => s + n.length, 0), parts[1].data); }
    }
    // A label can touch its value ("API key" + "sk_live…"), so each piece is also read by itself.
    if (nodes.length > 1) { let at = 0; for (const n of nodes) { for (const [a, b] of find(n.data, conf)) hits.push([a + at, b + at]); at += n.length; } }
    if (unsure) for (const n of nodes) if (n.length) keep(n, fog, 0, n.length);
    hits = allowed(text, hits); if (!hits.length) return;
    hits = joined(hits);
    let pos = 0;
    for (const n of nodes) {
      for (const [a, b] of hits) { const x = Math.max(a - pos, 0), y = Math.min(b - pos, n.length); if (x < y) keep(n, cover, x, y); }
      pos += n.length;
    }
  }
  const lineOf = n => { let e = n.parentElement; while (e && INLINE.has(e.tagName) && e.parentElement) e = e.parentElement; return e || n.parentNode; };
  // The one line around a piece of text. A counter beside a long list must not make the whole list be read again.
  function line(n) {
    const box = lineOf(n), w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, sees), out = [n];
    for (const step of ['previousNode', 'nextNode']) {
      w.currentNode = n;
      for (let x = w[step](); x && x !== box; x = w[step]()) { if (x.nodeType === 1) { if (x.tagName === 'BR') break; continue; } if (lineOf(x) !== box) break; if (step === 'nextNode') out.push(x); else out.unshift(x); }
    }
    put(out); return out;
  }
  const ours = e => e?.closest?.('[data-sharh]');
  // Read everything under a node, one line of text at a time.
  function scan(root) { heads = new Map(); read(root); }
  const sees = n => (n.nodeType === 1 && (SKIP.has(n.tagName) || n.dataset?.sharh) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT);
  function read(root) {
    if (root.nodeType === 3) { root = lineOf(root); if (!root) return; }
    if (root.nodeType === 1 && (SKIP.has(root.tagName) || ours(root))) return;
    if (root.nodeType === 1 && INLINE.has(root.tagName)) root = lineOf(root.firstChild || root) || root;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, sees);
    let box = null, nodes = [];
    const flush = () => { if (nodes.length) put(nodes); nodes = []; };
    if (root.nodeType === 1) { field(root); if (HOSTS.has(root.tagName) || root.tagName.includes('-')) { const s = shadow(root); if (s) attach(s); } }
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (n.nodeType === 1) { field(n); if (n.tagName === 'BR') flush(); const own = n.tagName.includes('-'); if (own || HOSTS.has(n.tagName)) { const s = shadow(n); if (s) attach(s); else if (own || (!n.firstChild && late.size < 300)) { late.set(n, lateAt = performance.now()); frame ||= requestAnimationFrame(look); } } continue; }
      const l = lineOf(n); if (l !== box) { flush(); box = l; }
      nodes.push(n);
    }
    flush();
  }
  function shadow(e) { try { return e.shadowRoot || globalThis.chrome?.dom?.openOrClosedShadowRoot?.(e); } catch { return null; } }
  // A component's own script can arrive after its tag, and an empty plain tag can be filled the same way. For a few seconds this looks before every frame, so the text is not drawn uncovered.
  const late = new Map(); let lateAt = 0, frame = 0;
  function look() {
    frame = 0; if (!on) return;
    const now = performance.now();
    for (const [n, at] of late) { const s = n.isConnected && shadow(n); if (s) attach(s); if (s || !n.isConnected || (now - at > 2000 && !n.tagName.includes('-'))) late.delete(n); }
    if (late.size && now - lateAt < 5000) frame = requestAnimationFrame(look);
  }
  // Boxes you type in have no text to paint over, so the whole box is covered.
  function field(e) {
    if (!/^(INPUT|TEXTAREA)$/.test(e.tagName) || ours(e)) return;
    if (/^(checkbox|radio|button|submit|reset|range|color|file|image|hidden)$/.test(e.type)) return;
    const names = `${e.name} ${e.id} ${e.autocomplete}`, was = e.getAttribute(FLAG);
    const hide = (conf.secret && (e.type === 'password' || was === 'lock' || LOCKED.test(names))) ? 'lock' : (conf.email && e.type === 'email') || (conf.phone && e.type === 'tel') || (conf.person && e.value.trim() && e.type !== 'search' && ABOUT.test(names)) || find(e.value, conf).length ? 'text' : null;
    if (hide !== was) hide ? e.setAttribute(FLAG, hide) : e.removeAttribute(FLAG);
  }
  function attach(root) {
    if (roots.has(root)) return;
    roots.add(root);
    dress(root);
    watch.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['type'] });
    root.addEventListener('input', typed, true);
    scan(root === document ? document.documentElement || document : root);
  }
  const typed = e => { const t = e.composedPath()[0]; if (t?.tagName) field(t); };
  // Runs after a change and before the browser draws it, which is why new text does not flash.
  function seen(list) {
    const lines = new Set(), bits = new Set(); name(); dress(document);
    // Text, or a <span> with nothing but text in it: one line is enough. Anything richer is read as a whole.
    const small = (n, gone) => { if (n.tagName === 'SPAN') { const s = shadow(n); if (s) attach(s); } const t = n.nodeType === 3 ? n : !n.childElementCount && [...n.childNodes].find(c => c.nodeType === 3); if (t) bits.add(t); else if (n.childElementCount || gone) lines.add(lineOf(n)); };
    for (const m of list) {
      if (m.type === 'attributes') { if (m.target.type === 'text' && m.target.getAttribute(FLAG) !== 'lock' && conf.secret && LOCKED.test(m.target.autocomplete)) m.target.setAttribute(FLAG, 'lock'); field(m.target); continue; }
      if (m.type === 'characterData') { small(m.target); continue; }
      for (const n of m.addedNodes) if (n.nodeType === 1 && !INLINE.has(n.tagName)) lines.add(n); else if (n.nodeType === 1 || n.nodeType === 3) small(n);
      if (m.removedNodes.length && m.target.nodeType === 1 && INLINE.has(m.target.tagName)) small(m.target, true);
      // What stood before and after can have become one line, or two.
      for (const n of [m.previousSibling, m.nextSibling]) { const t = n?.nodeType === 3 ? n : n?.nodeType === 1 && INLINE.has(n.tagName) && document.createTreeWalker(n, NodeFilter.SHOW_TEXT).nextNode(); if (t) bits.add(t); }
    }
    for (const l of lines) if (l?.isConnected && ![...ups(l)].some(u => lines.has(u))) scan(l);
    if (!bits.size) return;
    heads = new Map(); const done = new Set();
    for (const n of bits) { if (!n.isConnected || done.has(n)) continue; const box = lineOf(n); if (ours(box) || box.closest?.('script,style,noscript,template,textarea,title') || lines.has(box) || [...ups(box)].some(u => lines.has(u))) continue; for (const x of line(n)) done.add(x); }
  }
  function* ups(e) { for (e = e.parentNode; e; e = e.parentNode) yield e; }
  const dress = root => { if (!root.adoptedStyleSheets.includes(sheet)) root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet]; };   // a page can replace the whole list of styles
  function sweep() {                                  // values set by a script make no event, and old covers need clearing out
    if (late.size) { cancelAnimationFrame(frame); look(); }
    for (const root of roots) { if (root !== document && !root.host?.isConnected) { roots.delete(root); continue; } dress(root); for (const e of root.querySelectorAll('input,textarea')) field(e); }
    for (const set of [cover, fog]) for (const r of set) if (!r.startContainer.isConnected) set.delete(r);
    if (CSS.highlights.get(NAME) !== cover) CSS.highlights.set(NAME, cover); if (CSS.highlights.get(NAME + '-wait') !== fog) CSS.highlights.set(NAME + '-wait', fog);
  }
  function stop(more) {
    if (!on) return; on = false; if (!more) unname(); round++; waiting.clear();
    watch.disconnect(); clearInterval(poll); CSS.highlights.delete(NAME); CSS.highlights.delete(NAME + '-wait');
    for (const root of roots) { root.adoptedStyleSheets = root.adoptedStyleSheets.filter(s => s !== sheet); root.removeEventListener('input', typed, true); for (const e of root.querySelectorAll(`[${FLAG}]`)) e.removeAttribute(FLAG); }
    for (const set of [cover, fog]) for (const r of set) kept.delete(r.startContainer);
    roots.clear(); late.clear();
  }
  function set(settings) {
    const g = settings.guard, sig = JSON.stringify([...KINDS, 'words', 'allow', 'ai', 'strict'].map(k => g[k] || '')); if (on && g.on && sig === conf.sig) return;
    const go = g.on && !!globalThis.CSS?.highlights; stop(go);
    if (!go) return;
    on = true; conf = { ...g, sig }; words(g.words);
    fine = g.allow ? new Set(g.allow.split('\n').map(x => same(x).toLowerCase().trim()).filter(Boolean)) : null;
    cover = new Highlight(); cover.priority = 1000; CSS.highlights.set(NAME, cover); fog = new Highlight(); fog.priority = 999; CSS.highlights.set(NAME + '-wait', fog);
    sheet = new CSSStyleSheet(); sheet.replaceSync(CSS_COVER);
    watch = new MutationObserver(seen); attach(document); name(true); poll = setInterval(sweep, 250);
  }
  const count = () => { if (!on) return 0; let n = 0, last = null; for (const r of cover) { if (r.startContainer.isConnected && (r.startOffset > 0 || lineOf(r.startContainer) !== last)) n++; last = lineOf(r.startContainer); } for (const root of roots) n += root.querySelectorAll(`[${FLAG}]`).length; return n; };
  // The covered words at a place in the text, so one can be shown again.
  const at = (node, spot) => { const r = on && (kept.get(node) || []).find(k => cover.has(k) && spot >= k.startOffset && spot <= k.endOffset); return r ? node.data.slice(r.startOffset, r.endOffset) : ''; };
  // Text to give away, such as the AI request: also without the names already found on this page.
  const clean = text => redact(on && conf.ai ? [...names()].sort((a, b) => b.length - a.length).reduce((t, n) => t.split(n).join('[hidden]'), text) : text);
  return { set, stop: () => stop(), sweep: () => { if (on) sweep(); }, count, find, redact, clean, at, words, isValue, labelled, KINDS, get on() { return on; }, get waiting() { return waiting.size; }, get stuck() { return on && stuck; } };
})();
