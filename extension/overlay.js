// Sharh overlay: annotate, focus, blur, zoom and present on top of any page.
// Runs as an injected content script on websites, and as a normal script on stage.html.
(() => {
  const auto = globalThis.__sharhAuto; globalThis.__sharhAuto = false;   // set when Sharh reopens itself, not the user
  if (globalThis.__sharh) { if (!auto || !globalThis.__sharh.open) globalThis.__sharh.toggle(); return; }
  if (document.contentType === 'application/pdf') { chrome.runtime.sendMessage({ type: 'pdf', title: document.title }); return; }
  for (const old of document.querySelectorAll('[data-sharh]')) old.remove();   // left behind by an older version
  const T = Sharh.t, send = msg => { try { return chrome.runtime.sendMessage(msg).catch(() => null); } catch { return Promise.resolve(null); } };

  /* ------------------------------------------------------------------ helpers */
  const NS = 'http://www.w3.org/2000/svg';
  const h = (tag, props = {}, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k === 'class') e.className = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k in e && k !== 'list') e[k] = v;
      else e.setAttribute(k, v);
    }
    e.append(...kids.filter(Boolean));
    return e;
  };
  const s = (tag, attrs = {}, ...kids) => {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    e.append(...kids);
    return e;
  };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const spring = t => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);   // goes a little past, then settles
  const uid = () => Math.random().toString(36).slice(2, 9);
  const R = r => ({ x: r.x, y: r.y, w: r.width, h: r.height });
  const grow = (r, p) => ({ x: r.x - p, y: r.y - p, w: r.w + p * 2, h: r.h + p * 2 });
  const vw = () => document.documentElement.clientWidth || innerWidth;
  const vh = () => innerHeight;

  const ICONS = {
    cursor: 'M5 3l14 8-6 2-3 6z',
    focus: 'M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M9 9h6v6H9z',
    highlight: 'M4 20h16M7 15l8.5-8.5a2.1 2.1 0 0 1 3 3L10 18H7z',
    blur: 'M3 3l18 18M10.6 6.2A9.5 9.5 0 0 1 12 6c5 0 8.5 4 9.5 6-.4.8-1.200 2-2.500 3.200M6.500 7.700C4.400 9 3 11 2.500 12c1 2 4.500 6 9.500 6 1.600 0 3-.4 4.200-1',
    zoom: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l4.500 4.500M8 11h6M11 8v6',
    box: 'M5 6h14a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z',
    arrow: 'M4 19C7 11 12 8 19 8M14 4l5 4-4 5',
    pen: 'M3 17c3-7 6-10 8-9s-3 8-1 9 4-6 6-6 0 5 5 4',
    text: 'M5 7V5h14v2M12 5v14M9 19h6',
    reset: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
    undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',
    redo: 'M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3',
    edit: 'M12 3v18M3 12h18M9.500 5.500L12 3l2.500 2.500M9.500 18.500L12 21l2.500-2.500M5.500 9.500L3 12l2.500 2.500M18.500 9.500L21 12l-2.500 2.500', sparkle: 'M11 4l1.800 5.200L18 11l-5.200 1.800L11 18l-1.800-5.200L4 11l5.200-1.800zM18.500 15.500v5M16 18h5', pictures: 'M4 7h12v12H4zM8 4h12v12M4 16l4-4 3 3 2-2 3 3',
    guard: 'M12 3l7.500 3v5.500c0 4.500-3 7.800-7.500 9.500-4.500-1.700-7.500-5-7.500-9.500V6zM8.500 12h7',
    list: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
    sliders: 'M4 8h9M17 8h3M4 16h3M11 16h9M15 6v4M9 14v4',
    stage: 'M4 5h16v11H4zM8 20h8M12 8v5M9.500 10.500h5',
    play: 'M7 4.500v15l12-7.500z',
    close: 'M6 6l12 12M18 6L6 18',
    trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
    up: 'M6 14l6-6 6 6', down: 'M6 10l6 6 6-6',
    camera: 'M4 8h3l1.500-2.500h7L17 8h3v11H4zM12 10a3.300 3.300 0 1 0 0 6.600 3.300 3.300 0 0 0 0-6.600z',
    save: 'M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z', check: 'M5 12.500l4.500 4.500L19 7.500', plus: 'M12 5v14M5 12h14',
    book: 'M12 6.500C10 5 7 4.500 4 5v13c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500zM12 6.500v13',
    note: 'M5 4h14v11l-5 5H5zM14 20v-5h5M8.500 8.500h7M8.500 12h4', library: 'M4 5h7v6H4zM13 5h7v6h-7zM4 13h7v6H4zM13 13h7v6h-7z',
    ice: 'M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500L12 7l2.500-2.500M9.500 19.500L12 17l2.500 2.500',
    shrink: 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5',
    link: 'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1',
  };
  const icon = name => s('svg', { viewBox: '0 0 24 24', class: 'i', 'aria-hidden': 'true' }, s('path', { d: ICONS[name] }));

  const { COLORS, LOOKS } = Sharh;
  const TOOLS = [['cursor', 'KeyV', 'V'], ['edit', 'KeyE', 'E'], ['focus', 'KeyF', 'F'], ['highlight', 'KeyH', 'H'], ['blur', 'KeyB', 'B'], ['zoom', 'KeyZ', 'Z'],
    ['box', 'KeyR', 'R'], ['arrow', 'KeyA', 'A'], ['pen', 'KeyP', 'P'], ['text', 'KeyT', 'T']];
  const PICK = new Set(['focus', 'blur', 'zoom', 'box']);
  const BASE = { focus: 520, zoom: 750, highlight: 550, box: 500, arrow: 480, pen: 700, text: 300, blur: 480, reset: 1 };
  const PACE = { calm: 1.7, smooth: 1, lively: 1.05 };
  const dur = type => BASE[type] * PACE[settings.anim];
  const ease = t => (settings.anim === 'lively' ? spring(t) : easeOut(t));

  /* -------------------------------------------------------------------- state */
  let open = false, presenting = false, cursor = 0;
  let marks = [], history = [], future = [], sel = null, over = null, spot = null, shooting = false, tool = 'cursor', panelOpen = false, pop = null, barHidden = false, live = false;
  let view = { focus: null, zoom: null, free: false };   // edit mode only; derived from steps when presenting
  let settings = Sharh.merge(), inRun = false, warned = false, seeking = false, bare = false, projects = [];
  let ice = null, icing = false;                    // the picture on top while the page is frozen
  let pageKey = null, stageKey = null, loadSeq = 0;
  const rt = new Map();                             // mark id -> runtime (dom, animation, resolved nodes)
  const hooks = { present: null, end: null, state: null, side: null, shoot: null };
  let gutter = 0, atRight = false;                  // px at one side the overlay leaves alone (the Stage's list, the lessons)
  const gap = () => (presenting ? 0 : gutter), inset = () => (atRight ? 0 : gap());
  const cam = { s: 1, x: 0, y: 0, from: null, to: null, t0: 0, on: false };
  const hole = { from: null, cur: null, id: null, t0: 0, a: 0, aFrom: 0 };

  /* --------------------------------------------------------------------- DOM */
  const CSS_UI = `
  :host{--ink:#17181c;--line:#2d2f36;--text:#f3f3f1;--mute:#a3a6ae;--mark:#ffd92e}
  *{box-sizing:border-box}
  .full{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible}
  .catcher{position:absolute;inset:0;pointer-events:none;touch-action:none}
  .catcher.on{pointer-events:auto;cursor:crosshair}
  .focus{position:absolute;inset:0;opacity:0;visibility:hidden}
  .patch{position:absolute;left:0;top:0;border-radius:8px;pointer-events:none}
  .hover{position:absolute;left:0;top:0;border:2px solid var(--mark);border-radius:8px;box-shadow:0 0 0 1px rgba(0,0,0,.45),inset 0 0 0 1px rgba(0,0,0,.25);display:none}
  .hl{position:absolute;left:0;top:0;border-radius:3px 6px 4px 7px}
  .label{position:absolute;left:0;top:0;transform-origin:0 0;font:600 22px/1.35 "Segoe UI",Tahoma,system-ui,sans-serif;padding:6px 14px 8px;border-radius:10px;color:#17181c;max-width:520px;width:max-content;white-space:pre-wrap;outline:none;pointer-events:none}
  .label.edit{pointer-events:auto;min-width:60px;box-shadow:0 0 0 3px rgba(23,24,28,.35);cursor:text}
  .ui{font:13px/1.4 "Segoe UI",Tahoma,system-ui,sans-serif;color:var(--text)}
  .ui[hidden],.ui [hidden]{display:none!important}
  .ui{cursor:default}
  .ptr{position:absolute;left:0;top:0;display:none;pointer-events:none}
  .ptr svg{position:absolute;left:0;top:0;overflow:visible;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))}
  .ptr i{position:absolute;left:0;top:0;border-radius:50%}
  .ring{position:absolute;left:0;top:0}
  .tag{position:absolute;left:0;top:0;display:none;padding:3px 9px 4px;border-radius:7px;background:var(--ink);box-shadow:0 0 0 1px rgba(255,255,255,.5),0 3px 10px rgba(0,0,0,.35);font-weight:600;white-space:nowrap;width:max-content}
  .quiet{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
  .sel{position:absolute;left:0;top:0;display:none;border:1.5px dashed #2f7bff;border-radius:6px;box-shadow:0 0 0 1px rgba(255,255,255,.85),inset 0 0 0 1px rgba(255,255,255,.85)}
  .knob{position:absolute;left:0;top:0;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;background:#fff;border:3px solid #2f7bff;box-shadow:0 0 0 1px #fff,0 1px 4px 1px rgba(0,0,0,.5);display:none}
  .mini{left:0;top:0;display:flex;flex-wrap:wrap;align-items:center;padding:3px 5px;border-radius:12px;width:max-content}
  .mini .t{width:36px;height:36px}.mini .c{height:36px}
  .mini b{padding-inline:8px 6px;font-weight:600;white-space:nowrap}
  .sign{position:absolute;right:22px;bottom:18px;font:600 17px/1.3 "Segoe UI",Tahoma,system-ui,sans-serif;color:#fff;background:rgba(23,24,28,.78);padding:6px 13px 7px;border-radius:9px;pointer-events:none;unicode-bidi:plaintext}
  .shield{position:absolute;left:0;top:0;display:none;pointer-events:auto}
  button{font:inherit;color:inherit;background:none;border:0;border-radius:9px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:0;position:relative}
  button:hover{background:#26282e}
  button:focus-visible,input:focus-visible{outline:2px solid var(--mark);outline-offset:1px}
  button,input[type=range],input[type=checkbox],input[type=color]{cursor:pointer}
  button:disabled{opacity:.35;cursor:default}
  .t{width:40px;height:44px;flex-direction:column;gap:1px}
  .t small{font-size:10px;line-height:1;color:var(--mute)}
  .bar.alt small{letter-spacing:-.2px}
  .t[aria-pressed=true]{background:var(--mark);color:#17181c}
  .t[aria-pressed=true] small{color:#17181c}
  .i{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}
  .c{width:26px;height:44px}
  .c i{width:16px;height:16px;border-radius:50%;display:block}
  .dots .c i{outline:1px solid #6d7079;outline-offset:-1px}
  .c[aria-pressed=true] i{box-shadow:0 0 0 2px var(--ink),0 0 0 4px var(--text)}
  .go{height:44px;padding:0 14px 0 10px;background:var(--text);color:#17181c;font-weight:600;margin-inline-start:4px}
  .go:hover{background:#fff}
  .go .i{fill:currentColor;stroke:none;width:16px;height:16px}
  .pop{position:absolute;background:var(--ink);border:1px solid var(--line);border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,.35);pointer-events:auto}
  .sheet{width:300px;padding:14px 16px;display:grid;grid-template-columns:minmax(0,1fr);gap:12px;overflow:auto}
  .sheet.wide{width:392px}
  .sheet.slim .looks{grid-template-columns:1fr 1fr}.sheet.slim .dots{flex-wrap:wrap}.sheet.slim .seg button{font-size:12px}
  .sheet label.s{display:grid;grid-template-columns:1fr auto;gap:4px}
  .sheet label.s input{grid-column:1/-1;width:100%;accent-color:var(--mark);margin:0}
  .sheet label.s span,.sheet p{color:var(--mute);font-variant-numeric:tabular-nums}
  .sheet p{margin:0;font-size:12px}
  .sheet label.k{display:flex;align-items:center;gap:9px;cursor:pointer}
  .sheet label.k input{flex:none;width:16px;height:16px;margin:0;accent-color:var(--mark)}
  .sheet label.k input[type=color]{width:26px;height:22px;padding:0;border:0;background:none;margin-inline-start:auto}
  .sheet hr{border:0;border-top:1px solid var(--line);margin:0 -16px;width:auto}
  .sheet h3{margin:0;font-size:13px;font-weight:600}
  .looks{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
  .looks button{flex-direction:column;gap:5px;height:66px;background:#212329;font-size:12px}
  .looks button:hover{background:#2b2d34}
  .looks .i{width:24px;height:24px}
  .looks button[aria-pressed=true],.seg button[aria-pressed=true]{background:var(--mark);color:#17181c}
  .t>span{display:flex}
  .looks kbd{position:absolute;top:4px;inset-inline-end:6px;font:10px "Segoe UI",sans-serif;opacity:.6}
  .motion{display:grid;gap:7px}
  .dots{display:flex;gap:2px}.dots .c{height:30px}
  .seg{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:4px;background:#212329;border-radius:9px;padding:3px}
  .seg button{height:28px;border-radius:7px}
  .list{display:grid;gap:2px;max-height:190px;overflow:auto;margin:0 -8px}
  .list button,.line{width:100%;justify-content:flex-start;min-height:36px;padding:6px 8px;text-align:start;gap:9px}
  .line{margin:0 -8px;width:calc(100% + 16px)}
  .list .i,.line .i{width:17px;height:17px;color:var(--mute)}
  .list button[aria-pressed=true] .i{color:var(--mark)}
  .list span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .sheet form{display:flex;gap:6px}
  .sheet input[type=text]{flex:1;min-width:0;font:inherit;color:inherit;background:#101114;border:1px solid var(--line);border-radius:9px;padding:7px 10px;cursor:text}
  .sheet form button{padding:0 12px;background:#2b2d34}
  .sheet textarea{width:100%;height:92px;resize:vertical;font:12px/1.45 "Segoe UI",Tahoma,sans-serif;color:inherit;background:#101114;border:1px solid var(--line);border-radius:9px;padding:8px 10px;cursor:text}
  .sheet textarea:focus-visible{outline:2px solid var(--mark);outline-offset:1px}
  .sheet .field{width:100%;flex:none}
  .sheet .do{height:36px;background:#2b2d34;font-weight:600}.sheet .do.main{background:var(--mark);color:#17181c}
  .sheet ::placeholder{color:var(--mute);opacity:1}
  .panel{width:320px;display:flex;flex-direction:column}
  .panel header{display:flex;align-items:center;justify-content:space-between;padding-block:12px 8px;padding-inline:16px 8px;font-weight:600;font-size:14px}
  .panel header button,.row button{width:28px;height:28px}
  .rows,.sheet,.list{overscroll-behavior:contain}
  .rows{overflow:auto;padding:0 8px;flex:1;min-height:0}
  .row{display:grid;grid-template-columns:22px 20px 1fr auto;align-items:center;gap:8px;padding-block:5px;padding-inline:8px 4px;border-radius:9px;cursor:pointer;min-height:38px}
  .row:hover,.row.over{background:#2b2e36}
  .row.over{box-shadow:inset 0 0 0 1.5px #8b8f99}
  .row.on{background:#1d3566;box-shadow:inset 0 0 0 1.5px #5b95ff}
  .row:focus-visible{outline:2px solid var(--mark);outline-offset:-2px}
  .row .n{color:var(--mute);font-variant-numeric:tabular-nums;text-align:end}
  .row .d{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .row .d span{unicode-bidi:isolate}.row .d b{font-weight:600}.row .d span{color:var(--mute)}
  .row .i{width:17px;height:17px}
  .row .acts{display:none}
  .row:hover .acts,.row:focus-within .acts{display:flex}
  .row .acts button:hover{background:#34373f}
  .row .acts button[aria-pressed=true]{color:var(--mark)}
  .row.miss{opacity:.5}
  .empty{padding:2px 8px 12px;color:var(--mute)}
  .panel footer{padding:8px;display:flex;flex-wrap:wrap;gap:4px;border-top:1px solid var(--line);margin-top:6px}
  .panel footer button{height:32px;padding:0 10px}
  .toast{position:absolute;left:50%;width:max-content;z-index:3;pointer-events:none;transform:translateX(-50%);background:var(--ink);border:1px solid var(--line);padding:8px 14px;border-radius:10px;opacity:0;visibility:hidden;transition:opacity .15s;display:flex;align-items:center;gap:12px}
  .toast button{pointer-events:auto;color:var(--mark);font-weight:600;padding:3px 9px;margin-block:-3px;margin-inline-end:-6px}
  .toast.on{opacity:1;visibility:visible}
  @media (prefers-reduced-motion:reduce){.toast{transition:none}}
  `;
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(CSS_UI + SharhDock.css);

  const mkHost = (name, z, extra) => {
    const e = document.createElement('div');
    e.dataset.sharh = name;
    const st = {
      all: 'initial', direction: 'ltr', display: 'block', position: 'fixed', inset: '0', width: '100%', height: '100%', 'max-width': 'none',
      'max-height': 'none', margin: '0', padding: '0', border: '0', background: 'transparent', overflow: 'visible',
      'pointer-events': 'none', 'z-index': z, ...extra,
    };
    for (const [k, v] of Object.entries(st)) e.style.setProperty(k, v, 'important');
    const root = e.attachShadow({ mode: 'open' });
    root.adoptedStyleSheets = [sheet];
    return [e, root];
  };
  // Highlighter ink multiplies with the page so text stays crisp; it needs its own host to blend.
  const [inkHost, inkRoot] = mkHost('ink', '2147483646', { 'mix-blend-mode': 'multiply' });
  const [topHost, topRoot] = mkHost('top', '2147483647');
  topHost.setAttribute('popover', 'manual');       // top layer: stays above fullscreen video

  const tint = h('div', { class: 'full' }), patches = h('div', { class: 'full' });
  const below = h('div', { class: 'full' }), above = h('div', { class: 'full' });
  const focusEl = h('div', { class: 'focus' }), hoverEl = h('div', { class: 'hover' }), catcher = h('div', { class: 'catcher' });
  const drafts = h('div', { class: 'full' }), shield = h('div', { class: 'shield' });
  const iceInk = h('div', { class: 'full' });          // highlighter ink, while the picture covers the usual place for it. It mixes with the picture only then: anything that mixes in here stops Hide and Focus from blurring the page
  const selEl = h('div', { class: 'sel' }), knobs = [0, 1, 2, 3].map(() => h('div', { class: 'knob' })), signEl = h('div', { class: 'sign' });
  const hints = SharhSelect.hints(h, s), quiet = h('div', { class: 'quiet', role: 'status' });

  /* ---------------------------------------------------------------- toolbar */
  const words = [];                                 // every translated piece, so the language can change on the spot
  const say = (el, fn) => { words.push(() => fn(el)); return el; };
  const word = key => say(h('span'), e => { e.textContent = T(key); });
  const btn = (cls, tipFn, onclick, ...kids) => say(h('button', { class: cls, type: 'button', onclick, onmousedown: e => e.preventDefault() }, ...kids),
    e => { const text = typeof tipFn === 'function' ? tipFn() : T(tipFn); e.dataset.tip = text; e.setAttribute('aria-label', text); });
  const noTip = b => { words.push(() => { if (b.querySelector('span')) { b.title = b.dataset.tip; b.removeAttribute('aria-label'); } delete b.dataset.tip; }); return b; };
  const keyed = (name, key) => () => `${T(name)} (${key})`;
  const toolBtns = Object.fromEntries(TOOLS.map(([id, , key]) => [id, btn('t', keyed('t_' + id, key), () => setTool(id), icon(id), h('small', {}, key))]));
  const iceBtn = btn('t', keyed('freeze', 'J'), () => freeze(), icon('ice'), h('small', {}, 'J'));
  const palette = () => [...COLORS, settings.custom];
  const dotBtn = (tipFn, get, onclick) => { const dot = h('i'), b = btn('c', tipFn, onclick, dot); b.paint = () => { dot.style.background = get(); }; return b; };
  const colorBtns = [0, 1, 2, 3, 4].map(i => dotBtn(keyed('c' + i, i + 1), () => palette()[i], () => setColor(palette()[i])));
  const undoBtn = btn('t', keyed('undo', 'Ctrl+Z'), () => undo(), icon('undo'));
  const redoBtn = btn('t', keyed('redo', 'Ctrl+Y'), () => redo(), icon('redo'));
  const wipeBtn = btn('t', keyed('clearPage', 'Shift+Delete'), () => clearAll(), icon('trash'));
  const aiBtn = btn('t', keyed('ai', 'I'), () => openPop('ai'), icon('sparkle'), h('small', {}, 'I'));
  const guardBtn = btn('t', keyed('guard', 'X'), () => openPop('guard'), icon('guard'), h('small', {}, 'X'));
  const lookBtn = btn('t', keyed('look', 'C'), () => openPop('cursor'), h('span'), h('small', {}, 'C'));
  const listBtn = btn('t', keyed('steps', 'S'), () => { panelOpen = !panelOpen; ui(); }, icon('list'), h('small', {}, 'S'));
  const setBtn = btn('t', 'settings', () => openPop('settings'), icon('sliders'));
  const camBtn = btn('t', keyed('grab', 'G'), () => grab(), icon('camera'), h('small', {}, 'G'));
  const saveBtn = btn('t', keyed('save', 'L'), () => openPop('save'), icon('save'), h('small', {}, 'L'));
  const goBtn = btn('go', 'presentTip', () => startPresent(), icon('play'), word('present'));
  const closeBtn = btn('t', keyed('close', 'Alt+S'), () => api.toggle(), icon('close'));
  const me = uid();                                 // so this tab knows its own changes when they come back from storage
  const shrinkBtn = btn('t', keyed('shrink', 'O'), () => dock.shrink(), icon('shrink'));
  const bar = say(h('div', { class: 'ui bar', role: 'toolbar' }), e => e.setAttribute('aria-label', T('tools')));
  const dock = SharhDock.make({ h, s, T, bar, shrinkBtn, area: () => ({ x: inset(), y: 0, w: (topHost.clientWidth || vw()) - gap(), h: topHost.clientHeight || vh() }), changed: () => ui(), clear: () => { hover = null; },
    groups: [Object.values(toolBtns), colorBtns, [undoBtn, redoBtn, wipeBtn], [listBtn, aiBtn, guardBtn, iceBtn, lookBtn, setBtn, camBtn, saveBtn], [goBtn, shrinkBtn, closeBtn]].map(g => h('div', { class: 'g' }, ...g)),
    save: d => { try { store?.set({ dock: { ...d, by: me } })?.catch(() => {}); } catch { /* extension was reloaded */ } }, tell: (text, loud) => { quiet.textContent = text; if (loud) toast(text); } });
  say(dock.grip, e => { e.dataset.tip = T('moveIt'); e.setAttribute('aria-label', T('moveIt')); });

  const set = (fn, redraw = true) => { fn(settings); saveSettings(); if (redraw) ui(); };
  const slider = (name, get, put, min, max, unit) => {
    const out = h('span'), title = h('b', { style: 'font-weight:400' });
    const input = h('input', { type: 'range', min, max, step: max > 100 ? 5 : 1, oninput: () => { put(+input.value); out.textContent = input.value + unit; saveSettings(); } });
    const el = h('label', { class: 's' }, title, out, input);
    el.sync = () => { title.textContent = T(typeof name === 'function' ? name() : name); input.value = get(); out.textContent = get() + unit; };
    return el;
  };
  const plain = (name, key, min, max, unit) => slider(name, () => settings[key], v => { settings[key] = v; }, min, max, unit);
  const check = (name, key) => {
    const input = h('input', { type: 'checkbox', onchange: () => set(x => { x[key] = input.checked; }) }), el = h('label', { class: 'k' }, input, word(name));
    el.sync = () => { input.checked = settings[key]; };
    return el;
  };
  const animSeg = h('div', { class: 'seg' }, ...Object.keys(PACE).map(a => { const b = h('button', { type: 'button', onclick: () => { set(x => { x.anim = a; }); replay(); } }, word('a_' + a)); b.dataset.a = a; return b; }));
  const customIn = h('input', { type: 'color', oninput: () => { const was = settings.color === settings.custom; set(x => { x.custom = customIn.value; if (was) x.color = x.custom; }); } });
  const setSync = [plain('blurAmt', 'blur', 0, 24, 'px'), plain('dimAmt', 'dim', 0, 85, '%'), plain('thick', 'thick', 50, 250, '%'), plain('labelSize', 'label', 60, 250, '%')], pressIn = check('pressure', 'pressure');
  const sideSeg = say(h('div', { class: 'seg', role: 'group', dir: 'ltr' }, ...SharhDock.SIDES.map(k => { const b = h('button', { type: 'button', onclick: () => dock.stand(k) }, word('side_' + k)); b.dataset.k = k; return b; })), e => e.setAttribute('aria-label', T('barSide')));
  const signIn = say(h('input', { type: 'text', class: 'field', maxLength: 40, dir: 'auto', autocomplete: 'off', oninput: () => { settings.sign = signIn.value; saveSettings(); } }), e => { e.placeholder = T('signPh'); e.setAttribute('aria-label', T('sign')); });
  const settingsEl = h('div', { class: 'ui pop sheet' }, h('h3', {}, word('anim')), animSeg, h('hr'), ...setSync, pressIn, h('label', { class: 'k' }, word('custom'), customIn), h('hr'), h('h3', {}, word('barSide')), sideSeg,
    h('hr'), h('h3', {}, word('sign')), signIn, h('hr'), h('button', { type: 'button', class: 'line', onclick: () => { set(x => { x.lang = Sharh.lang === 'ar' ? 'en' : 'ar'; }, false); speak(); } }, word('lang')));

  const lookNow = () => settings.looks[settings.look];
  const lookBtns = LOOKS.map((k, i) => { const b = h('button', { type: 'button', onclick: () => setLook(k) }, h('kbd', {}, String(i + 1)), word('k_' + k)); return b; });
  const curDots = ['#ffffff', '#17181c', ...COLORS].map((c, i) => dotBtn(['white', 'black', 'c0', 'c1', 'c2', 'c3'][i], () => c, () => set(() => { lookNow().color = c; })));
  curDots.forEach(b => { noTip(b); b.paint(); });
  const lookSync = [slider('size', () => lookNow()?.size ?? 100, v => { if (lookNow()) lookNow().size = v; }, 50, 400, '%'),
    slider(() => (['spot', 'line'].includes(settings.look) ? 'dark' : 'alpha'), () => lookNow()?.alpha ?? 100, v => { if (lookNow()) lookNow().alpha = v; }, 10, 100, '%')];
  const lookChecks = [check('clicks', 'clicks'), check('idle', 'idle')];
  const motionSeg = say(h('div', { class: 'seg', role: 'group', 'aria-describedby': 'motion-hint' }, ...['live', 'smooth'].map(m => { const b = h('button', { type: 'button', onclick: () => set(x => { x.motion = m; }) }, word('m_' + m)); b.dataset.m = m; return b; })), e => e.setAttribute('aria-label', T('motion')));
  const motionEl = h('div', { class: 'motion' }, h('h3', {}, word('motion')), motionSeg, h('p', { id: 'motion-hint' }));
  const dotsEl = h('div', { class: 'dots' }, ...curDots);
  const cursorEl = h('div', { class: 'ui pop sheet wide' }, h('div', { class: 'looks' }, ...lookBtns), ...lookSync, dotsEl, motionEl, h('hr'), ...lookChecks, say(h('p'), e => { e.textContent = T('lookHint'); }));

  const projList = h('div', { class: 'list' }), nameIn = say(h('input', { type: 'text', autocomplete: 'off', maxLength: 80 }), e => { e.placeholder = T('newProject'); e.setAttribute('aria-label', T('newProject')); });
  const shotBtn = h('button', { type: 'button', class: 'line', onclick: () => addShot() }, icon('camera'), word('shot'));
  const xBtn = h('button', { type: 'button', class: 'line', onclick: () => addX() }, icon('plus'), word('asX'));
  const saveEl = h('div', { class: 'ui pop sheet' }, h('h3', {}, word('saveTo')), projList,
    h('form', { onsubmit: e => { e.preventDefault(); const name = nameIn.value.trim(); if (name) { nameIn.value = ''; savePage({ name }); } } }, nameIn, h('button', { type: 'submit' }, word('add'))),
    h('hr'), xBtn, shotBtn, h('button', { type: 'button', class: 'line', onclick: () => { openPop(null); send({ type: 'library' }); } }, icon('library'), word('openLib')));

  // Any AI can plan the steps: copy a request, paste its answer. Nothing is sent from here.
  const goalIn = say(h('input', { type: 'text', class: 'field', maxLength: 300, dir: 'auto', autocomplete: 'off' }), e => { e.placeholder = T('aiGoal'); e.setAttribute('aria-label', T('aiGoal')); });
  const answerIn = say(h('textarea', { dir: 'auto', spellcheck: false }), e => { e.placeholder = T('aiPaste'); e.setAttribute('aria-label', T('aiPaste')); });
  const aiEl = h('div', { class: 'ui pop sheet wide' }, h('h3', {}, word('ai')), say(h('p'), e => { e.textContent = T('aiHow'); }), goalIn,
    h('button', { type: 'button', class: 'do', onclick: () => askAi() }, word('aiCopy')), h('hr'), answerIn, h('button', { type: 'button', class: 'do main', onclick: () => useAnswer() }, word('aiAdd')),
    say(h('p'), e => { e.textContent = T('aiPriv'); }));

  // On a site you chose to always hide, turning it off lasts only until Sharh closes there.
  let brain = null, shown = false;
  const siteHere = /^https?:$/.test(location.protocol) ? location.hostname : '', always = () => Sharh.always(settings.guard);
  const hiding = () => (always() ? !shown : settings.guard.on);
  const applyGuard = () => { if (stageKey) return; const was = SharhGuard.on; SharhGuard.set(Sharh.hiding(settings, brain, hiding())); if (was !== SharhGuard.on) badge(); };
  const show = v => { if (shown !== v && settings.guard.every) send({ type: 'show', on: v }); shown = v; };   // the parts embedded in this page follow
  const guardSet = fn => { melt(); fn(settings.guard); saveSettings(); applyGuard(); ui(); };
  const guardTurn = v => guardSet(g => { if (always()) show(!v); else g.on = v; });
  const guardChecks = ['on', 'email', 'phone', 'card', 'secret', 'person'].map(k => { const input = h('input', { type: 'checkbox', onchange: () => (k === 'on' ? guardTurn(input.checked) : guardSet(g => { g[k] = input.checked; })) }), el = h('label', { class: 'k' }, input, word(k === 'on' ? 'guardOn' : 'g_' + k)); el.sync = () => { input.checked = k === 'on' ? hiding() : settings.guard[k]; input.disabled = k !== 'on' && !hiding(); }; return el; });
  let guardT;
  const guardBox = key => say(h('textarea', { dir: 'auto', spellcheck: false, maxLength: 4000, oninput: e => { const v = e.target.value; clearTimeout(guardT); guardT = setTimeout(() => guardSet(g => { g[key] = v; }), 250); } }), e => { const t = T(key === 'words' ? 'guardWords' : 'guardAllow'); e.placeholder = t; e.setAttribute('aria-label', t); });
  const guardWords = guardBox('words'), guardAllow = guardBox('allow'), allowEl = h('div', { style: 'display:grid;gap:6px' }, say(h('p'), e => { e.textContent = T('guardAllow'); }), guardAllow);
  const siteIn = h('input', { type: 'checkbox', onchange: async () => {
    const on = siteIn.checked, got = await send({ type: 'site', host: siteHere, on });
    if (!got || got.no || got.error) { toast(T('siteNo', siteHere)); ui(); return; }
    settings.guard.sites = settings.guard.sites.filter(x => x !== siteHere).concat(on ? siteHere : []); SharhGuard.always = on; show(false); applyGuard(); ui(); toast(T(on ? 'siteOn' : 'siteOff', siteHere));
  } });
  const siteEl = h('label', { class: 'k' }, siteIn, say(h('span', { dir: 'auto' }), e => { e.textContent = T('guardSite', siteHere); }));
  const everyIn = h('input', { type: 'checkbox', onchange: async () => {
    const on = everyIn.checked, got = await send({ type: 'every', on, sites: settings.guard.sites });
    if (!got || got.no || got.error) { toast(T('everyNo')); ui(); return; }
    show(false); settings.guard.every = on; settings.guard.sites = got.sites; SharhGuard.always = always(); applyGuard(); ui(); toast(T(on ? 'everyOn' : 'everyOff'));
  } });
  const everyEl = h('label', { class: 'k' }, everyIn, word('every')), tabsBtn = h('button', { type: 'button', class: 'do', onclick: () => send({ type: 'tabs' }) }, word('tabs'));
  // The optional AI: nothing is downloaded until the button is pressed.
  const brainCheck = (key, name) => { const input = h('input', { type: 'checkbox', onchange: () => guardSet(g => { g[key] = input.checked; }) }), el = h('label', { class: 'k' }, input, word(name)); el.sync = () => { input.checked = settings.guard[key]; input.disabled = !hiding() || (key === 'strict' && !settings.guard.ai); }; return el; };
  const brainUse = brainCheck('ai', 'brainUse'), brainStrict = brainCheck('strict', 'brainStrict'), brainSay = h('p', { role: 'status' });
  const brainGet = h('button', { type: 'button', class: 'do', onclick: () => { brain = { state: 'loading', part: 0 }; ui(); send({ type: 'ai-get' }); } }, word('brainGet'));
  const brainStop = h('button', { type: 'button', class: 'do', onclick: () => { brain = null; ui(); send({ type: 'ai-stop' }); } }, word('brainStop'));
  const brainDrop = h('button', { type: 'button', class: 'line', onclick: () => { if (!brainSure) { brainSure = true; ui(); setTimeout(() => { brainSure = false; ui(); }, 4000); return; } brainSure = false; brain = null; applyGuard(); ui(); send({ type: 'ai-drop' }); } }, icon('trash'), h('span'));
  let brainSure = false;
  function drawBrain() {
    brainDrop.lastChild.textContent = T(brainSure ? 'brainSure' : 'brainDrop');
    const st = brain?.state, have = st === 'ready', busy = st === 'loading';
    brainGet.hidden = have || busy; brainStop.hidden = !busy; brainUse.hidden = brainStrict.hidden = brainDrop.hidden = !have; brainUse.sync(); brainStrict.sync();
    brainSay.textContent = busy ? (brain.part >= 0.995 ? T('brainSet') : T('brainLoad', Math.floor((brain.part || 0) * 100)))
      : have ? (settings.guard.ai && hiding() && SharhGuard.waiting ? T('brainWait', SharhGuard.waiting) : brain.kind === 'cpu' ? T('brainSlow') : '') : brain?.why ? T(['old', 'net', 'bad', 'space'].includes(brain.why) ? 'brain_' + brain.why : 'brain_other') : T('brainWhat');
    brainSay.hidden = !brainSay.textContent;
  }
  const guardNow = h('p', { role: 'status', style: 'color:var(--text)' });
  const guardEl = h('div', { class: 'ui pop sheet' }, h('h3', {}, word('guard')), guardChecks[0], h('hr'), ...guardChecks.slice(1), guardNow, h('hr'), everyEl, say(h('p'), e => { e.textContent = T('everyWhat'); }), ...(siteHere ? [siteEl] : []), tabsBtn, h('hr'), h('h3', {}, word('brain')), brainUse, brainStrict, brainSay, brainGet, brainStop, brainDrop,
    h('hr'), guardWords, say(h('p'), e => { e.textContent = T('guardPick'); }), allowEl, h('hr'), say(h('p'), e => { e.textContent = T('guardHint'); }), h('button', { type: 'button', class: 'do', onclick: () => send({ type: 'limits', at: '#hiding' }) }, word('limits')));
  const guardFlip = () => { guardTurn(!hiding()); toast(T(hiding() ? 'guardYes' : 'guardNo')); };
  // Shift + X: the selected words, or the one under the pointer, are hidden everywhere. On something covered, they show again, but never while presenting.
  function guardWord() {
    const chosen = getSelection(), at = chosen.isCollapsed ? lastPointer.in && nearText(lastPointer.x, lastPointer.y) : { node: chosen.anchorNode, off: Math.min(chosen.anchorOffset, chosen.focusNode === chosen.anchorNode ? chosen.focusOffset : 1e9) };
    let text = chosen.toString().trim(); const covered = at?.node?.nodeType === 3 ? SharhGuard.at(at.node, at.off + (text ? 1 : 0)) : '';
    if (covered && !presenting && (!text || covered.includes(text) || text.includes(covered))) {
      const was = { words: settings.guard.words, allow: settings.guard.allow }, w = covered.trim(), same = x => x.trim().toLowerCase() === w.toLowerCase();
      guardSet(g => { if (g.words.split('\n').some(same)) g.words = g.words.split('\n').filter(x => !same(x)).join('\n'); else g.allow = [...g.allow.split('\n').filter(Boolean), w].join('\n'); });
      chosen.empty(); toast(T('wordShown', desk.linked ? '…' : w.length > 40 ? w.slice(0, 40) + '…' : w), T('undo'), () => guardSet(g => Object.assign(g, was))); return;
    }
    if (!text && at) { const s = at.node.data, on = i => i >= 0 && i < s.length && /[\p{L}\p{M}\p{N}@._+-]/u.test(s[i]); let a = at.off, b = at.off; while (on(a - 1)) a--; while (on(b)) b++; text = s.slice(a, b).replace(/^[._+-]+|[._+-]+$/g, ''); }
    const list = text.split(/\s*\n\s*/).map(x => x.trim()).filter(x => x.length > 1 && x.length < 121).slice(0, 20);
    if (!list.length) { toast(T('wordNone')); return; }
    const was = settings.guard.words, wasOn = hiding(); if (!wasOn) { if (always()) show(false); else settings.guard.on = true; }
    guardSet(g => { g.words = [...new Set([...g.words.split('\n').filter(Boolean), ...list])].join('\n'); g.allow = g.allow.split('\n').filter(x => !list.includes(x.trim())).join('\n'); });
    chosen.empty(); toast(T('wordHid'), T('undo'), () => { guardSet(g => { g.words = was; }); if (!wasOn) guardTurn(false); });
  }

  const miniDots = [0, 1, 2, 3, 4].map(i => noTip(dotBtn('c' + i, () => palette()[i], () => recolor(palette()[i]))));
  const wordsBtn = btn('t', keyed('editText', 'F2'), () => { const m = marks.find(k => k.id === sel); if (m) rewrite(m); }, icon('text'));
  const miniName = h('b'), binBtn = btn('t', keyed('del', 'Delete'), () => { const m = marks.find(k => k.id === sel); if (m) del(m); }, icon('trash'));
  const miniEl = h('div', { class: 'ui pop mini' }, miniName, ...miniDots, wordsBtn, binBtn);

  const rowsEl = h('div', { class: 'rows' });
  const clearBtn = noTip(btn('', 'clearTip', () => clearAll(), icon('trash'), word('clear')));
  const picsBtn = noTip(btn('', 'picsTip', () => pictures(), icon('pictures'), word('pics')));
  const guideBtn = noTip(btn('', 'guideTip', () => send({ type: 'guide-menu' }), icon('book'), word('guideB')));
  const panelEl = h('aside', { class: 'ui pop panel' },
    h('header', {}, word('steps'), noTip(btn('', 'close', () => { panelOpen = false; ui(); }, icon('close')))),
    rowsEl,
    h('footer', {}, noTip(btn('', 'fullTip', () => addReset(), icon('reset'), word('fullStep'))), noTip(btn('', 'notesTip', () => send({ type: 'notes' }), icon('note'), word('notes'))), picsBtn, guideBtn, clearBtn));
  const toastEl = h('div', { class: 'ui toast', role: 'status' });
  const cur = SharhCursor({ h, s, settings: () => settings, inset: () => inset(), lineAt: (x, y) => lineAt(x, y), zoom: () => send({ type: 'zoom' }).then(r => r?.zoom), active: () => open && !bare && (presenting || tool === 'cursor') && !live });
  topRoot.append(iceInk, tint, patches, below, focusEl, above, drafts, signEl, hoverEl, hints.layer, selEl, ...knobs, shield, cur.layers[0], catcher, cur.layers[1], quiet, hints.tag, miniEl, settingsEl, cursorEl, saveEl, aiEl, guardEl, panelEl, toastEl, dock.land, bar, dock.puck, dock.tip, cur.layers[2]); dock.listen(topRoot);
  const UI = [bar, settingsEl, cursorEl, saveEl, aiEl, guardEl, panelEl, miniEl, dock.puck];
  const guests = [];                                // a sheet lent to another part of Sharh: [element, name] (guide-page.js)
  const onUi = e => { const path = e.composedPath(); return path.includes(toastEl) || UI.some(u => path.includes(u)); };
  function speak() {
    Sharh.pickLang(settings);
    for (const u of [...UI, toastEl, hints.tag]) u.dir = Sharh.lang === 'ar' ? 'rtl' : 'ltr';
    words.forEach(f => f()); ui(); publish();
  }

  let toastT, offered = false;                       // offered: the toast can undo the last change, so it goes when that is no longer the last
  const toast = (msg, label, fn) => {
    const away = desk.toast(msg, label, fn); if (presenting || bare) return;     // the second window shows it too, or only there
    offered = fn === undo; if (away) return;
    toastEl.replaceChildren(h('span', {}, msg)); toastEl.classList.add('on');
    if (label) toastEl.append(h('button', { type: 'button', onclick: e => { toastEl.classList.remove('on'); e.currentTarget.blur(); fn(); } }, label));
    clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), label ? 8000 : Math.max(2600, msg.length * 55));
  };

  const sheets = () => [[settingsEl, 'settings'], [cursorEl, 'cursor'], [saveEl, 'save'], [aiEl, 'ai'], [guardEl, 'guard'], ...guests];
  let ready = false;                                 // nothing is shown before its place is known
  function ui() {
    catcher.style.left = inset() + 'px'; catcher.style.right = gap() - inset() + 'px';
    if (desk.away) { pop = null; panelOpen = false; toastEl.classList.remove('on'); }
    const vis = open && ready && !presenting && !barHidden && !bare && !desk.away;
    bar.hidden = !vis || dock.small; dock.puck.hidden = !vis || !dock.small;
    panelEl.hidden = !(vis && panelOpen);
    for (const [el, id] of sheets()) el.hidden = !(vis && pop === id);
    for (const b of sideSeg.children) b.setAttribute('aria-pressed', b.dataset.k === dock.side);
    for (const [id, b] of Object.entries(toolBtns)) b.setAttribute('aria-pressed', id === tool && !live);
    listBtn.setAttribute('aria-pressed', panelOpen);
    setBtn.setAttribute('aria-pressed', pop === 'settings'); saveBtn.setAttribute('aria-pressed', pop === 'save');
    lookBtn.setAttribute('aria-pressed', pop === 'cursor'); lookBtn.firstChild.replaceChildren(cur.icon(settings.look));
    colorBtns.forEach((b, i) => { b.paint(); b.setAttribute('aria-pressed', palette()[i] === settings.color); });
    customIn.value = settings.custom; pressIn.hidden = !settings.penSeen;   // only people who have a pen see its switch
    [pressIn, ...setSync, ...lookSync, ...lookChecks].forEach(x => x.sync());
    for (const b of animSeg.children) b.setAttribute('aria-pressed', b.dataset.a === settings.anim);
    lookBtns.forEach((b, i) => { b.setAttribute('aria-pressed', LOOKS[i] === settings.look); if (b.children.length < 3) b.insertBefore(cur.icon(LOOKS[i]), b.lastChild); });
    for (const e of lookSync) e.hidden = settings.look === 'normal';
    motionEl.hidden = settings.look === 'normal'; motionEl.lastChild.textContent = T(settings.motion + 'Hint'); for (const b of motionSeg.children) b.setAttribute('aria-pressed', b.dataset.m === settings.motion);
    dotsEl.hidden = ['normal', 'spot', 'line'].includes(settings.look);
    curDots.forEach((b, i) => b.setAttribute('aria-pressed', ['#ffffff', '#17181c', ...COLORS][i] === lookNow()?.color));
    undoBtn.disabled = !history.length; redoBtn.disabled = !future.length;
    clearBtn.disabled = wipeBtn.disabled = picsBtn.disabled = !marks.length;
    const all = T('clearPage') + (marks.length ? ': ' + marks.length : ''); clearBtn.title = all; wipeBtn.dataset.tip = all + ' (Shift+Delete)'; wipeBtn.setAttribute('aria-label', wipeBtn.dataset.tip);
    iceBtn.hidden = !!stageKey; iceBtn.setAttribute('aria-pressed', !!ice);
    aiBtn.hidden = !!stageKey; saveBtn.hidden = !!stageKey || trial; aiBtn.setAttribute('aria-pressed', pop === 'ai');
    guideBtn.hidden = guardBtn.hidden = !!stageKey; guardBtn.setAttribute('aria-pressed', pop === 'guard'); guardBtn.style.color = hiding() && pop !== 'guard' ? 'var(--mark)' : '';
    guardChecks.forEach(c => c.sync()); for (const [box, k] of [[guardWords, 'words'], [guardAllow, 'allow']]) { if (topRoot.activeElement !== box) box.value = settings.guard[k]; box.disabled = !hiding(); } if (topRoot.activeElement !== guardAllow) allowEl.hidden = !settings.guard.allow; siteIn.checked = always(); siteEl.hidden = everyIn.checked = settings.guard.every; drawBrain();
    guardNow.hidden = !hiding(); guardNow.textContent = T('guardNow', SharhGuard.count());
    const chosen = tool === 'edit' && marks.find(m => m.id === sel);
    miniEl.hidden = !(vis && chosen && !drag);
    if (chosen) { miniName.textContent = nameOf(chosen); wordsBtn.hidden = chosen.type !== 'text'; miniDots.forEach((b, i) => { b.hidden = !SHAPES.has(chosen.type) && chosen.type !== 'highlight'; b.paint(); b.setAttribute('aria-pressed', palette()[i] === chosen.color); }); }
    if (topRoot.activeElement !== signIn) signIn.value = settings.sign;
    signEl.textContent = settings.sign.trim(); signEl.hidden = !signEl.textContent; signEl.style.display = signEl.textContent && open && (presenting || bare) ? 'block' : 'none';
    catcher.style.cursor = tool === 'edit' && !live ? catcher.style.cursor || 'default' : ''; looked = 0;
    catcher.classList.toggle('on', open && (live || (!presenting && tool !== 'cursor')));
    if (!panelEl.hidden) renderRows();
    if (dock.small) dock.wearBadges([hiding() && !stageKey && ['guard', icon('guard'), T('guardYes')], ice && ['ice', icon('ice'), T('iceNow')], (live || tool !== 'cursor') && ['tool', icon(live ? 'pen' : tool), live ? T('inkNow') : T('t_' + tool).split(':')[0]]].filter(Boolean));
    dock.place(); if (ready) hooks.side?.(dock.side); arrange(); desk.tell();
  }
  // Everything that opens goes into the room the toolbar leaves, next to the button it belongs to.
  function arrange() {
    const r = dock.free(), box = e => R(e.getBoundingClientRect()), away = dock.box && dock.side === 'top';
    toastEl.style.left = r.x + r.w / 2 + 'px'; toastEl.style.maxWidth = Math.min(r.w, 620) + 'px'; toastEl.style[away ? 'bottom' : 'top'] = (away ? vh() - r.y - r.h : r.y) + 4 + 'px'; toastEl.style[away ? 'top' : 'bottom'] = 'auto';
    miniEl.style.maxWidth = r.w - 16 + 'px';
    if (!panelEl.hidden) { const w = Math.min(320, r.w); Object.assign(panelEl.style, { width: w + 'px', left: r.x + r.w - w + 'px', top: r.y + 'px', maxHeight: r.h + 'px' }); }
    for (const [el, id] of sheets()) {
      if (el.hidden) continue;
      el.classList.toggle('slim', r.w < 280); el.style.maxWidth = r.w + 'px'; el.style.maxHeight = r.h + 'px';
      const p = dock.beside({ w: el.offsetWidth, h: el.offsetHeight }, box(dock.small ? dock.puck : { settings: setBtn, cursor: lookBtn, save: saveBtn, ai: aiBtn, guard: guardBtn }[id] || listBtn), panelEl.hidden ? null : box(panelEl));
      el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
    }
  }

  function renderRows() {
    if (!marks.length) {
      rowsEl.replaceChildren(h('div', { class: 'empty' }, T('stepsEmpty')));
      return;
    }
    const at = topRoot.activeElement?.closest('.row'), held = at && [at.dataset.id, [...at.querySelectorAll('button')].indexOf(topRoot.activeElement), [...rowsEl.children].indexOf(at)];
    let n = 0;
    rowsEl.replaceChildren(...marks.map((m, i) => {
      if (!m.group || i === 0) n++;
      const act = (name, text, fn, dis) => {
        const b = h('button', { type: 'button', title: text, ariaLabel: text, disabled: !!dis, onclick: e => { e.stopPropagation(); fn(); } }, icon(name));
        b.dataset.act = name; return b;
      };
      const lk = act('link', T('together'), () => { snapshot(); m.group = !m.group; changed(); }, i === 0);
      lk.setAttribute('aria-pressed', !!m.group);
      const detail = m.type === 'text' ? m.text : m.target?.quote || '';
      const missing = m.type !== 'reset' && !geom(m);
      return h('div', { class: 'row' + (missing ? ' miss' : ''), title: missing ? T('missing') : detail, tabIndex: 0, role: 'group', ariaLabel: nameOf(m), 'data-id': m.id, onmousedown: e => e.preventDefault(), onclick: () => pickRow(m) },
        h('span', { class: 'n' }, m.group && i ? '+' : String(n)), icon(m.type),
        h('div', { class: 'd' }, h('b', {}, T('s_' + m.type)), h('span', {}, detail ? '  ' + detail : '')),
        h('div', { class: 'acts' }, lk,
          act('up', T('up'), () => move(i, -1), i === 0), act('down', T('down'), () => move(i, 1), i === marks.length - 1),
          act('trash', T('del'), () => del(m))));
    }));
    rowsAt = null;
    if (held) { const row = rowsEl.querySelector(`[data-id="${held[0]}"]`), b = row?.querySelectorAll('button')[held[1]]; (b && !b.disabled ? b : row || rowsEl.children[Math.min(held[2], marks.length - 1)])?.focus({ preventScroll: true }); }   // the list was drawn again: keep the keyboard where it was
  }
  const pickRow = m => { if (tool === 'edit' && m.target) { sel = m.id; spot = null; ui(); } preview(m); };
  const move = (i, d) => { snapshot(); const [m] = marks.splice(i, 1); marks.splice(i + d, 0, m); changed(); };
  function preview(m) {
    if (m.type === 'reset') { view.focus = null; setZoom(null); return; }
    if (m.type === 'zoom') { setZoom(m.id); return; }
    if (m.type === 'focus') view.focus = m.id;
    else { const r = rt.get(m.id); if (r) r.t0 = performance.now(); }
    reveal(m); relayer();
  }

  /* -------------------------------------------------------------- persistence */
  let store = globalThis.__sharhStore || globalThis.chrome?.storage?.local;
  const trial = !!globalThis.__sharhStore;            // the practice page: it keeps its own copy, and is not something to save in the Library
  let setT;
  const saveSettings = () => { clearTimeout(setT); setT = setTimeout(() => { try { store?.set({ settings }); } catch { /* extension was reloaded */ } }, 120); };
  const currentKey = () => stageKey || Sharh.keyOf(location.href);
  function save() {
    const bad = () => toast(T('noSave'));
    try {
      const entry = stageKey ? { marks, at: Date.now() } : { marks, at: Date.now(), title: document.title, url: location.href };
      (marks.length ? store?.set({ [pageKey]: entry }) : store?.remove(pageKey))?.catch(bad);
    } catch { bad(); }
  }
  async function load(end = false) {
    const seq = ++loadSeq; melt();
    pageKey = currentKey();
    const got = (await store?.get([pageKey, 'settings', 'ai', 'dock'])) || {};
    if (seq !== loadSeq) return;
    if (got.settings) settings = Sharh.merge(got.settings);
    dock.load(got.dock, settings.top); ready = true;   // up to 2.2 there was only a switch for the top
    brain = got.ai || null;
    for (const r of rt.values()) r.dom?.remove();
    rt.clear(); sel = over = null;
    const stored = got[pageKey]?.marks || [];
    if (pageKey !== histKey || same(stored) !== same(marks)) history = future = [];   // closing and reopening Sharh keeps undo
    histKey = pageKey; marks = stored;
    view = { focus: null, zoom: null, free: false }; warned = false; cur.clear(); hole.id = null; hole.a = 0;
    setCam({ s: 1, x: 0, y: 0 }, true);
    for (const m of marks) rtOf(m).still = true;
    cursor = presenting && end ? marks.length : 0;
    if (presenting && end) syncPresent(cursor, cursor);
    if (open) applyGuard();
    relayer(); speak(); badge();
  }
  let histKey = null;
  const same = v => JSON.stringify(v, (_, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x));   // storage hands keys back in another order
  const settled = () => { if (offered) { offered = false; toastEl.classList.remove('on'); desk.toast(''); } };
  const snapshot = () => { settled(); history = [...history.slice(-99), JSON.stringify(marks)]; future = []; };
  const undo = () => { settled(); if (history.length) { future = [...future, JSON.stringify(marks)]; const was = history.at(-1); history = history.slice(0, -1); restore(was); } };
  const redo = () => { settled(); if (future.length) { history = [...history, JSON.stringify(marks)]; const was = future.at(-1); future = future.slice(0, -1); restore(was); } };
  function restore(json) {
    finishText(false);
    const now = new Map(marks.map(m => [m.id, m]));
    marks = JSON.parse(json);
    for (const m of marks) {
      const old = now.get(m.id); if (!old) continue;
      m.note = old.note;                              // notes are typed in another window; undo is about the page
      if (JSON.stringify(m) !== JSON.stringify(old)) forget(m);
    }
    if (!marks.some(m => m.id === view.focus)) view.focus = null;
    if (view.zoom && !marks.some(m => m.id === view.zoom)) setZoom(null);
    changed();
  }
  const forget = m => { const r = rt.get(m.id); r?.dom?.remove(); rt.delete(m.id); rtOf(m).still = rtOf(m).on = true; };   // draw it afresh from its data
  function del(m) {
    const name = nameOf(m);
    snapshot(); marks = marks.filter(k => k.id !== m.id);
    if (view.focus === m.id) view.focus = null; if (view.zoom === m.id) setZoom(null);
    changed(); toast(T('deleted', name), T('undo'), undo);
  }
  function clearAll() {
    if (!marks.length) return;
    finishText(false); snapshot(); marks = []; view.focus = null; if (view.zoom) setZoom(null);
    changed(); toast(T('cleared'), T('undo'), undo);
  }
  function changed() {
    const ids = new Set(marks.map(m => m.id));
    if (!ids.has(sel)) sel = null; if (!ids.has(over)) over = null;
    for (const [id, r] of rt) if (!ids.has(id)) { r.dom?.remove(); rt.delete(id); }
    warned = false; relayer(); save(); ui(); publish();
  }

  /* ---------------------------------------------------------------- anchoring */
  const MEDIA = new Set(['IMG', 'VIDEO', 'IFRAME', 'CANVAS', 'PICTURE']);
  const under = (x, y) => {
    let gone = [];                                    // while frozen: things in the picture that are no longer on the page
    if (ice) { [x, y] = ice.back(x, y); gone = ice.gone(x, y); }
    return [...gone, ...document.elementsFromPoint(x, y).filter(e => e !== topHost && e !== inkHost && e !== document.body && e !== document.documentElement && (!ice || (ice.box(e) && !gone.includes(e))))];
  };
  const boxOf = el => ice?.box(el) || (ice ? ice.map(R(el.getBoundingClientRect())) : R(el.getBoundingClientRect()));   // where an element is, or was in the picture

  function selectorOf(el) {
    const then = ice?.selector(el); if (then) return then;
    const parts = [];
    while (el && el !== document.body && el !== document.documentElement) {
      if (el.id && !/\d{3,}|:|^_[rR]_|^radix/.test(el.id) && document.querySelectorAll('#' + CSS.escape(el.id)).length === 1) {
        parts.unshift('#' + CSS.escape(el.id)); return parts.join('>');
      }
      let n = 1, p = el;
      while ((p = p.previousElementSibling)) if (p.tagName === el.tagName) n++;
      parts.unshift(`${CSS.escape(el.localName)}:nth-of-type(${n})`);
      el = el.parentElement;
    }
    return ['body', ...parts].join('>');
  }
  const printOf = el => (el === document.body ? '' : (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 70));

  // Same place, slightly different words (a like count, a date) is still the same thing. Different words are not.
  function alike(a, b) {
    const x = new Set(a.toLowerCase().split(' ')), y = new Set(b.toLowerCase().split(' '));
    let same = 0; for (const w of x) if (y.has(w)) same++;
    return same >= Math.max(x.size, y.size) * 0.4 || (x.size < 3 && y.size < 3 && /\d/.test(a) && /\d/.test(b));
  }
  function findEl(t) {
    let el = null;
    try { el = document.querySelector(t.sel); } catch { /* bad selector */ }
    if (t.print && (!el || printOf(el) !== t.print)) {
      // The page moved things around (feeds do): look for the same content elsewhere.
      const tag = t.sel.match(/([a-z0-9-]+)(:nth-of-type\(\d+\))?$/i)?.[1];
      if (tag && !t.sel.endsWith('#' + tag)) for (const c of document.getElementsByTagName(tag)) if (printOf(c) === t.print) return c;
      if (el && !alike(printOf(el), t.print)) return null;   // better to skip a step than to point at the wrong thing
    }
    return el;
  }
  const textNodes = root => {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), out = [];
    while (w.nextNode()) out.push(w.currentNode);
    return out;
  };
  function textParts(t) {
    const tryRoot = (root, start, end) => {
      let pos = 0; const parts = [];
      for (const n of textNodes(root)) {
        const a = Math.max(start - pos, 0), b = Math.min(end - pos, n.length);
        if (a < b && n.data.slice(a, b).trim()) { const r = document.createRange(); r.setStart(n, a); r.setEnd(n, b); parts.push(r); }
        pos += n.length; if (pos >= end) break;
      }
      return parts;
    };
    let root = null;
    try { root = document.querySelector(t.sel); } catch { /* bad selector */ }
    if (root && root.textContent.slice(t.start, t.end) === t.full) return { el: root, parts: tryRoot(root, t.start, t.end) };
    const at = document.body.textContent.indexOf(t.full);
    if (at < 0) return null;
    const parts = tryRoot(document.body, at, at + t.full.length);
    return parts.length ? { el: parts[0].startContainer.parentElement, parts } : null;
  }

  function rtOf(m) {
    let r = rt.get(m.id);
    if (!r) rt.set(m.id, r = { el: null, parts: null, tried: 0, t0: 0, on: false, p: 0, dom: null, still: false });
    return r;
  }
  function resolve(m) {
    const r = rtOf(m), t = m.target;
    if (!t) return null;
    if (ice && r.el) return r;                        // the picture does not change
    if (r.el?.isConnected && (!r.parts || r.parts.every(p => p.startContainer.isConnected && !p.collapsed))) return r;
    const now = performance.now();
    if (now - r.tried < 600 && r.tried) return null;
    r.tried = now; r.el = r.parts = null;
    if (t.kind === 'text') { const f = textParts(t); if (f) { r.el = f.el; r.parts = f.parts; } }
    else { const e = ice?.find(t.sel); r.el = e && (!t.print || alike(printOf(e), t.print)) ? e : findEl(t); }
    return r.el ? r : null;
  }

  // One rect per visual line, so a highlight looks like marker strokes.
  const rectsOf = parts => parts.flatMap(p => [...p.getClientRects()]).filter(r => r.width > 0.5 && r.height > 0.5).map(R);
  function lineRects(parts, then) {
    const rects = (then || rectsOf(parts)).map(r => (ice ? ice.map(r) : r));
    const lines = [];
    for (const r of rects) {
      const l = lines.find(o => Math.min(o.y + o.h, r.y + r.h) - Math.max(o.y, r.y) > Math.min(o.h, r.h) * 0.5
        && r.x < o.x + o.w + 40 * cam.s && r.x + r.w > o.x - 40 * cam.s);
      if (!l) { lines.push({ ...r }); continue; }
      const x2 = Math.max(l.x + l.w, r.x + r.w), y2 = Math.max(l.y + l.h, r.y + r.h);
      l.x = Math.min(l.x, r.x); l.y = Math.min(l.y, r.y); l.w = x2 - l.x; l.h = y2 - l.y;
    }
    return lines;
  }
  const bounds = rs => {
    const x = Math.min(...rs.map(r => r.x)), y = Math.min(...rs.map(r => r.y));
    return { x, y, w: Math.max(...rs.map(r => r.x + r.w)) - x, h: Math.max(...rs.map(r => r.y + r.h)) - y };
  };
  const keep = (p, x, y) => (p.length > 2 ? [x, y, ...p.slice(2)] : [x, y]);   // a third number is how hard the pen pressed
  const toView = (t, a, p) => (t.frac ? keep(p, a.x + p[0] * a.w, a.y + p[1] * a.h) : keep(p, a.x + p[0] * cam.s, a.y + p[1] * cam.s));
  const toAnchor = (t, a, p) => (t.frac ? keep(p, (p[0] - a.x) / a.w, (p[1] - a.y) / a.h) : keep(p, (p[0] - a.x) / cam.s, (p[1] - a.y) / cam.s));

  // Where a mark is right now, in viewport pixels: {rect, lines?, pts?}, or null when it is not on the page.
  function geom(m) {
    if (m.draft) return m.pts ? { pts: m.pts, rect: bounds(m.pts.map(([x, y]) => ({ x, y, w: 0, h: 0 }))) } : { rect: m.rect, lines: m.lines || [m.rect] };
    const r = resolve(m);
    if (!r) return null;
    const t = m.target, fs = document.fullscreenElement;
    if (fs && !ice && !fs.contains(r.el)) return null;        // only what is inside the fullscreen video or player
    if (t.kind === 'text') { const lines = lineRects(r.parts, ice && (r.ice ??= rectsOf(r.parts))); return lines.length ? { lines, rect: bounds(lines) } : null; }
    const a = boxOf(r.el);
    if (!a.w && !a.h) return null;
    if (t.kind === 'el') return { rect: a, lines: [a] };
    const pts = t.pts.map(p => toView(t, a, p));
    const rect = bounds(pts.map(([x, y]) => ({ x, y, w: 0, h: 0 })));
    return t.kind === 'region' ? { rect, lines: [rect] } : { rect, pts };
  }

  function elTarget(el) { return { kind: 'el', sel: selectorOf(el), print: printOf(el), quote: printOf(el).slice(0, 50) }; }
  function ptsTarget(kind, pts, box) {
    const b = box || bounds(pts.map(([x, y]) => ({ x, y, w: 0, h: 0 })));
    const el = under(b.x + b.w / 2, b.y + b.h / 2).find(e => {
      const r = boxOf(e);
      return r.x <= b.x + 2 && r.y <= b.y + 2 && r.x + r.w >= b.x + b.w - 2 && r.y + r.h >= b.y + b.h - 2 && r.w > 40;
    }) || document.body;
    const t = { kind, sel: selectorOf(el), print: printOf(el), frac: MEDIA.has(el.tagName) };
    const a = boxOf(el);
    const fine = t.frac || !(pts[0].length > 2) ? 1e4 : 100;   // a pressed line has many points
    t.pts = pts.map(p => toAnchor(t, a, p).map((v, i) => (i < 2 ? Math.round(v * fine) / fine : v)));
    return t;
  }
  const regionTarget = r => ptsTarget('region', [[r.x, r.y], [r.x + r.w, r.y + r.h]]);

  /* ------------------------------------------------------------------ picking */
  let hoverBase = null, widen = 0;
  function pick(x, y) {
    let el = under(x, y)[0];
    if (!el) return null;
    if (el !== hoverBase) { hoverBase = el; widen = 0; }
    const area = e => { const r = boxOf(e); return r.w * r.h; };
    while (el.parentElement && el.parentElement !== document.body && !MEDIA.has(el.tagName)) {
      const r = boxOf(el);
      if (!(el instanceof SVGElement) && !getComputedStyle(el).display.startsWith('inline') && r.w > 24 && r.h > 12) break;
      el = el.parentElement;
    }
    for (let i = 0; i < widen; i++) {
      const start = area(el);
      while (el.parentElement && el.parentElement !== document.body && area(el) <= start * 1.03) el = el.parentElement;
    }
    return el;
  }

  /* ---------------------------------------------------------- text selection */
  function caretAt(x, y) {
    catcher.style.pointerEvents = 'none';
    if (ice) { ice.el.style.pointerEvents = 'none'; [x, y] = ice.back(x, y); }
    let node, off;
    if (document.caretPositionFromPoint) { const c = document.caretPositionFromPoint(x, y); node = c?.offsetNode; off = c?.offset; }
    else { const c = document.caretRangeFromPoint(x, y); node = c?.startContainer; off = c?.startOffset; }
    catcher.style.pointerEvents = ''; if (ice) ice.el.style.pointerEvents = 'auto';
    return node?.nodeType === 3 && !topHost.contains(node) ? { node, off } : null;
  }
  function lineAt(x, y) {
    const c = nearText(x, y); if (!c) return null;
    const r = document.createRange(); r.setStart(c.node, clamp(c.off, 0, c.node.length - 1)); r.setEnd(c.node, clamp(c.off + 1, 1, c.node.length));
    let b = R(r.getBoundingClientRect()); if (ice) b = ice.map(b); return b.h ? { y: b.y, h: b.h } : null;
  }
  function nearText(x, y) {
    const c = caretAt(x, y);
    if (!c || !c.node.length) return null;
    if (ice) { [x, y] = ice.back(x, y); if (ice.gone(x, y).length) return null; }   // those letters are only in the picture now
    const r = document.createRange();
    r.setStart(c.node, clamp(c.off - 1, 0, c.node.length)); r.setEnd(c.node, clamp(c.off + 1, 0, c.node.length));
    return [...r.getClientRects()].some(q => x > q.left - 26 && x < q.right + 26 && y > q.top - 12 && y < q.bottom + 12) ? c : null;
  }
  // Build a target from two carets, snapped outward to whole words.
  function textTarget(a, b) {
    const r = document.createRange();
    r.setStart(a.node, a.off); r.setEnd(a.node, a.off);
    if (r.comparePoint(b.node, b.off) < 0) r.setStart(b.node, b.off); else r.setEnd(b.node, b.off);
    let root = r.commonAncestorContainer;
    if (root.nodeType === 3) root = root.parentElement;
    let start = 0, end = 0, pos = 0;
    for (const n of textNodes(root)) {
      if (n === r.startContainer) start = pos + r.startOffset;
      if (n === r.endContainer) { end = pos + r.endOffset; break; }
      pos += n.length;
    }
    const txt = root.textContent;
    const word = i => i >= 0 && i < txt.length && /[^\s]/.test(txt[i]);
    while (start < end && !word(start)) start++;
    while (end > start && !word(end - 1)) end--;
    while (word(start - 1)) start--;
    while (word(end)) end++;
    return mkText(root, start, end);
  }
  function sentenceTarget(c) {
    let block = c.node.parentElement;
    while (block.parentElement && getComputedStyle(block).display.startsWith('inline')) block = block.parentElement;
    let at = 0;
    for (const n of textNodes(block)) { if (n === c.node) { at += c.off; break; } at += n.length; }
    const txt = block.textContent;
    let seg = { index: 0, segment: txt };
    for (const g of new Intl.Segmenter(undefined, { granularity: 'sentence' }).segment(txt)) if (g.index <= at) seg = g;
    const lead = seg.segment.length - seg.segment.trimStart().length;
    return mkText(block, seg.index + lead, seg.index + seg.segment.trimEnd().length);
  }
  function mkText(root, start, end) {
    if (end <= start) return null;
    const full = root.textContent.slice(start, end);
    return { kind: 'text', sel: selectorOf(root), start, end, full, quote: full.replace(/\s+/g, ' ').trim().slice(0, 70) };
  }

  /* ------------------------------------------------------------ creating marks */
  function add(type, target, extra = {}) {
    snapshot();
    // Remember what was on screen: presenting replays the same view this step was made in.
    const m = { id: uid(), type, color: settings.color, target, wide: !view.focus, flat: !view.zoom, at: Math.round(scrollY), th: settings.thick / 100, ...extra };
    marks.push(m);
    const r = rtOf(m);
    r.on = true; r.t0 = performance.now(); r.still = type === 'pen' || type === 'arrow' || type === 'text';
    if (type === 'focus') view.focus = m.id;
    if (type === 'zoom') setZoom(m.id);
    changed();
    return m;
  }
  function addReset() {
    view.focus = null; setZoom(null);
    const last = marks.findLast(m => ['focus', 'zoom', 'reset'].includes(m.type));
    if (!last || last.type === 'reset') { toast(T('atFull')); return; }
    add('reset', null);
  }

  /* ----------------------------------------------------- changing what is there */
  const bend = ([[x1, y1], [x2, y2]]) => { const cx = (x1 + x2) / 2 + (y2 - y1) * 0.16, cy = (y1 + y2) / 2 - (x2 - x1) * 0.16; return Array.from({ length: 17 }, (_, i) => { const t = i / 16, u = 1 - t; return [u * u * x1 + 2 * u * t * cx + t * t * x2, u * u * y1 + 2 * u * t * cy + t * t * y2]; }); };
  // The mark's outline on screen, as it is drawn.
  function shapeOf(m) {
    const g = geom(m); if (!g) return null;
    if (m.type === 'text') { const d = rt.get(m.id)?.dom; return d ? R(d.getBoundingClientRect()) : null; }
    return m.type === 'box' && m.target.kind === 'el' ? grow(g.rect, 8 * cam.s) : m.type === 'focus' ? grow(g.rect, 12 * cam.s) : m.type === 'arrow' ? bounds(bend(g.pts).map(([x, y]) => ({ x, y, w: 0, h: 0 }))) : g.rect;
  }
  // What of it can be pointed at, for SharhSelect.hits.
  function partsOf(m) {
    const g = geom(m), r = g && shapeOf(m); if (!r) return null;
    const half = 2.5 * cam.s * (m.th || 1), id = m.id;
    if (m.type === 'arrow' || m.type === 'pen') return { id, half, line: m.type === 'arrow' ? bend(g.pts) : g.pts };
    if (m.type === 'text') return { id, solid: r };
    return m.type === 'highlight' || m.type === 'blur' ? { id, fill: g.lines } : { id, ring: r, half: m.type === 'box' ? half : 0 };
  }
  const REACH = { touch: 28, pen: 22, tight: 13, rub: 9 };
  const hits = (x, y, how) => SharhSelect.hits(marks.filter(m => m.target && (m.type !== 'zoom' || view.zoom === m.id) && (m.type !== 'focus' || view.focus === m.id)).map(partsOf).filter(Boolean), x, y, REACH[how] || 18);
  const hit = (x, y) => { const id = hits(x, y, 'tight')[0]?.id; return marks.find(m => m.id === id) || null; };
  const canMove = m => m.type !== 'highlight' || m.target.kind === 'region';
  const stepOf = m => marks.slice(0, marks.indexOf(m) + 1).filter((k, i) => !k.group || !i).length;
  const nameOf = m => T('markName', T('s_' + m.type), stepOf(m));
  const frameOf = m => { const r = shapeOf(m); return r && grow(r, m.type === 'pen' ? 9 : 4); };
  function handles(m) {
    if (!m || !canMove(m)) return [];
    if (m.type === 'arrow') return geom(m)?.pts || [];
    const r = m.type === 'pen' && m.target.pts.length < 2 ? null : frameOf(m); return r ? [[r.x, r.y], [r.x + r.w, r.y], [r.x, r.y + r.h], [r.x + r.w, r.y + r.h]] : [];
  }
  // What a press here acts on: a handle of the chosen mark (k), or a mark.
  const here = (x, y) => !!spot && Math.hypot(x - spot.x, y - spot.y) < 7;
  function aim(x, y, how) {
    const was = marks.find(m => m.id === sel), hs = handles(was); let k = -1;
    if (hs.length) {                                  // on a small mark the handles leave room to grab the mark itself
      const size = hs.length === 2 ? Math.hypot(hs[1][0] - hs[0][0], hs[1][1] - hs[0][1]) : Math.max(hs[3][0] - hs[0][0], hs[3][1] - hs[0][1]);
      let best = Math.min(how === 'touch' ? 24 : 15, Math.max(8, size / 3));
      hs.forEach(([a, b], i) => { const d = Math.hypot(a - x, b - y); if (d < best) { best = d; k = i; } });
    }
    const stack = hits(x, y, how), id = k >= 0 ? sel : SharhSelect.take(stack, sel, here(x, y));
    return { m: marks.find(m => m.id === id) || null, k, stack };
  }
  function editDown(e) {
    const { clientX: x, clientY: y } = e, { m, k } = aim(x, y, e.pointerType), again = k < 0 && !!m && m.id === sel && here(x, y);
    if (!m) spot = null;
    sel = m?.id || null; drag = m ? { edit: m, k, x, y, moved: false, again } : null;
    if (m) catcher.setPointerCapture(e.pointerId); ui();
  }
  // Get a mark ready to change: its points on screen now. It stops following an element and becomes an area.
  function grip(m, keep) {
    const r = m.type === 'box' ? shapeOf(m) : geom(m)?.rect; if (!r) return null;
    if (!keep) snapshot();
    if (m.target.kind === 'el') { m.target = regionTarget(r); fresh(m); }
    const pts = (m.target.kind === 'pts' && geom(m)?.pts) || [[r.x, r.y], [r.x + r.w, r.y + r.h]];
    return { pts: SharhSelect.carry(pts, m.target.pts), box: m.type === 'text' ? shapeOf(m) : bounds(pts.map(([x, y]) => ({ x, y, w: 0, h: 0 }))), fs: m.fs || 1 };
  }
  function putPts(m, pts) {
    const el = resolve(m)?.el; if (!el) return;
    const a = boxOf(el); m.target.pts = SharhSelect.carry(pts.map(p => toAnchor(m.target, a, p)), pts);
  }
  function resize(m, was, { o, sx, sy }) {
    if (m.type === 'text') { const fs = Math.round(clamp(was.fs * sx, 0.3, 8) * 1000) / 1000; sx = sy = fs / was.fs; m.fs = fs; }
    putPts(m, SharhSelect.scale(was.pts, o, sx, sy));
  }
  function editMove(x, y, shift) {
    const d = drag, m = d.edit, dx = x - d.x, dy = y - d.y;
    if (!d.moved) {
      if (Math.hypot(dx, dy) < 4 || !canMove(m)) return;
      if (!(d.from = grip(m))) return;
      d.moved = true; spot = null;
    }
    if (d.k < 0) putPts(m, d.from.pts.map(([a, b, ...rest]) => [a + dx, b + dy, ...rest]));
    else if (m.type === 'arrow') putPts(m, d.from.pts.map((p, i) => (i === d.k ? [p[0] + dx, p[1] + dy, ...p.slice(2)] : p)));
    else resize(m, d.from, SharhSelect.fit(d.from.box, d.k, dx, dy, m.type === 'text' || (m.type === 'pen') !== !!shift));   // drawings keep their proportions, areas do with Shift
  }
  const fresh = m => { const r = rtOf(m); r.el = r.parts = null; r.tried = 0; };
  function anchor(m) {                                // hold on to whatever is under it now
    const g = geom(m); if (!g) return;
    const was = m.target.pts, t = m.target.kind === 'region' ? regionTarget(g.rect) : m.type === 'arrow' ? ptsTarget('pts', g.pts, { x: g.pts[1][0], y: g.pts[1][1], w: 0, h: 0 }) : ptsTarget('pts', g.pts);
    m.target = { ...m.target, ...t, pts: SharhSelect.carry(t.pts, was) };
    fresh(m); m.at = Math.round(scrollY);
  }
  let clicked = 0;
  function editUp(cancelled) {
    const d = drag, m = d.edit; drag = null;
    if (d.moved) { anchor(m); changed(); return; }
    if (d.k < 0 && !cancelled) {                      // a click, not a drag: again at the same place goes to the next one underneath
      const fast = performance.now() - clicked < 400; clicked = performance.now();
      if (!d.again) spot = { x: d.x, y: d.y, seen: [m.id] };
      else if (!(fast && m.type === 'text')) {        // a double click on a label changes its words
        const id = SharhSelect.under(hits(d.x, d.y), spot.seen);
        if (id) { spot.seen = spot.seen.includes(id) ? [id] : [...spot.seen, id]; sel = id; }
      }
    }
    ui();
  }
  // Keys: quick presses in a row are one step to undo.
  let nudged = {};
  function byKey(fn) {
    const m = marks.find(k => k.id === sel); if (!m || !canMove(m) || !geom(m)) return false;
    const same = nudged.id === m.id && nudged.history === history && performance.now() - nudged.t < 900, was = grip(m, same); if (!was) return false;
    fn(m, was); anchor(m); nudged = { id: m.id, history, t: performance.now() }; spot = null; changed(); return true;
  }
  const nudge = (dx, dy) => byKey((m, was) => putPts(m, was.pts.map(([x, y, ...rest]) => [x + dx, y + dy, ...rest])));
  const grade = by => byKey((m, was) => { const b = was.box, w = Math.max(b.w, b.h), s = Math.max(by, Math.min(1, 10 / (w || 10))); resize(m, was, { o: [b.x + b.w / 2, b.y + b.h / 2], sx: s, sy: s }); });
  function choose(m) {                                // from the keyboard
    sel = m.id; spot = null; ui(); quiet.textContent = nameOf(m);
    const r = geom(m)?.rect; if (r && (r.y < 0 || r.x < inset() || r.y + r.h > vh() || r.x + r.w > vw())) reveal(m);
  }
  function tabTo(dir) {
    const list = marks.filter(m => m.target && geom(m)); if (!list.length) return false;
    const i = list.findIndex(m => m.id === sel); choose(list[i < 0 ? (dir > 0 ? 0 : list.length - 1) : (i + dir + list.length) % list.length]); return true;
  }

  /* What is pointed at, what is chosen and what is about to go. Only for the person explaining: never while presenting or in a picture. */
  let at = null, looked = 0, rowsAt = null, rowSeen = null; const lifted = new Set();
  function point() {
    const { m, k } = aim(at.x, at.y, at.how); over = m?.id || null;
    catcher.style.cursor = k >= 0 ? (m.type === 'arrow' ? 'grab' : k % 3 ? 'nesw-resize' : 'nwse-resize') : !m ? 'default' : m.id === sel && canMove(m) ? 'move' : 'pointer';
  }
  function hintOf(m, how) {
    const k = cam.s, id = m.id;
    if (m.type === 'reset') return { id, how, rects: [{ x: inset() + 7, y: 7, w: vw() - gap() - 14, h: vh() - 14 }], round: 10 };
    const g = geom(m), dom = rt.get(id)?.dom; if (!g) return null;
    if (SHAPES.has(m.type)) return dom ? { id, how, dom, z: m.type === 'text' ? k * (m.fs || 1) : 0 } : null;
    if (m.type === 'highlight') return { id, how, rects: m.target.kind === 'region' ? g.lines : g.lines.map(l => grow(l, 2 * k)), round: 5 };
    if (m.type === 'blur') return { id, how, rects: [grow(g.rect, 4 * k)], round: 8 };
    return { id, how, rects: [shapeOf(m)], round: m.type === 'focus' ? 14 * k : 8, fill: view[m.type] !== id };   // not on now, so show the place itself
  }
  const inkOf = m => { const p = partsOf(m); if (!p) return []; if (p.line) return p.line.flatMap((b, i) => { const a = p.line[i - 1] || b, n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 20) || 1; return Array.from({ length: n }, (_, k) => [lerp(b[0], a[0], k / n), lerp(b[1], a[1], k / n)]); }); const r = p.ring; return r ? Array.from({ length: 25 }, (_, i) => i / 24).flatMap(t => [[r.x + r.w * t, r.y], [r.x + r.w * t, r.y + r.h], [r.x, r.y + r.h * t], [r.x + r.w, r.y + r.h * t]]) : []; };
  function drawHints(now) {
    const off = presenting || bare, edit = tool === 'edit' && !off && !live, find = id => marks.find(m => m.id === id);
    if (edit && at && !drag && !editing && now - looked > 90) { looked = now; point(); }
    const held = q => !off && q.matches(':hover,:focus-visible'), row = !off && !panelEl.hidden && (rowsEl.querySelector('.row:hover') || rowsEl.querySelector('.row:focus-visible,.row:focus-within')) || null;
    const chosen = edit && !editing ? find(sel) : null, pr = chosen && frameOf(chosen), all = [wipeBtn, clearBtn].some(b => !b.hidden && !b.disabled && held(b));
    const bin = row?.querySelector('[data-act=trash]:is(:hover,:focus-visible)'), lit = row ? find(row.dataset.id) : edit && !drag && !editing ? find(over) : null;
    const how = new Map(); if (pr) how.set(chosen, !miniEl.hidden && held(binBtn) ? 'doom' : 'sel'); if (lit && !how.has(lit)) how.set(lit, 'over'); if (bin && lit) how.set(lit, 'doom'); for (const id of rubbed) if (!off && find(id)) how.set(find(id), 'doom'); if (all) for (const m of marks) if (m.type !== 'reset') how.set(m, 'doom');
    const list = [...how].map(([m, k]) => (editing?.old === m ? null : hintOf(m, k))).filter(Boolean);
    // A mark that lies under the blur of a focus comes above it while it is pointed at.
    let back = false; for (const id of lifted) if (!list.some(x => x.id === id)) { lifted.delete(id); back = true; }
    if (back) for (const m of marks) { const r = rt.get(m.id); if (r?.dom && r.layer && SHAPES.has(m.type)) r.layer.append(r.dom); }
    if (hole.a > 0.02) for (const x of list) if (x.dom?.parentNode === below) { above.append(x.dom); lifted.add(x.id); }
    hints.draw(list);

    selEl.style.display = pr ? 'block' : 'none';
    if (pr) { selEl.style.transform = `translate(${pr.x}px,${pr.y}px)`; selEl.style.width = pr.w + 'px'; selEl.style.height = pr.h + 'px'; }
    const hs = pr ? handles(chosen) : []; knobs.forEach((k, i) => { k.style.display = hs[i] ? 'block' : 'none'; if (hs[i]) k.style.transform = `translate(${hs[i][0]}px,${hs[i][1]}px)`; });
    const mini = pr && !miniEl.hidden, view = { x: inset(), y: 0, w: vw() - gap(), h: vh() }, space = () => (dock.box && !dock.small ? grow(dock.free(), 8) : view);
    let next = null;                                  // under the chosen one, at the place it was clicked
    if (edit && chosen && lit === chosen && !row && at && here(at.x, at.y) && !drag) next = find(SharhSelect.under(hits(at.x, at.y), spot.seen));
    const named = next || (lit && lit !== chosen && !all ? lit : null), nr = named && (next ? pr : named.type === 'reset' ? { x: view.x + 7, y: -30, w: view.w - 14, h: 30 } : shapeOf(named));
    const blocked = mini || nr ? [...UI, toastEl].filter(u => u !== miniEl && (u === toastEl ? u.classList.contains('on') : !u.hidden)).map(u => R(u.getBoundingClientRect())) : [];
    if (mini) { const p = SharhSelect.place({ w: miniEl.offsetWidth, h: miniEl.offsetHeight }, grow(pr, 6), space(), { blocked, ink: inkOf(chosen), gap: 6 }); miniEl.style.transform = `translate(${p.x}px,${p.y}px)`; blocked.push({ ...p, w: miniEl.offsetWidth, h: miniEl.offsetHeight }); }
    miniEl.style.visibility = mini ? 'visible' : 'hidden';
    hints.tag.style.display = nr && !desk.away ? 'block' : 'none';
    if (nr) {
      const far = next ? '' : nr.y + nr.h < 0 && named.target ? '↑ ' : nr.y > vh() ? '↓ ' : nr.x + nr.w < view.x ? '← ' : nr.x > vw() ? '→ ' : '', text = next ? T('nextUnder', nameOf(next)) : far + nameOf(named);
      if (hints.tag.textContent !== text) hints.tag.textContent = text;
      const p = SharhSelect.place({ w: hints.tag.offsetWidth, h: hints.tag.offsetHeight }, nr, space(), { blocked, ink: inkOf(named), side: Sharh.lang === 'ar' ? 'end' : 'start' });
      hints.tag.style.transform = `translate(${p.x}px,${p.y}px)`;
    }
    const key = panelEl.hidden ? null : `${chosen?.id}|${row ? '' : lit?.id}`;
    if (key && key !== rowsAt) {
      rowsAt = key; for (const e of rowsEl.children) { e.classList.toggle('on', !!chosen && e.dataset.id === chosen.id); e.classList.toggle('over', !row && !!lit && lit !== chosen && e.dataset.id === lit.id); }
      const to = lit?.id || chosen?.id;
      if (!row && to !== rowSeen) { rowSeen = to; const e = to && rowsEl.querySelector(`[data-id="${to}"]`); if (e) { const a = e.getBoundingClientRect(), b = rowsEl.getBoundingClientRect(); rowsEl.scrollTop += Math.min(0, a.top - b.top) + Math.max(0, a.bottom - b.bottom); } }
    }
  }
  function recolor(c) { const m = marks.find(k => k.id === sel); if (!m || m.color === c) return; snapshot(); m.color = c; forget(m); changed(); }
  function rewrite(m) { const p = geom(m)?.pts[0]; if (!p) return; rtOf(m).dom?.style.setProperty('display', 'none'); startText(p[0], p[1] + 20 * (m.fs || 1), m); }

  let drag = null, draft = null, editing = null;
  function setDraft(m) {
    if (draft) { rt.get('draft')?.dom?.remove(); rt.delete('draft'); }
    draft = m ? { id: 'draft', draft: true, color: settings.color, ...m } : null;
    if (draft) Object.assign(rtOf(draft), { on: true, still: true });
  }
  // The pen's eraser end: what it touches turns red, and goes when the pen is lifted. One stroke is one step to undo.
  const rubbed = new Set(); let rubT;
  function rub(x, y) {
    const d = drag, n = Math.ceil(Math.hypot(x - d.x, y - d.y) / 6) || 1;
    for (let i = 1; i <= n; i++) { const m = hits(lerp(d.x, x, i / n), lerp(d.y, y, i / n), 'rub')[0]; if (m && !m.inner && !rubbed.has(m.id)) { rubbed.add(m.id); d.t = performance.now(); } }
    d.x = x; d.y = y;
  }
  function rubEnd() {
    clearTimeout(rubT); const gone = marks.filter(m => rubbed.has(m.id)); rubbed.clear(); if (!gone.length) return;
    if (gone.length === 1) { del(gone[0]); return; }
    snapshot(); marks = marks.filter(m => !gone.includes(m)); if (view.zoom && gone.some(m => m.id === view.zoom)) setZoom(null); if (gone.some(m => m.id === view.focus)) view.focus = null;
    changed(); toast(T('rubbed', gone.length), T('undo'), undo);
  }
  // How long ago the last pressed line was finished, when this point is next to it. Far away it is something else, however quick.
  function sinceNear(x, y) {
    const m = marks.at(-1), f = m?.type === 'pen' && m.target.pts[0].length > 2 && frameOf(m); if (!f) return Infinity;
    return Math.hypot(Math.max(f.x - x, 0, x - f.x - f.w), Math.max(f.y - y, 0, y - f.y - f.h)) < 60 ? performance.now() - rtOf(m).t0 : Infinity;
  }
  const letGo = () => { cur.inkEnd(); rubbed.clear(); if (drag?.edit) { editUp(true); return; } drag = null; hoverRect = null; setDraft(null); };
  const turn = SharhPen.turns({ drop: () => { if (live) cur.inkDrop(); letGo(); }, hold: (x, y) => {
    let e = under(x, y)[0]; while (e && !(e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY))) e = e.parentElement;
    return e && e !== document.body ? e : window;
  } });
  catcher.addEventListener('pointerdown', e => {
    const nib = e.pointerType === 'pen', rubber = SharhPen.erasing(e);
    if (e.button && !(nib && (e.button === 2 || rubber))) return;   // the button on the side of a pen is easy to press by accident, so it draws too
    e.preventDefault();
    if (!turn.down(e)) return;
    if (rubT) rubEnd();
    if (editing) { finishText(true); return; }
    if (nib && !settings.penSeen) { settings.penSeen = true; saveSettings(); toast(T('penHi')); ui(); }
    const push = settings.pressure ? e.pressure : SharhPen.EVEN;
    if (rubber && !live) { catcher.setPointerCapture(e.pointerId); drag = { rub: true, x: e.clientX, y: e.clientY }; hover = null; rub(e.clientX, e.clientY); return; }
    if (live) { catcher.setPointerCapture(e.pointerId); if (rubber) cur.inkRub(e.clientX, e.clientY); else cur.inkStart(e.clientX, e.clientY, settings.color, 5 * settings.thick / 100, nib && settings.pressure ? push : null); return; }
    topRoot.activeElement?.blur();                    // a button reached by keyboard lets go once the pointer is used
    if (tool === 'edit') { editDown(e); return; }
    if (tool === 'text') { startText(e.clientX, e.clientY); return; }
    catcher.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, moved: false, caret: tool === 'highlight' ? nearText(e.clientX, e.clientY) : null, pts: [[e.clientX, e.clientY]], nib: nib && tool === 'pen' ? SharhPen.line(e.clientX, e.clientY, push) : null, gap: nib ? sinceNear(e.clientX, e.clientY) : Infinity };
  });
  catcher.addEventListener('pointermove', e => {
    const { clientX: x, clientY: y } = e;
    if (!turn.move(e)) return;
    if (live) { for (const c of SharhPen.each(e)) if (SharhPen.erasing(e)) cur.inkRub(c.clientX, c.clientY); else cur.inkMove(c.clientX, c.clientY, c.pressure); return; }
    if (drag?.rub) { for (const c of SharhPen.each(e)) rub(c.clientX, c.clientY); return; }
    if (tool === 'edit') { at = { x, y, how: e.pointerType }; if (drag) editMove(x, y, e.shiftKey); else point(); return; }
    if (!drag) { hover = PICK.has(tool) ? pick(x, y) : null; return; }
    if (drag.nib) {
      for (const c of SharhPen.each(e)) drag.nib.add(c.clientX, c.clientY, settings.pressure ? c.pressure : SharhPen.EVEN);
      if (draft?.nib !== drag.nib) setDraft({ type: 'pen', pts: drag.pts, nib: drag.nib });
      return;
    }
    if (!drag.moved && Math.hypot(x - drag.x, y - drag.y) < 5) return;
    drag.moved = true; hover = null;
    const rect = { x: Math.min(x, drag.x), y: Math.min(y, drag.y), w: Math.abs(x - drag.x), h: Math.abs(y - drag.y) };
    if (tool === 'highlight' && drag.caret) {
      const c = caretAt(x, y); if (!c) return;
      const t = textTarget(drag.caret, c); if (!t) return;
      drag.target = t;
      const f = textParts(t);
      if (f?.parts.length) setDraft({ type: 'highlight', lines: lineRects(f.parts), rect: rect, dark: isDark(f.el) });
    } else if (tool === 'highlight') setDraft({ type: 'highlight', rect });
    else if (tool === 'arrow') setDraft({ type: 'arrow', pts: [[drag.x, drag.y], [x, y]] });
    else if (tool === 'pen') {
      for (const c of SharhPen.each(e)) {
        const l = drag.pts.at(-1);
        if (Math.hypot(c.clientX - l[0], c.clientY - l[1]) > 2) drag.pts.push([c.clientX, c.clientY]);
      }
      setDraft({ type: 'pen', pts: drag.pts });
    } else { drag.rect = rect; hoverRect = rect; }
    if (tool === 'highlight') drag.rect = rect;
  });
  catcher.addEventListener('dblclick', e => { const m = tool === 'edit' && aim(e.clientX, e.clientY).m; if (m && m.type === 'text') rewrite(m); });
  catcher.addEventListener('pointerleave', () => { hover = null; over = at = null; });
  catcher.addEventListener('pointercancel', e => { if (turn.up(e)) letGo(); });
  catcher.addEventListener('pointerup', e => {
    if (!turn.up(e)) return;
    if (live) { cur.inkEnd(); return; }
    if (drag?.edit) { editUp(); return; }
    if (drag?.rub) { const left = 200 - (performance.now() - (drag.t || 0)); drag = null; clearTimeout(rubT); rubT = setTimeout(rubEnd, Math.max(0, left)); return; }   // red for a moment, even after a quick touch
    const d = drag; drag = null; hoverRect = null;
    setDraft(null);
    if (!d) return;
    const big = d.rect && d.rect.w > 8 && d.rect.h > 8;
    if (tool === 'highlight') {
      if (d.moved && d.target) add('highlight', d.target);
      else if (d.moved && !d.caret && big) add('highlight', regionTarget(d.rect));
      else if (!d.moved && d.caret) { const t = sentenceTarget(d.caret); if (t) add('highlight', t); }
      return;
    }
    if (tool === 'arrow') { if (d.moved) { const p = [[d.x, d.y], [e.clientX, e.clientY]]; add('arrow', ptsTarget('pts', p, { x: e.clientX, y: e.clientY, w: 0, h: 0 })); } return; }
    if (d.nib) { const pts = d.nib.points(); add('pen', ptsTarget('pts', pts), d.gap < (pts.length < 2 ? 3000 : 1000) ? { group: true } : {}); return; }   // handwriting: strokes right after each other are one step
    if (tool === 'pen') { if (d.pts.length > 2) add('pen', ptsTarget('pts', d.pts)); return; }
    if (d.moved) { if (big) add(tool, regionTarget(d.rect)); return; }
    if (tool === 'blur') {
      const hit = marks.findLast(m => { if (m.type !== 'blur') return false; const g = geom(m)?.rect; return g && d.x > g.x && d.x < g.x + g.w && d.y > g.y && d.y < g.y + g.h; });
      if (hit) { hit.shown = !hit.shown; rtOf(hit).still = false; rtOf(hit).t0 = performance.now(); save(); return; }
    }
    const el = pick(d.x, d.y);
    if (!el) return;
    if (tool === 'focus' || tool === 'zoom') {
      const active = marks.find(m => m.id === view[tool]);
      if (active?.target.kind === 'el' && rtOf(active).el === el) { if (tool === 'focus') view.focus = null; else setZoom(null); return; }
    }
    add(tool, elTarget(el));
  });

  function paintLabel(el, color) {
    el.style.background = color; const n = parseInt(color.slice(1), 16);
    el.style.color = 0.299 * (n >> 16) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255) < 105 ? '#fff' : '#17181c';
  }
  function startText(x, y, old) {
    const el = h('div', { class: 'label edit', dir: 'auto', contentEditable: 'plaintext-only', spellcheck: false });
    const fs = old?.fs || settings.label / 100;
    paintLabel(el, old?.color || settings.color); if (old) el.textContent = old.text;
    el.style.transform = `translate(${x}px,${y - 20 * fs}px) scale(${fs})`;
    el.addEventListener('blur', () => { if (!moving) finishText(true); });
    editing = { el, x, y: y - 20 * fs, fs, old };
    above.append(el);
    el.focus(); if (old) getSelection().selectAllChildren(el);
  }
  function finishText(keep) {
    if (!editing) return;
    const { el, x, y, fs, old } = editing; editing = null;
    const text = el.innerText.trim(); el.remove();
    if (old) {
      if (keep && !text) { del(old); return; }
      if (keep && text !== old.text) { snapshot(); old.text = text; }
      forget(old); changed(); return;
    }
    if (keep && text) add('text', ptsTarget('pts', [[x, y]]), { text, fs });
  }

  /* ----------------------------------------------------------------- camera */
  function setCam(to, instant) {
    if (instant) { Object.assign(cam, to, { to: null }); applyCam(); return; }
    cam.land = false; cam.from = { s: cam.s, x: cam.x, y: cam.y }; cam.to = to; cam.t0 = performance.now();
  }
  const rest = () => ice?.cam || { s: 1, x: 0, y: 0 };   // not zoomed
  function applyCam() {
    if (ice) { ice.turn(cam); return; }
    const b = document.body, idle = cam.s === 1 && !cam.x && !cam.y;
    if (idle) {
      if (cam.on) { for (const k of ['transform', 'transform-origin', 'transition']) b.style.removeProperty(k); cam.on = false; }
      return;
    }
    cam.on = true;
    b.style.setProperty('transition', 'none', 'important');
    b.style.setProperty('transform-origin', '0 0', 'important');
    b.style.setProperty('transform', `translate(${cam.x}px,${cam.y}px) scale(${cam.s})`, 'important');
  }
  const origin = () => { if (ice) return ice.o; const r = document.body.getBoundingClientRect(); return { x: r.x - cam.x, y: r.y - cam.y }; };
  const flat = r => { const o = origin(); return { x: o.x + (r.x - o.x - cam.x) / cam.s, y: o.y + (r.y - o.y - cam.y) / cam.s, w: r.w / cam.s, h: r.h / cam.s }; };
  // Centre a rect (unzoomed viewport pixels), first inside any scrolling box around it, then in the window.
  function centre(el, u, behavior, winTarget = vh() / 2) {
    if (ice) return;
    let y = u.y + u.h / 2;
    for (let e = el; e && e !== document.body && e !== document.documentElement; e = e.parentElement) {
      const o = getComputedStyle(e).overflowY;
      if ((o !== 'auto' && o !== 'scroll') || e.scrollHeight <= e.clientHeight + 4) continue;
      const b = flat(R(e.getBoundingClientRect())), top = y - u.h / 2;
      if (top < b.y || top + u.h > b.y + b.h) {
        const to = clamp(e.scrollTop + y - (b.y + b.h / 2), 0, e.scrollHeight - e.clientHeight);
        y -= to - e.scrollTop; e.scrollTo({ top: to, behavior });
      }
    }
    window.scrollBy({ top: y - winTarget, behavior });
  }
  function camOn(m, keepScale) {
    let g = geom(m); if (!g) return;
    // Scroll there invisibly first (the camera cancels it out), so zooming out lands in the right place.
    const u = flat(g.rect);
    centre(resolve(m).el, u, 'instant');
    const after = geom(m); if (!after) return;
    cam.x += g.rect.x - after.rect.x; cam.y += g.rect.y - after.rect.y; applyCam();
    const f = flat(geom(m).rect), o = origin();
    const min = rest().s, z = keepScale ? cam.s : clamp(Math.min(vw() * 0.82 / f.w, vh() * 0.78 / f.h), min, Math.max(min, 2.6));
    const to = { s: z, x: vw() / 2 - o.x - z * (f.x + f.w / 2 - o.x), y: vh() / 2 - o.y - z * (f.y + f.h / 2 - o.y) };
    setCam(ice ? ice.hold(to) : to);
  }
  // Leave a free zoom near what was on screen, not back where it began.
  function settle() {
    if (ice) { setCam(rest()); return; }
    const o = origin(), q = (vh() / 2 - o.y - cam.y) / cam.s, room = freeH;
    const y = clamp(vh() / 2 - o.y - q, Math.min(vh() - o.y - room, -o.y), -o.y);
    setCam({ s: 1, x: 0, y }); cam.land = true;
  }
  function setZoom(id) {
    if (view.free) { view.free = false; if (!id) { view.zoom = null; settle(); return; } }
    view.zoom = id;
    const m = id && marks.find(k => k.id === id);
    const z = rest(); if (m) camOn(m); else if (cam.s !== z.s || cam.x !== z.x || cam.y !== z.y || cam.to) setCam(z);
  }
  /* Ctrl + scroll: zoom freely at the pointer, move to an edge to look around. */
  const land = () => { const d = -cam.y; Object.assign(cam, { s: 1, x: 0, y: 0, to: null, land: false }); applyCam(); if (Math.abs(d) > 0.5) window.scrollBy({ top: d, behavior: 'instant' }); const m = afterLand; afterLand = null; if (m) reveal(m); };
  let afterLand = null;
  function hold(c) {                                  // keep the page covering the window
    if (ice) return ice.hold(c);
    const o = origin(), W = document.body.offsetWidth || vw(), H = freeH || vh();
    const right = vw() - o.x - c.s * W, low = vh() - o.y - c.s * H;
    c.x = right < -o.x ? clamp(c.x, right, -o.x) : (right - o.x) / 2; c.y = clamp(c.y, Math.min(low, -o.y), -o.y);
    return c;
  }
  let freeH = 0;
  function zoomAt(x, y, factor) {
    if (!view.free) { if (factor <= 1 && cam.s === rest().s) return; freeH = Math.max(document.documentElement.scrollHeight / (cam.on ? cam.s : 1), document.body.offsetHeight, vh()); view.free = true; view.zoom = null; want.s = cam.s; }
    want.s = clamp(want.s * factor, rest().s, 6); want.px = x; want.py = y;
    cam.to = null;
  }
  const want = { s: 1, px: 0, py: 0 };
  function freeFrame(dt) {
    if (!view.free || cam.to) return;
    const z = rest().s;
    if (Math.abs(want.s - cam.s) > 0.002) {
      const s2 = lerp(cam.s, want.s, 1 - Math.exp(-dt / 70)), o = origin(), k = s2 / cam.s;
      const next = hold({ s: s2, x: want.px - o.x - k * (want.px - o.x - cam.x), y: want.py - o.y - k * (want.py - o.y - cam.y) });
      Object.assign(cam, next);
      if (want.s === z && cam.s < z * 1.004) { view.free = false; if (ice) setCam(rest(), true); else land(); return; }
      applyCam();
    } else if (cam.s > z * 1.01 && lastPointer.in && (presenting || tool === 'cursor') && !live) {
      const e = (v, size) => { const q = v / size; return q < 0.13 ? (0.13 - q) / 0.13 : q > 0.87 ? -(q - 0.87) / 0.13 : 0; };
      const dx = e(lastPointer.x - inset(), vw() - gap()), dy = e(lastPointer.y, vh());
      if (dx || dy) { Object.assign(cam, hold({ s: cam.s, x: cam.x + dx * dt * 1.1, y: cam.y + dy * dt * 1.1 })); applyCam(); }
    }
  }
  const zoomOut = () => { want.s = rest().s; want.px = vw() / 2; want.py = vh() / 2; };
  function onWheel(e) {
    if (ice && onUi(e) && !e.ctrlKey && !e.composedPath().some(x => topRoot.contains(x) && x.scrollHeight > x.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(x).overflowY))) { e.preventDefault(); return; }
    if (!open || onUi(e) || (!e.ctrlKey && !view.free && !ice)) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const unit = e.deltaMode ? 30 : 1;
    if (e.ctrlKey) zoomAt(e.clientX, e.clientY, Math.exp(-clamp(e.deltaY * unit, -120, 120) * (Math.abs(e.deltaY) < 30 ? 0.01 : 0.0026)));
    else if (view.free) { Object.assign(cam, hold({ s: cam.s, x: cam.x - e.deltaX * unit, y: cam.y - e.deltaY * unit })); applyCam(); }
  }

  // Bring a mark into the comfortable part of the screen.
  function reveal(m) {
    if (ice) return;
    if (cam.land) { afterLand = m; return; }          // still coming back from a free zoom
    const g = geom(m); if (!g) return;
    const cy = g.rect.y + g.rect.h / 2, cx = g.rect.x + g.rect.w / 2;
    if (view.zoom || cam.s !== 1) { if (cy < 60 || cy > vh() - 60 || cx < 60 || cx > vw() - 60) camOn(m, true); return; }
    const fits = g.rect.h < vh() * 0.8;
    if (fits ? (g.rect.y > vh() * 0.1 && g.rect.y + g.rect.h < vh() * 0.9) : (g.rect.y > 0 && g.rect.y < vh() * 0.3)) return;
    centre(resolve(m).el, g.rect, 'smooth', fits ? vh() / 2 : vh() * 0.1 + g.rect.h / 2);
  }

  /* --------------------------------------------------------------- presenting */
  const badge = () => {
    const text = presenting ? `${stepNo()}/${marks.filter((m, i) => !m.group || !i).length}` : '';
    send({ type: 'badge', text, hid: SharhGuard.on }); publish();
  };
  // What the notes window shows. Notes are never drawn on the page.
  function publish() {
    if (!open || !pageKey) return;
    const state = { type: 'state', key: pageKey, title: hooks.state?.() || document.title, presenting, cursor, steps: marks.map(m => ({ id: m.id, type: m.type, group: !!m.group, color: m.color, detail: m.type === 'text' ? m.text : m.target?.quote || '', note: m.note || '' })) };
    send(state);
  }
  const stepNo = () => marks.slice(0, cursor).filter((m, i) => !m.group || !i).length;
  async function startPresent(force) {
    if (presenting || seeking) return;
    if (!force && !marks.length && !stageKey) { toast(T('addFirst')); return; }
    finishText(true); melt(); openPop(null); sel = over = spot = null;
    if (!force && !warned && !stageKey) {             // make sure every step is still there before the recording depends on it
      const lost = marks.filter(m => m.target && !geom(m));
      if (lost.length) {
        toast(T('checking')); seeking = true; const y = scrollY; let gone = 0;
        for (const m of lost) { const ok = geom(m) || await seek(m, 900); rtOf(m).gone = !ok; if (!ok) gone++; }
        window.scrollTo({ top: y, behavior: 'instant' }); seeking = false;
        if (gone) { warned = true; toast(T('lost', gone)); ui(); return; }
      }
    }
    presenting = true; cursor = 0; live = false; setZoom(null); view = { focus: null, zoom: null, free: false };
    toastEl.classList.remove('on');
    hover = null; hooks.present?.(true); relayer(); ui(); badge();
  }
  // Go where the step was made and give the page a moment to load it.
  async function seek(m, ms) {
    const end = performance.now() + ms;
    if (m.at !== undefined) window.scrollTo({ top: m.at, behavior: 'instant' });
    while (performance.now() < end) { rtOf(m).tried = 0; if (geom(m)) return true; await new Promise(r => setTimeout(r, 90)); }
    return false;
  }
  function stopPresent(quiet) {
    melt(); presenting = live = false; if (inRun && !quiet) send({ type: 'run-stop' }); inRun = false;
    setZoom(null); view = { focus: null, zoom: null, free: false };
    hooks.present?.(false); relayer(); ui(); badge();
  }
  function syncPresent(from, to) {
    let f = null, z = null;
    for (const m of marks.slice(0, to)) {
      if (m.type === 'reset') f = z = null;
      else if (!geom(m)) continue;
      else {
        if (m.wide) f = null;
        if (m.flat) z = null;
        if (m.type === 'focus') f = m.id; else if (m.type === 'zoom') z = m.id;
      }
    }
    view.focus = f;
    const now = performance.now();
    marks.slice(from, to).forEach((m, k) => { const r = rtOf(m); r.still = false; r.t0 = now + k * 380; r.on = true; });
    if (z !== view.zoom || view.free) setZoom(z);
    relayer(); badge();
  }
  const beyond = dir => { if (shooting) return; if (inRun) send({ type: 'run-step', dir }); else hooks.end?.(dir); };
  function next() {
    if (seeking) return; melt();
    if (cursor >= marks.length) { beyond(1); return; }
    const from = cursor;
    do cursor++; while (cursor < marks.length && marks[cursor].group);
    const batch = marks.slice(from, cursor);
    const found = batch.filter(m => m.type === 'reset' || geom(m));
    if (!found.length) {
      const m = batch[0], y = scrollY; if (rtOf(m).gone) { next(); return; }
      cursor = from; seeking = true;
      seek(m, 1500).then(ok => { seeking = false; if (!presenting) return; if (!ok) { batch.forEach(b => { rtOf(b).gone = true; }); window.scrollTo({ top: y, behavior: 'instant' }); } next(); });
      return;
    }
    syncPresent(from, cursor);
    const lead = found.find(m => m.type !== 'reset');
    if (lead && !batch.some(m => m.type === 'zoom')) reveal(lead);
  }
  function prev() {
    melt();
    if (cursor <= 0) { beyond(-1); return; }
    do cursor--; while (cursor > 0 && marks[cursor].group);
    syncPresent(cursor, cursor);
    const lead = marks.slice(0, cursor).findLast(m => m.type !== 'reset');
    if (lead) reveal(lead);
  }
  function jump(id) {                                // from the notes window
    const i = marks.findIndex(m => m.id === id); if (i < 0) return;
    if (!presenting) { preview(marks[i]); return; }
    melt(); let to = i + 1; while (to < marks.length && marks[to].group) to++;
    let from = i; while (from > 0 && marks[from].group) from--;
    cursor = to; syncPresent(from, to); const lead = marks.slice(from, to).find(m => m.type !== 'reset' && geom(m)); if (lead && lead.type !== 'zoom') reveal(lead);
  }
  const playPause = () => { const v = mainVideo(); if (v) v.paused ? v.play() : v.pause(); return !!v; };
  function mainVideo() {
    let best = null, area = 0;
    for (const v of document.querySelectorAll('video')) {
      const r = v.getBoundingClientRect();
      const a = Math.max(0, Math.min(r.right, vw()) - Math.max(r.left, 0)) * Math.max(0, Math.min(r.bottom, vh()) - Math.max(r.top, 0));
      if (a > area) { area = a; best = v; }
    }
    return best;
  }

  /* --------------------------------------------------------------- rendering */
  const px = document.createElement('canvas'); px.width = px.height = 1;
  const pen2d = px.getContext('2d', { willReadFrequently: true });
  function isDark(el) {
    if (MEDIA.has(el.tagName)) return false;
    for (let e = el; e; e = e.parentElement) {
      const c = getComputedStyle(e).backgroundColor;
      pen2d.clearRect(0, 0, 1, 1); pen2d.fillStyle = c; pen2d.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = pen2d.getImageData(0, 0, 1, 1).data;
      if (a > 128) return 0.299 * r + 0.587 * g + 0.114 * b < 110;
    }
    return matchMedia('(prefers-color-scheme: dark)').matches && getComputedStyle(document.documentElement).colorScheme.includes('dark');
  }
  function relayer() {
    const fi = marks.findIndex(m => m.id === view.focus);
    if (fi < 0) return;                               // keep layers as they are while the focus fades out
    marks.forEach((m, i) => { const r = rt.get(m.id); if (r) { r.layer = i > fi ? above : below; if (r.dom && SHAPES.has(m.type) && r.dom.parentNode !== r.layer) r.layer.append(r.dom); } });
  }
  const SHAPES = new Set(['box', 'arrow', 'pen', 'text']);

  function boxPath(r, id) {
    // A confident marker-pen loop: near-straight sides that overshoot where they meet.
    let seed = 0; for (const c of id) seed = (seed * 31 + c.charCodeAt(0)) >>> 0;
    const j = k => ((((seed >> k) & 15) / 15) - 0.5) * 5 * cam.s;
    const q = Math.min(16 * cam.s, r.w / 4, r.h / 4), { x, y, w, h: t } = r;
    return `M${x + q * 0.4} ${y + j(1)}L${x + w - q} ${y + j(3)}Q${x + w} ${y} ${x + w + j(5)} ${y + q}L${x + w + j(7)} ${y + t - q}Q${x + w} ${y + t} ${x + w - q} ${y + t + j(9)}`
      + `L${x + q} ${y + t + j(11)}Q${x} ${y + t} ${x + j(13)} ${y + t - q}L${x + j(15)} ${y + q}Q${x} ${y - 2 * cam.s} ${x + q * 2.2} ${y - 3 * cam.s}`;
  }
  function penPath(p) {
    let d = `M${p[0][0]} ${p[0][1]}`;
    for (let i = 1; i < p.length - 1; i++) d += `Q${p[i][0]} ${p[i][1]} ${(p[i][0] + p[i + 1][0]) / 2} ${(p[i][1] + p[i + 1][1]) / 2}`;
    return d + `L${p.at(-1)[0]} ${p.at(-1)[1]}`;
  }
  const stroke = (path, d, w, p, color) => {
    path.setAttribute('d', d); path.setAttribute('stroke', color); path.setAttribute('stroke-width', w);
    path.setAttribute('stroke-dashoffset', 1 - p); path.style.visibility = p > 0.001 ? 'visible' : 'hidden';
  };
  const mkPath = () => s('path', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', pathLength: 1, 'stroke-dasharray': '1 1.1' });

  function draw(m, r, p, alpha) {
    const g = alpha > 0.001 ? geom(m) : null;
    if (!g) { if (r.dom && !r.hiddenNow) { r.dom.style.visibility = 'hidden'; for (const c of r.dom.querySelectorAll('path')) c.style.visibility = 'hidden'; r.hiddenNow = true; } return; }
    const k = cam.s;
    if (m.type === 'highlight') {
      if (r.dark === undefined) r.dark = m.dark ?? (ice ? ice.dark(g.rect) : isDark(r.el || document.body));
      if (!r.dom) (r.dark ? tint : ice ? iceInk : inkRoot).append(r.dom = h('div', { class: 'full' }));
      while (r.dom.children.length < g.lines.length) r.dom.append(h('div', { class: 'hl' }));
      while (r.dom.children.length > g.lines.length) r.dom.lastChild.remove();
      const rtl = m.target?.kind === 'text' && r.el && getComputedStyle(r.el).direction === 'rtl';
      const o = r.dom.parentNode === inkRoot ? inkAt : { x: 0, y: 0 }, total = g.lines.reduce((n, l) => n + l.w, 0);
      let left = total * p;
      g.lines.forEach((l, i) => {
        const e = r.dom.children[i], b = m.target?.kind === 'region' || !m.target && !m.lines ? l : { x: l.x - 3 * k, y: l.y - 1 * k, w: l.w + 6 * k, h: l.h + 2 * k };
        const f = clamp(left / l.w, 0, 1); left -= l.w;
        e.style.transform = `translate(${(rtl ? b.x + b.w * (1 - f) : b.x) - o.x}px,${b.y - o.y}px)`;
        e.style.width = b.w * f + 'px'; e.style.height = b.h + 'px';
        e.style.background = r.dark ? m.color : `color-mix(in srgb, ${m.color} ${m.color === COLORS[0] ? 80 : 50}%, white)`;
      });
      alpha *= r.dark ? 0.42 : 1;
    } else if (m.type === 'blur') {
      if (!r.dom) patches.append(r.dom = h('div', { class: 'patch' }));
      const b = grow(g.rect, 4 * k), n = 16 * (1 - p) * Math.max(1, k * 0.8);
      r.dom.style.transform = `translate(${b.x}px,${b.y}px)`; r.dom.style.width = b.w + 'px'; r.dom.style.height = b.h + 'px';
      r.dom.style.backdropFilter = n > 0.2 ? `blur(${n.toFixed(1)}px)` : 'none';
    } else if (m.type === 'text') {
      if (!r.dom) { (r.layer || above).append(r.dom = h('div', { class: 'label', dir: 'auto' }, m.text)); paintLabel(r.dom, m.color); }
      const from = settings.anim === 'lively' ? 0.45 : 0.85, z = k * (m.fs || 1), q = from + (1 - from) * p, w = r.dom.offsetWidth * z * (1 - q) / 2, t = r.dom.offsetHeight * z * (1 - q) / 2;
      r.dom.style.transform = `translate(${g.pts[0][0] + w}px,${g.pts[0][1] + t}px) scale(${z * q})`;
      alpha *= clamp(p * 1.6, 0, 1);
    } else {
      if (!r.dom) (m.draft ? drafts : r.layer || above).append(r.dom = s('svg', { class: 'full' }, mkPath(), mkPath()));
      const [a, b] = r.dom.children;
      let w = 5 * k * (m.th || (m.draft ? settings.thick / 100 : 1));
      if (settings.anim === 'lively' && !r.still && r.on) { const u = (performance.now() - r.t0 - dur(m.type) * 0.8) / 420; if (u > 0 && u < 1) w *= 1 + 0.8 * Math.sin(Math.PI * u); }
      p = clamp(p, 0, 1);
      if (m.type === 'box') stroke(a, boxPath(grow(g.rect, m.target?.kind === 'region' ? 0 : 8 * k), m.id), w, p, m.color);
      else if (m.nib) m.nib.shape(w).forEach((d, i) => { const e = r.dom.children[i]; if (r['d' + i] !== d) { e.setAttribute('d', r['d' + i] = d); e.setAttribute('fill', m.color); e.setAttribute('stroke', 'none'); } });
      else if (m.type === 'pen' && g.pts[0].length > 2) {   // pressed: a filled outline, made again only when something changed
        const key = [g.pts[0][0], g.pts[0][1], g.rect.w, g.rect.h, g.pts.length, w, p, m.color].join();
        if (r.key !== key || r.from !== m.target.pts) {
          r.key = key; r.from = m.target.pts;
          a.setAttribute('d', SharhPen.outline(g.pts, w, p)); a.setAttribute('fill', m.color); a.setAttribute('stroke', 'none');
        }
        a.style.visibility = p > 0.001 ? 'visible' : 'hidden';
      } else if (m.type === 'pen') stroke(a, penPath(g.pts), w, p, m.color);
      else {
        const [[x1, y1], [x2, y2]] = g.pts, len = Math.hypot(x2 - x1, y2 - y1) || 1;
        const cx = (x1 + x2) / 2 + (y2 - y1) * 0.16, cy = (y1 + y2) / 2 - (x2 - x1) * 0.16;
        const an = Math.atan2(y2 - cy, x2 - cx), L = Math.min((12 + 2 * w / k) * k, len * 0.45);
        const tipAt = q => `${x2 - L * Math.cos(an + q)} ${y2 - L * Math.sin(an + q)}`;
        stroke(a, `M${x1} ${y1}Q${cx} ${cy} ${x2} ${y2}`, w, clamp(p / 0.75, 0, 1), m.color);
        stroke(b, `M${tipAt(0.52)}L${x2} ${y2}L${tipAt(-0.52)}`, w, clamp((p - 0.7) / 0.3, 0, 1), m.color);
      }
    }
    r.dom.style.visibility = 'visible'; r.dom.style.opacity = alpha; r.hiddenNow = false;
  }

  function drawFocus(now) {
    const m = marks.find(k => k.id === view.focus), g = m && geom(m), id = g ? m.id : null;
    if (id !== hole.id) { hole.id = id; hole.t0 = now; hole.from = hole.a > 0.02 && hole.cur ? hole.cur : { x: -40, y: -40, w: vw() + 80, h: vh() + 80 }; hole.aFrom = hole.a; }
    const t = clamp((now - hole.t0) / dur('focus'), 0, 1), e = ease(t);
    hole.a = lerp(hole.aFrom, id ? 1 : 0, easeOut(t));
    if (hole.a < 0.004) { focusEl.style.visibility = 'hidden'; hole.cur = null; return; }
    if (g) {
      const to = grow(g.rect, 12 * cam.s), f = hole.from;
      hole.cur = { x: lerp(f.x, to.x, e), y: lerp(f.y, to.y, e), w: Math.max(2, lerp(f.w, to.w, e)), h: Math.max(2, lerp(f.h, to.h, e)) };
    }
    const c = hole.cur, q = Math.min(14 * cam.s, c.w / 2, c.h / 2);
    focusEl.style.visibility = 'visible';
    focusEl.style.opacity = hole.a;
    focusEl.style.background = `rgba(9,10,13,${settings.dim / 100})`;
    focusEl.style.backdropFilter = settings.blur ? `blur(${settings.blur}px)` : 'none';
    focusEl.style.clipPath = `path(evenodd,"M${inset()} 0H${innerWidth}V${vh()}H${inset()}Z M${c.x + q} ${c.y}H${c.x + c.w - q}A${q} ${q} 0 0 1 ${c.x + c.w} ${c.y + q}V${c.y + c.h - q}A${q} ${q} 0 0 1 ${c.x + c.w - q} ${c.y + c.h}H${c.x + q}A${q} ${q} 0 0 1 ${c.x} ${c.y + c.h - q}V${c.y + q}A${q} ${q} 0 0 1 ${c.x + q} ${c.y}Z")`;
  }

  let inkAt = { x: 0, y: 0 };                       // where the ink's own box begins; not at the corner inside a page dialog that is moved by a transform
  let hover = null, hoverRect = null, lastCheck = 0, lastCover = 0, lastFrame = 0, framePass = null, frameOver = null;
  function frame() {
    if (!open) return;
    requestAnimationFrame(frame);
    const now = performance.now(), dt = Math.min(60, now - lastFrame); lastFrame = now;
    if (now - lastCheck > 500) {
      lastCheck = now;
      if (store && !chrome.runtime?.id) { store = null; api.toggle(); return; }   // Sharh was updated under us: leave the page clean
      if (!calm.busy && (stale || topHost.parentNode !== calm.home(MEDIA))) mount();
      if (pop === 'guard') { guardNow.textContent = T('guardNow', SharhGuard.count()); drawBrain(); }
      if (currentKey() !== pageKey) load();           // single-page apps change URL without reloading
    }
    if (!topHost.isConnected) mount();
    if (editing) { const s = topRoot.getSelection?.(); if (s?.anchorNode && editing.el.contains(s.anchorNode)) editing.caret = [s.anchorNode, s.anchorOffset]; }   // a page dialog that closes around the label loses it
    if (ice && now - lastCover > 100) { lastCover = now; ice.cover(); }
    inkAt = inkHost.parentNode === document.documentElement ? { x: 0, y: 0 } : R(inkHost.getBoundingClientRect());
    if (cam.to) {
      const t = clamp((now - cam.t0) / dur('zoom'), 0, 1), e = settings.anim === 'lively' ? 1 + 1.9 * (t - 1) ** 3 + 0.9 * (t - 1) ** 2 : easeInOut(t), { from, to } = cam;
      cam.s = lerp(from.s, to.s, e); cam.x = lerp(from.x, to.x, e); cam.y = lerp(from.y, to.y, e);
      if (t === 1) { Object.assign(cam, to); cam.to = null; if (cam.land) land(); }
      applyCam();
    }
    freeFrame(dt);
    marks.forEach((m, i) => {
      if (m.type === 'focus' || m.type === 'zoom' || m.type === 'reset') return;
      const r = rtOf(m), on = presenting ? i < cursor : true;
      if (m.type === 'blur') {
        const shown = presenting ? on : !!m.shown;
        if (shown !== r.shown) { if (r.shown !== undefined && !r.still && r.t0 < now - 2000) r.t0 = now; r.shown = shown; }
        const t = r.still ? 1 : clamp((now - r.t0) / dur('blur'), 0, 1);
        draw(m, r, shown ? easeOut(t) : 0, 1);
        return;
      }
      if (on !== r.on) { r.on = on; if (!on) r.off = now; else if (!presenting) r.still = true; }
      if (on) draw(m, r, r.still ? 1 : (m.type === 'text' ? ease : easeOut)(clamp((now - r.t0) / dur(m.type), 0, 1)), 1);
      else draw(m, r, 1, 1 - clamp((now - (r.off ?? 0)) / 180, 0, 1));
    });
    if (draft) draw(draft, rtOf(draft), 1, 1);
    drawFocus(now);
    // An embedded player swallows mouse movement. A clear sheet over it keeps the cursor look alive until it is clicked.
    const guard = frameOver?.isConnected && frameOver !== framePass && settings.look !== 'normal' && !live && (presenting || tool === 'cursor') ? frameOver.getBoundingClientRect() : null;
    shield.style.display = guard ? 'block' : 'none';
    if (guard) { shield.style.transform = `translate(${guard.x}px,${guard.y}px)`; shield.style.width = guard.width + 'px'; shield.style.height = guard.height + 'px'; shield.style.cursor = cur.css; }
    cur.draw(now, dt);
    drawHints(now);
    const hr = hoverRect || (hover && (ice || hover.isConnected) ? grow(boxOf(hover), 3) : null);
    hoverEl.style.display = hr && !presenting && !bare ? 'block' : 'none';
    if (hr) { hoverEl.style.transform = `translate(${hr.x}px,${hr.y}px)`; hoverEl.style.width = hr.w + 'px'; hoverEl.style.height = hr.h + 'px'; }
  }

  /* ------------------------------------------------------------------- input */
  function setTool(id) { finishText(true); tool = id; hover = null; sel = over = spot = null; at = id === 'edit' && lastPointer.in ? { ...lastPointer } : null; pop = null; live = false; ui(); }
  function setLook(k) { set(x => { x.look = k; }); }
  function setLive(on) { live = on; if (!on) cur.inkEnd(); else toast(T('inkOn')); hover = null; ui(); }
  function openPop(id) {
    if (id && desk.pop(id)) return;
    pop = pop === id ? null : id; ui();
    if (pop === 'guard') send({ type: 'ai-check' });
    if (pop === 'save') { xBtn.hidden = !Sharh.xPost(location.href); projects = []; drawProjects(); send({ type: 'projects', key: pageKey }).then(p => { projects = p || []; drawProjects(); }); }
  }
  function drawProjects() {
    projList.replaceChildren(...projects.map(p => {
      const b = h('button', { type: 'button', onclick: () => savePage(p) }, icon(p.has ? 'check' : 'plus'), h('span', { dir: 'auto' }, p.name || T('untitled')));
      b.setAttribute('aria-pressed', !!p.has); return b;
    }));
    projList.hidden = !projects.length;
  }
  const replay = () => { const now = performance.now(); let n = 0; for (const m of marks) { const g = SHAPES.has(m.type) || m.type === 'highlight' ? geom(m) : null; if (g && g.rect.y < vh() && g.rect.y + g.rect.h > 0) { const r = rtOf(m); r.still = false; r.t0 = now + 120 * n++; } } hole.id = null; hole.a = 0; };
  function setColor(c) { settings.color = c; if (editing) paintLabel(editing.el, c); saveSettings(); ui(); }
  const typing = e => {
    const el = e.composedPath()[0];
    return el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
  };
  const writes = el => !el.readOnly && !/^(SELECT)$/.test(el.tagName) && !(el.tagName === 'INPUT' && /^(checkbox|radio|button|submit|reset|range|color|file|image)$/.test(el.type));   // letters land in it
  // Alt and the letter chooses a tool from anywhere, also while the cursor is in one of the page's text boxes.
  const quick = code => { const t = TOOLS.find(x => x[1] === code); return t ? () => { if (topRoot.activeElement && t[0] === 'edit') topRoot.activeElement.blur(); setTool(t[0]); } : code === 'KeyJ' && !stageKey ? freeze : null; };
  const MAC = /mac/i.test(navigator.userAgentData?.platform || navigator.platform);
  let inBox = false;
  function keyHints() {                                  // the toolbar says so while it matters
    let el = document.activeElement; while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
    const now = !!el && el !== topHost && !topRoot.contains(el) && typing({ composedPath: () => [el] }) && writes(el) && !ice; if (now === inBox) return; inBox = now;
    for (const [b, k] of [...TOOLS.map(([id, , k]) => [toolBtns[id], k]), [iceBtn, 'J']]) b.lastChild.textContent = inBox ? (MAC ? '⌥' : 'Alt ') + k : k;
    bar.classList.toggle('alt', inBox);
  }
  const lookKey = n => { const k = LOOKS[n - 1]; if (k) setLook(settings.look === k ? 'normal' : k); return !!k; };
  // Pages must not react to keys typed into Sharh's own boxes.
  function onKey(e) {
    if (!open || e.isComposing) return;
    if (dock.dragging) { e.preventDefault(); e.stopImmediatePropagation(); if (e.code === 'Escape') dock.cancel(); return; }
    if (e.code === 'Escape') dock.hush();
    // Key codes, not characters, so shortcuts keep working on an Arabic keyboard layout.
    const code = e.code, eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (editing) {
      if (code === 'Escape') { eat(); finishText(false); }
      else if (code === 'Enter' && !e.shiftKey) { eat(); finishText(true); }
      else e.stopImmediatePropagation();
      return;
    }
    const digit = /^(?:Digit|Numpad)(\d)$/.exec(code)?.[1], mine = e.composedPath().includes(topHost), box = typing(e) && e.composedPath()[0];
    if (presenting) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (digit > 0 && lookKey(+digit)) { eat(); return; }
      if (code === 'KeyC') { eat(); setLook(LOOKS[(LOOKS.indexOf(settings.look) + 1) % LOOKS.length]); return; }
      if (code === 'KeyD') { eat(); setLive(!live); return; }
      if (code === 'KeyG') { eat(); grab(); return; }
      if (code === 'KeyJ' && !stageKey) { eat(); freeze(); return; }
      if (code === 'Escape' && ice && !live) { eat(); melt(); return; }
      if (code === 'KeyX' && !stageKey) { eat(); if (e.shiftKey) guardWord(); else if (!hiding()) guardFlip(); return; }   // on camera it can only be switched on
      if (code === 'Escape' && live) { eat(); setLive(false); return; }
      if (code === 'Escape' && view.free) { eat(); zoomOut(); return; }
      if (['ArrowRight', 'ArrowDown', 'PageDown', 'Enter'].includes(code) || (code === 'Space' && !e.shiftKey)) { eat(); if (!e.repeat) next(); }
      else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(code) || code === 'Space') { eat(); if (!e.repeat) prev(); }
      else if (code === 'KeyK') { eat(); playPause(); }
      else if (code === 'Escape' && !document.fullscreenElement) { eat(); stopPresent(); }
      return;
    }
    if (quick(code) && !e.ctrlKey && !e.metaKey && !e.shiftKey && !(mine && box) && (e.altKey ? !e.getModifierState('AltGraph') : box && !writes(box))) { eat(); if (!e.repeat) quick(code)(); return; }
    if (box && !(ice && !mine)) {                     // while frozen, the page's own boxes are out of sight and get no letters
      if (!mine) return;
      const el = box;
      if (code === 'Escape') { eat(); el.blur(); openPop(null); return; }
      if (el.type === 'text' || el.tagName === 'TEXTAREA') return;   // quiet.js keeps it from the page
      if (/^Arrow|^Tab$|^Space$|^Home$|^End$/.test(code)) return;
    }
    if (mine && dock.key(e)) { eat(); return; }
    const row = e.composedPath()[0]?.classList?.contains('row') && marks.find(m => m.id === e.composedPath()[0].dataset.id);
    if (row && !e.ctrlKey && !e.metaKey && !e.altKey) {   // a line in the list of steps
      if (code === 'Enter' || code === 'Space') { eat(); pickRow(row); return; }
      if (code === 'ArrowUp' || code === 'ArrowDown') { eat(); e.composedPath()[0][code === 'ArrowUp' ? 'previousElementSibling' : 'nextElementSibling']?.focus(); return; }
      if ((code === 'Delete' || code === 'Backspace') && !e.shiftKey) { eat(); del(row); return; }
    }
    if ((e.ctrlKey || e.metaKey) && code === 'KeyZ' && marks.length + history.length + future.length) { eat(); e.shiftKey ? redo() : undo(); return; }
    if ((e.ctrlKey || e.metaKey) && code === 'KeyY' && marks.length + history.length + future.length) { eat(); redo(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) { if (ice && box && !mine && /^Key[VX]$/.test(code)) eat(); return; }
    if (code === 'Enter' && e.composedPath()[0]?.tagName === 'BUTTON' && e.composedPath().includes(topHost)) return;
    if (code === 'Delete' || code === 'Backspace') {  // the chosen mark, or the one under the pointer, with any tool
      if (e.shiftKey) { if (marks.length) { eat(); clearAll(); } return; }
      const m = marks.find(k => k.id === sel && geom(k)) || (tool === 'edit' ? marks.find(k => k.id === over) : lastPointer.in && hit(lastPointer.x, lastPointer.y)); if (m && !drag) { eat(); del(m); } return;
    }
    if (tool === 'edit' && !live && !drag && !e.composedPath().includes(topHost)) {
      const far = e.shiftKey ? 10 : 1, by = { ArrowLeft: [-far, 0], ArrowRight: [far, 0], ArrowUp: [0, -far], ArrowDown: [0, far] }[code], size = { Equal: 1.1, NumpadAdd: 1.1, Minus: 1 / 1.1, NumpadSubtract: 1 / 1.1 }[code];
      if (code === 'Tab' ? tabTo(e.shiftKey ? -1 : 1) : by ? nudge(...by) : size && grade(size)) { eat(); return; }
      if (code === 'F2') { const m = marks.find(k => k.id === sel); if (m?.type === 'text') { eat(); rewrite(m); } return; }
    }
    if (quick(code)) { eat(); if (!e.repeat) quick(code)(); return; }
    if (digit > 0 && e.shiftKey) { if (lookKey(+digit)) eat(); return; }
    if (digit > 0 && palette()[digit - 1]) { eat(); if (sel) recolor(palette()[digit - 1]); else setColor(palette()[digit - 1]); return; }
    if (digit === '0') { eat(); addReset(); return; }
    if ((code === 'ArrowUp' || code === 'ArrowDown') && PICK.has(tool) && hover) {
      eat(); widen = clamp(widen + (code === 'ArrowUp' ? 1 : -1), 0, 12);
      const r = lastPointer; hover = pick(r.x, r.y); return;
    }
    if (code === 'KeyS') { eat(); if (desk.pop('steps')) return; panelOpen = !panelOpen; ui(); }
    else if (code === 'KeyM') { eat(); if (desk.flip()) { barHidden = false; ui(); return; } if (!barHidden) toast(T('hidden')); barHidden = !barHidden; ui(); }
    else if (code === 'KeyO') { eat(); if (desk.away) return; if (barHidden) { barHidden = false; ui(); } else dock.shrink(); }
    else if (code === 'KeyC') { eat(); openPop('cursor'); }
    else if (code === 'KeyL' && !stageKey && !trial) { eat(); openPop('save'); }
    else if (code === 'KeyX' && !stageKey) { eat(); if (e.shiftKey) guardWord(); else guardFlip(); }
    else if (code === 'KeyI' && !stageKey) { eat(); openPop('ai'); }
    else if (code === 'KeyN') { eat(); send({ type: 'notes' }); }
    else if (code === 'KeyG') { eat(); grab(); }
    else if (code === 'KeyD') { eat(); setLive(!live); }
    else if (code === 'KeyK') { if (playPause()) eat(); }
    else if (code === 'Enter') { eat(); startPresent(); }
    else if (code === 'Escape') {
      if (!drag && !pop && !live && !sel && !ice && !view.free && !view.focus && !view.zoom && tool === 'cursor') return;   // nothing of ours to leave, so the page may close its own window
      eat();
      if (drag?.edit) { const moved = drag.moved; drag = null; if (moved) { undo(); future = future.slice(0, -1); } ui(); }
      else if (drag) { drag = null; hoverRect = null; rubbed.clear(); setDraft(null); }
      else if (pop) openPop(null);
      else if (live) setLive(false);
      else if (sel) { sel = spot = null; ui(); }
      else if (ice) melt();
      else if (view.free) zoomOut();
      else if (view.focus || view.zoom) { view.focus = null; setZoom(null); }
      else setTool('cursor');
    } else if (ice && !mine && (e.key?.length === 1 || /^(Arrow|Page|Home$|End$|Tab$|Backspace$|Delete$)/.test(code))) eat();   // nothing may scroll or change under the picture
  }
  const lastPointer = { x: 0, y: 0, in: false };
  const onMove = e => { lastPointer.x = e.clientX; lastPointer.y = e.clientY; lastPointer.in = !onUi(e); if (e.pointerType !== 'touch') cur.move(e, onUi(e)); };
  const onDown = e => { cur.press(e, onUi(e)); if (e.composedPath()[0] === shield) framePass = frameOver; };
  const onUp = () => cur.release();
  const onMenu = e => { if (e.composedPath()[0] === catcher && (e.pointerType === 'pen' || e.pointerType === 'touch' || turn.resting)) { e.preventDefault(); e.stopImmediatePropagation(); } };   // the pen's side button, or a long press while drawing
  const onOver = e => {
    const el = e.composedPath()[0];
    if (el === shield) return;
    if (el?.tagName === 'IFRAME') { frameOver = el; if (el === framePass || settings.look === 'normal') cur.outside(); } else { frameOver = framePass = null; }
  };
  const onOut = e => { if (!e.relatedTarget) { lastPointer.in = false; cur.leave(); } };
  // Clicking an embedded player moves keyboard focus into it; take it back so the arrow keys still step.
  const onBlur = () => { dock.cancel(); setTimeout(() => { if (open && presenting && document.activeElement?.tagName === 'IFRAME') { document.activeElement.blur(); window.focus(); } }, 250); };
  // The window, its zoom, its scroll bars or the size of something open changed. This runs before the page is painted, so nothing is seen out of place.
  const fitting = new ResizeObserver(() => { if (open && topHost.clientWidth) { dock.place(); arrange(); } }); for (const e of [tint, settingsEl, cursorEl, saveEl, aiEl, guardEl]) fitting.observe(e);
  const onStore = c => { if (c.dock?.newValue && c.dock.newValue.by !== me && !dock.dragging) { dock.load(c.dock.newValue); if (open) ui(); } if (c.ai && open && !stageKey) { brain = c.ai.newValue || null; applyGuard(); ui(); } const g = c.settings?.newValue && Sharh.merge(c.settings.newValue).guard; if (g && open && !stageKey && JSON.stringify(g) !== JSON.stringify(settings.guard)) { melt(); settings.guard = g; applyGuard(); ui(); } };   // changed in another tab
  const onFs = () => { if (open) { if (document.fullscreenElement) calm.note({ target: document.fullscreenElement, newState: 'open' }); mount(); } };
  const onTop = e => { if (e.target === topHost || e.target.dataset?.sharh || !e.target.matches?.('dialog,[popover]')) return; calm.note(e); if (calm.busy) stale = true; else mount(); };   // the page put something on top, or took it away
  const onSize = () => melt('iceSize');

  /* -------------------------------------------------------- pictures and saving */
  // Take the tools off the screen, let the page paint, do the thing, put them back.
  async function without(everything, fn) {
    const hosts = !everything ? [] : ice ? [...topRoot.children].filter(x => x !== ice.el) : [topHost, inkHost];
    bare = true; ui(); toastEl.classList.remove('on'); for (const x of hosts) x.style.setProperty('display', 'none', 'important');
    await new Promise(r => setTimeout(r, 180));
    try { return await fn(); } finally { bare = false; for (const x of hosts) if (x === topHost || x === inkHost) x.style.setProperty('display', 'block', 'important'); else x.style.removeProperty('display'); ui(); }
  }
  let pending = null;
  async function capture(everything, run) {
    const got = await without(everything, run);
    if (got?.error === 'permission') { pending = () => capture(everything, run); send({ type: 'arm' }); toast(T('shotAgain')); return null; }
    return got;
  }
  async function grab() {
    if (bare) return;
    const got = await capture(false, () => send({ type: 'grab' }));
    if (!got?.url) { if (got) toast(T('failed')); return; }
    const name = (document.title || 'page').replace(/[\\/:*?"<>|\n]+/g, ' ').trim().slice(0, 60), d = new Date(), two = n => String(n).padStart(2, '0');
    const blob = await (await fetch(got.url)).blob().catch(() => null) ;
    const href = blob ? URL.createObjectURL(blob) : got.url;
    const a = h('a', { href, download: `${name} ${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}.${two(d.getMinutes())}.${two(d.getSeconds())}.png` });
    topRoot.append(a); a.click(); a.remove(); if (blob) setTimeout(() => URL.revokeObjectURL(href), 20000);
    toast(T('grabbed'));
  }
  /* One picture per step, in one ZIP: for a carousel, a thread or slides. */
  async function pictures() {
    if (presenting || seeking || shooting || !marks.length) return;
    const first = await capture(false, () => send({ type: 'grab' })); if (!first?.url) { if (first) toast(T('failed')); else pending = () => pictures(); return; }
    await startPresent(true); shooting = bare = true; ui();
    const wait = ms => new Promise(r => setTimeout(r, ms)), files = [], total = marks.length; let failed = false;
    try {
      while (presenting && cursor < total) {
        const was = cursor; next(); for (let n = 0; seeking && n < 60; n++) await wait(100);
        if (cursor === was || !presenting) break;
        await wait(Math.max(...marks.slice(was, cursor).map(m => dur(m.type))) + 380 * (cursor - was - 1) + 750);   // let the movement finish
        const got = await send({ type: 'grab' }); if (!got?.url) { failed = true; break; }
        files.push([`${String(files.length + 1).padStart(2, '0')}.png`, new Uint8Array(await (await fetch(got.url)).arrayBuffer())]);
      }
    } catch { failed = true; }
    const stopped = !presenting; shooting = bare = false; if (presenting) stopPresent(true); ui();
    if (failed) { toast(T('failed')); return; } if (stopped || !files.length) return;
    saveFile(Sharh.zip(files), 'zip'); toast(T('picsDone', files.length));
  }
  function saveFile(blob, kind) {
    const name = (document.title || 'page').replace(/[\\/:*?"<>|\n]+/g, ' ').trim().slice(0, 60), d = new Date(), two = n => String(n).padStart(2, '0');
    const href = URL.createObjectURL(blob), a = h('a', { href, download: `${name} ${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}.${two(d.getMinutes())}.${two(d.getSeconds())}.${kind}` });
    topRoot.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(href), 20000);
  }

  /* ------------------------------------------------------------------- freeze */
  let frozenAt = null;                                // the zoom and the marks at that moment
  async function freeze() {
    if (ice) { melt(); return; }
    if (icing || bare || shooting || seeking || stageKey) return;
    icing = true; finishText(true); const wait = ms => new Promise(r => setTimeout(r, ms));
    if (cam.to) { Object.assign(cam, cam.to); cam.to = null; applyCam(); if (cam.land) land(); }
    let got = null, made = null;
    // Only made invisible: taking the tools away would put the mouse back on the page, and a hover menu would close.
    const see = v => { for (const x of [topHost, inkHost]) x.style.setProperty('opacity', v, 'important'); };
    try {
      for (let i = 0; i < 12 && SharhGuard.on && SharhGuard.waiting; i++) await wait(100);   // names the AI is still checking
      SharhGuard.sweep(); see('0');
      await new Promise(r => { requestAnimationFrame(() => requestAnimationFrame(r)); setTimeout(r, 300); }); await wait(60);
      const shot = { snap: SharhFreeze.snap(), hidden: SharhFreeze.covers(), cam: { ...cam }, o: origin() };
      got = await send({ type: 'grab' });
      if (got?.url && open) made = await SharhFreeze.make(got.url, shot);
    } catch { /* no picture */ } finally { see('1'); icing = false; }
    if (!open) return;
    if (got?.error === 'permission') { pending = () => freeze(); send({ type: 'arm' }); toast(T('shotAgain')); return; }
    if (!made) { toast(T('failed')); return; }
    for (const m of marks) { const r = resolve(m); if (r?.parts) r.ice = rectsOf(r.parts); }
    drag = null; hoverRect = hover = null; setDraft(null);
    ice = made; frozenAt = { zoom: view.zoom, free: view.free, ids: new Set(marks.map(m => m.id)) };
    iceInk.before(ice.el); iceInk.style.mixBlendMode = 'multiply'; iceInk.append(...inkRoot.childNodes);
    ui(); toast(T('frozen'));
  }
  // Back to the living page. Marks made on something that has closed since come back when it opens again.
  function melt(why) {
    if (!ice) return;
    const was = ice; ice = null; was.el.remove(); iceInk.style.mixBlendMode = ''; inkRoot.append(...iceInk.childNodes);
    drag = null; hoverRect = hover = null; setDraft(null);
    Object.assign(cam, was.cam, { to: null, land: false }); applyCam(); want.s = cam.s; view.free = frozenAt.free;
    view.zoom = marks.some(m => m.id === frozenAt.zoom) ? frozenAt.zoom : null;
    for (const r of rt.values()) { delete r.ice; r.tried = 0; if (r.el && !r.el.isConnected) r.el = r.parts = null; }
    const lost = marks.filter(m => m.target && !frozenAt.ids.has(m.id) && !geom(m)).length;
    ui(); if (lost) toast(T('meltLost', lost)); else if (why) toast(T(why));
  }

  /* ---------------------------------------------------------- steps from any AI */
  async function askAi() {
    const page = SharhGuard.clean(document.body.innerText).replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim(), text = Sharh.brief({ title: SharhGuard.clean(document.title), url: location.origin + location.pathname, goal: goalIn.value.trim(), page });
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; }
    catch { const t = h('textarea', { value: text, style: 'position:fixed;opacity:0' }); topRoot.append(t); t.select(); try { ok = document.execCommand('copy'); } catch { /* blocked */ } t.remove(); }
    toast(T(ok ? 'aiCopied' : 'failed'));
  }
  // The visible words of the page as one searchable line, with a way back from each letter to its place.
  function pageLine() {
    let line = ''; const at = [];
    let block = null;
    for (const n of textNodes(document.body)) {
      const p = n.parentElement; if (!p || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|TEXTAREA)$/.test(p.tagName) || !n.data.trim() || !p.checkVisibility?.({ visibilityProperty: true })) continue;
      const b = blockOf(p); if (b !== block) { block = b; if (line && !line.endsWith(' ')) { line += ' '; at.push(null); } }
      for (let i = 0; i < n.length; i++) {
        const c = Sharh.plain(n.data[i]); if (!c || (c === ' ' && (!line || line.endsWith(' ')))) continue;
        line += c; at.push([n, i]);
      }
    }
    return { line, at };
  }
  function blockOf(el) { while (el.parentElement && el !== document.body && getComputedStyle(el).display.startsWith('inline')) el = el.parentElement; return el; }
  function useAnswer() {
    const plan = Sharh.readPlan(answerIn.value);
    if (!plan) { toast(T('aiBad')); return; }
    const { line, at } = pageLine(); let from = 0, lost = 0, focusOn = null, zoomOn = null; const made = [];
    const find = quote => {
      const words = Sharh.plain(quote).trim().replace(/^[\s"'.,…]+|[\s"'.,…]+$/g, '').split(' ').filter(Boolean);
      for (const n of new Set([words.length, Math.ceil(words.length * 0.6)])) {
        if (n < words.length && n < 4) continue;
        const q = words.slice(0, n).join(' '); if (!q) return null;
        let i = line.indexOf(q, from); if (i < 0) i = line.indexOf(q); if (i < 0) continue;
        let a = i, z = i + q.length - 1; while (!at[a]) a++; while (!at[z]) z--;
        from = i; return { a: { node: at[a][0], off: at[a][1] }, b: { node: at[z][0], off: at[z][1] + 1 } };
      }
      return null;
    };
    for (const p of plan) {
      const base = { id: uid(), color: settings.color, th: settings.thick / 100, note: p.say || undefined };
      if (p.type === 'reset') { if (made.length && made.at(-1).type !== 'reset') { made.push({ ...base, type: 'reset', target: null, wide: true, flat: true }); focusOn = zoomOn = null; } continue; }
      const spot = find(p.text), words = spot && textTarget(spot.a, spot.b), got = words && textParts(words); if (!got?.parts.length) { lost++; continue; }
      const block = blockOf(got.el), r = bounds(lineRects(got.parts)), b = boxOf(block), part = words.full.length < block.textContent.trim().length * 0.6;
      const area = (kind, pts) => ({ kind, sel: selectorOf(block), print: printOf(block), frac: false, pts: pts.map(q => toAnchor({}, b, q)) });
      const m = { ...base, type: p.type, wide: !focusOn?.contains(got.el), flat: !zoomOn?.contains(got.el), at: Math.max(0, Math.round(scrollY + r.y + r.h / 2 - vh() / 2)) };
      if (m.wide) focusOn = null; if (m.flat) zoomOn = null;
      if (p.type === 'highlight') m.target = words;
      else if (p.type === 'text') { m.text = p.label; m.fs = settings.label / 100; const room = vw() - (b.x + b.w) > 60 + p.label.length * 12; m.target = area('pts', [room ? [b.x + b.w + 24, r.y - 6] : [r.x, r.y + r.h + 10]]); }
      else if (part && (p.type === 'box' || p.type === 'blur')) { const g = grow(r, p.type === 'box' ? 7 : 1); m.target = area('region', [[g.x, g.y], [g.x + g.w, g.y + g.h]]); }
      else m.target = elTarget(block);
      if (p.type === 'focus') { m.wide = true; focusOn = block; } if (p.type === 'zoom') { m.flat = true; zoomOn = block; }
      made.push(m);
    }
    if (!made.some(m => m.type !== 'reset')) { toast(T('aiNone')); return; }
    snapshot(); marks = [...marks, ...made]; for (const m of made) rtOf(m).still = rtOf(m).on = true;
    answerIn.value = ''; pop = null; panelOpen = true; changed();
    const n = made.length; toast(lost ? T('aiSome', n, lost) : T('aiDone', n), T('undo'), undo);
  }
  async function savePage(p) {
    const had = p.has;
    const got = had ? await send({ type: 'unsave', projectId: p.id, key: pageKey })
      : await without(false, () => send({ type: 'save', projectId: p.id, name: p.name, url: location.href, title: document.title }));
    toast(got?.name ? T(had ? 'unsaved' : 'saved', got.name) : T('failed'));
    projects = (await send({ type: 'projects', key: pageKey })) || projects; drawProjects();
  }
  async function addShot() {
    openPop(null);
    const got = await capture(true, () => send({ type: 'shot', title: document.title, url: location.href }));
    if (got) toast(got.name ? T('shotOk', got.name) : T('failed'));
  }
  async function addX() {
    openPop(null); const x = Sharh.xPost(location.href);
    const got = await send({ type: 'x', xid: x[2], title: '@' + x[1] });
    toast(got?.name ? T('xOk', got.name) : T('failed'));
  }

  /* --------------------------------------------------------------- lifecycle */
  function mount() {
    // Chrome ignores clicks outside a fullscreen element, so move into it when it can hold children.
    // A dialog or pop-up of the page works the same way.
    const to = calm.home(MEDIA), box = topRoot.activeElement, caret = box && box === editing?.el && (editing.caret || [box, box.childNodes.length]); stale = false; moving = true;
    if (topHost.parentNode !== to) for (const x of [inkHost, topHost]) try { to.moveBefore(x, null); } catch { to.append(x); }   // moveBefore keeps what you were typing in
    try { if (topHost.matches(':popover-open')) topHost.hidePopover(); topHost.showPopover(); } catch { /* z-index still applies */ }
    if (box && topRoot.activeElement !== box) box.focus({ preventScroll: true });
    if (caret && box.contains(caret[0])) getSelection().collapse(...caret);
    moving = false;
  }
  let stale = false, moving = false;                  // must go on top again; being moved right now
  /* The second window: what it shows, and what a press there does. Never any text of the page. */
  const desk = SharhDesk({
    icons: () => ({ tools: Object.fromEntries([...TOOLS.map(t => t[0]), 'ink', 'freeze', 'undo', 'redo', 'trash', 'guard'].map(k => [k, ICONS[{ ink: 'sparkle', freeze: 'ice' }[k] || k]])), looks: Object.fromEntries(LOOKS.map(k => [k, [...cur.icon(k).children].map(c => [c.localName, Object.fromEntries([...c.attributes].map(a => [a.name, a.value]))])])) }),
    state() {
      const m = tool === 'edit' && marks.find(k => k.id === sel);
      return { open, tool, live, colors: palette(), color: m ? m.color : settings.color, hide: hiding(), site: !stageKey, ice: !!ice, presenting, marks: marks.length, undo: !!history.length, redo: !!future.length, look: settings.look, sel: m ? nameOf(m) : '' };
    },
    ui: () => ui(), focus: () => calm.second(), speak: () => publish(), pop: id => openPop(id),
    run(m) {
      if (!open) return;
      const c = palette()[m.i], k = marks.find(x => x.id === sel);
      if (m.cmd === 'key') onKey(new KeyboardEvent('keydown', { ...m.key, cancelable: true }));
      else if (m.cmd === 'tool') { if (!presenting) setTool(m.id); }
      else if (m.cmd === 'ink') setLive(!live);
      else if (m.cmd === 'color') { if (k) recolor(c); else setColor(c); }
      else if (m.cmd === 'undo') undo(); else if (m.cmd === 'redo') redo();
      else if (m.cmd === 'clear') clearAll();
      else if (m.cmd === 'del') { if (k) del(k); }
      else if (m.cmd === 'freeze') freeze();
      else if (m.cmd === 'look') setLook(m.id);
      else if (m.cmd === 'hide') { if (!presenting || !hiding()) guardFlip(); }   // on camera it can only be switched on
      else hear({ ...m, type: 'remote' });
    },
  });
  const calm = SharhQuiet(topHost, topRoot, desk);
  const events = [['keydown', onKey, true], ['pointermove', onMove, true], ['pointerdown', onDown, true], ['pointerup', onUp, true], ['pointercancel', onUp, true], ['contextmenu', onMenu, true],
    ['pointerover', onOver, true], ['pointerout', onOut, true], ['wheel', onWheel, { capture: true, passive: false }], ['blur', onBlur, false], ['resize', onSize, false], ['focusin', keyHints, true], ['focusout', () => setTimeout(keyHints), true], ...calm.events];   // the quiet ones last: they stop what the others have seen
  // Messages from the background, the notes window and the Library.
  function hear(m) {
    if (!open) return;
    if (m.type === 'enter') enter(m.dir);
    else if (m.type === 'leave') { if (presenting) stopPresent(true); }
    else if (m.type === 'armed') { const f = pending; pending = null; f?.(); }
    else if (m.type === 'close') { if (open) api.toggle(); }
    else if (m.type === 'cover') { if (!hiding()) guardTurn(true); }
    else if (m.type === 'uncover') { if (hiding() && !presenting) guardTurn(false); }
    else if (m.type === 'remote') {
      if (m.cmd === 'state') publish();
      else if (m.cmd === 'start') startPresent();
      else if (m.cmd === 'stop') { if (presenting) stopPresent(); }
      else if (m.cmd === 'next') { if (presenting) next(); else startPresent(); }
      else if (m.cmd === 'prev') { if (presenting) prev(); }
      else if (m.cmd === 'jump') jump(m.id);
      else if (m.cmd === 'note') { const k = marks.find(x => x.id === m.id); if (k && m.key === pageKey) { k.note = m.text; save(); } }
    }
  }
  // This tab's turn in a whole-project presentation. dir: 1 from the start, -1 coming back from the page after it.
  async function enter(dir) {
    inRun = true;
    if (!presenting) await startPresent(true);
    if (dir < 0) { cursor = marks.length; syncPresent(cursor, cursor); const lead = marks.findLast(m => m.type !== 'reset'); if (lead) reveal(lead); }
    else { cursor = 0; syncPresent(0, 0); }
    ui();
  }
  const api = {
    toggle() {
      if (open) {
        if (presenting) stopPresent();
        finishText(true); melt(); pop = null; live = false; open = false; desk.tell(); cur.stop(); show(false); if (SharhGuard.always || SharhGuard.keep) applyGuard(); else SharhGuard.stop(); if (!stageKey) { badge(); if (!trial) send({ type: 'bye' }); }
        setCam({ s: 1, x: 0, y: 0 }, true);
        inkHost.remove(); topHost.remove();
        for (const [t, f, c] of events) window.removeEventListener(t, f, c);
        document.removeEventListener('fullscreenchange', onFs); for (const n of ['toggle', 'close']) document.removeEventListener(n, onTop, true);
        calm.end();
      } else {
        open = true; barHidden = false; desk.open(); mount(); ui();
        for (const [t, f, c] of events) window.addEventListener(t, f, c);
        document.addEventListener('fullscreenchange', onFs); for (const n of ['toggle', 'close']) document.addEventListener(n, onTop, true);
        keyHints(); requestAnimationFrame(frame);
        load().then(async () => { if (stageKey || trial) return; const hi = await send({ type: 'hello', key: pageKey, url: location.href, title: document.title }); if (hi?.run) enter(hi.dir); }).catch(() => { ready = true; ui(); });
      }
    },
    setPage(key, end) { stageKey = key; return open ? load(end) : undefined; },
    setGutter(n, right) { gutter = n; atRight = !!right; ui(); },
    hear, toast,
    // What guide-page.js needs to walk the steps and read where the marks are.
    kit: {
      h, icon, toast, geom, resolve, isDark, next, cam, openPop, get marks() { return marks; }, get view() { return view; }, get settings() { return settings; }, get brain() { return brain; }, get cursor() { return cursor; }, get presenting() { return presenting; }, get seeking() { return seeking; }, hiding: () => hiding(),
      add(el, id) { guests.push([el, id]); UI.push(el); topRoot.insertBefore(el, toastEl); fitting.observe(el); }, drop(el) { const i = guests.findIndex(g => g[0] === el); if (i >= 0) guests.splice(i, 1); UI.splice(UI.indexOf(el), 1); fitting.unobserve(el); el.remove(); },
      again(fn) { pending = fn; send({ type: 'arm' }); toast(T('shotAgain')); },
      async shoot(on) { hooks.shoot?.(on); if (on) { await startPresent(true); shooting = bare = true; } else { shooting = bare = false; if (presenting) stopPresent(true); } for (const x of [topHost, inkHost]) x.style.setProperty('display', on ? 'none' : 'block', 'important'); ui(); },
    },
    get types() { return marks.map(m => m.type); },
    // How things stand, for the lessons on the practice page. redo: something was undone. room: what the toolbar leaves free.
    get now() { return { tool, live, sel, ice: !!ice, hid: hiding(), pop, list: panelOpen, bar: !barHidden, look: settings.look, side: dock.side, small: dock.small, room: dock.free(), desk: desk.linked, redo: !!future.length }; },
    get stepNo() { return stepNo(); },
    present: () => { if (open && !presenting) startPresent(); },
    get presenting() { return presenting; },
    get open() { return open; },
    hooks,
  };
  globalThis.__sharh = api;
  if (!globalThis.__sharhManual) globalThis.chrome?.runtime?.onMessage.addListener(hear);
  try { store.onChanged.addListener(onStore); } catch { /* no storage here */ }
  if (!globalThis.__sharhManual) api.toggle();
})();
