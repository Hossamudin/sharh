// The page's end of the second window (notes.html). The window is connected straight to the page, so it is quick and keeps working while the background sleeps.
// When the window closes or crashes, Chrome ends the connection by itself, and the toolbar is back on the page at that moment.
globalThis.SharhDesk ??= (() => {
  const own = globalThis.location?.protocol === 'chrome-extension:', NAME = 'sharh-desk:';
  let me = null; if (own) chrome.tabs?.getCurrent?.().then(t => { me = t?.id; }, () => {});

  /* page: what overlay.js lends. state(): what the window shows. run(m): do what was pressed there. ui(): draw the toolbar again. focus(): the window was entered or left. */
  function desk(page) {
    const ports = new Map();                          // port -> { hide: keep the toolbar off the page, focus: the window is in front }
    let due = 0, had = false, shown = false, was = '', act = null, nth = 0;
    const some = k => [...ports.values()].some(p => p[k]);
    const post = m => { for (const p of ports.keys()) try { p.postMessage(m); } catch { /* it is closing */ } };
    const changed = () => { page.focus(); page.ui(); };
    // The window is open but has not found this page yet: no toolbar until it does, so it never flashes in a recording. If it does not come, the toolbar does.
    const expect = () => { clearTimeout(due); due = setTimeout(() => { due = 0; page.ui(); }, 1500); };
    const api = {
      get linked() { return ports.size > 0; },
      get front() { return some('focus'); },
      get away() { return !shown && (due > 0 || some('hide')); },
      open() { if (globalThis.__sharhDesk) { globalThis.__sharhDesk = false; if (!ports.size) expect(); } },
      tell() {
        if (!ports.size) return;
        const state = { ...page.state(), shown }, sig = JSON.stringify(state); if (sig !== was) { was = sig; post({ state }); }
      },
      // The window repeats every message. true: it is only shown there.
      toast(text, label, fn) {
        act = fn ? { id: ++nth, fn } : null; post({ toast: text && { text, label, id: act?.id } });
        return api.away;
      },
      // A panel was asked for while the toolbar is off the page. The window has its own for some; the others wait until you agree to show them on the page.
      pop(id) {
        if (!api.away) return false;
        if (id === 'cursor' || id === 'steps') post({ open: id }); else api.toast(Sharh.t('d_panel'), Sharh.t('d_show'), () => { shown = true; page.pop(id); });
        return true;
      },
      flip() { if (!shown && !api.away) return false; shown = !shown; page.ui(); return true; },   // M: always a way to get the toolbar back
    };
    chrome.runtime?.onConnect?.addListener(p => {
      if (!p.name.startsWith(NAME) || (own && p.name !== NAME + me)) return;
      const info = { hide: false, focus: false }; ports.set(p, info); was = '';
      p.onMessage.addListener(m => {
        if ('hide' in m) { Object.assign(info, m); if (due) { clearTimeout(due); due = 0; } if (!m.hide) shown = false; changed(); }
        else if ('focus' in m) { info.focus = m.focus; page.focus(); }
        else if (m.cmd === 'act') { const a = act; if (a?.id === m.id) { act = null; a.fn(); } }
        else if (m.cmd === 'off') { shown = false; page.ui(); }
        else page.run(m);
      });
      p.onDisconnect.addListener(() => { void chrome.runtime.lastError; ports.delete(p); if (!ports.size) shown = false; changed(); });
      try { p.postMessage({ icons: page.icons() }); } catch { /* gone already */ }
      api.tell();
    });
    // A page that Chrome kept in memory has lost the connection. The window finds it again when it speaks up.
    globalThis.addEventListener?.('pagehide', () => { had = some('hide'); });
    globalThis.addEventListener?.('pageshow', e => { if (!e.persisted) return; if (had && !some('hide')) expect(); page.ui(); page.speak(); });
    return api;
  }

  // Two windows that lie over each other. A few points do not count: a window that fills its screen reaches a little past the edge.
  desk.meets = (a, b) => { const w = Math.min(a.left + a.width, b.left + b.width) - Math.max(a.left, b.left), h = Math.min(a.top + a.height, b.top + b.height) - Math.max(a.top, b.top); return w > 24 && h > 24; };
  // Keys pressed in the second window that belong to the page. The ones Chrome or the window itself needs stay there.
  desk.passes = (e, { presenting, tool } = {}) => {
    const { code } = e;
    if (e.ctrlKey || e.metaKey) return !e.altKey && !presenting && (code === 'KeyZ' || code === 'KeyY');
    if (e.altKey) return !presenting && /^Key[VEFHBZRAPTJ]$/.test(code);
    if (/^Arrow/.test(code)) return presenting || tool === 'edit';
    if (/^(Space|PageUp|PageDown)$/.test(code)) return !!presenting;
    return /^(Key[A-Z]|(Digit|Numpad)\d|Escape|Enter|Delete|Backspace|F2|Equal|Minus|NumpadAdd|NumpadSubtract)$/.test(code) && !/^Key[NSUOQWY]$/.test(code);
  };
  return desk;
})();
