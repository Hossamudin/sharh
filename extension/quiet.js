// Pages close their menus when they hear a click, a focus change or a mouse move outside the menu, and Sharh is always "outside".
// So the page is not told about the mouse, touch, pen, keys or focus while they are on Sharh. To the page, the mouse is still where it was.
globalThis.SharhQuiet ??= (host, root, second) => {   // second: the second window, see desk.js
  const FIELD = 'input,textarea,select,label,[contenteditable]', TOUCH = /^touch/;
  const again = new WeakSet();                        // events made here, which must not be stopped a second time
  const at = { pointer: null, mouse: null };          // where the page believes the mouse is, while it is really on Sharh or somewhere new
  let focus = null, press = null, down = false;       // the page's element that lost focus to Sharh; who the pressed button belongs to; is it still held
  let pressed = null, mute = false, tap = null;       // Sharh's element under the button; no mouse events will follow; the button under a finger
  const touching = new Map(); let owner = null;             // every pointer that is down; the one Sharh's press belongs to. A hand resting beside a pen is not it
  const spot = { x: 0, y: 0 }, last = { t: 0, x: 0, y: 0, n: 0 };

  // The same event with other details. Reading from the original keeps pressure, tilt, movement and everything else.
  const read = (e, more) => new Proxy(e, { get: (t, k) => { if (k in more) return more[k]; const v = t[k]; return typeof v === 'function' ? v.bind(t) : v; } });
  const fire = (to, e) => { again.add(e); return to.dispatchEvent(e); };
  const CLICK = ['clientX', 'clientY', 'pageX', 'pageY', 'screenX', 'screenY', 'offsetX', 'offsetY', 'button', 'buttons', 'detail', 'pointerId', 'pointerType', 'shiftKey', 'ctrlKey', 'altKey', 'metaKey'];
  // Sharh's own buttons hear a copy that never leaves Sharh. The original still does its normal work: focus, dragging a slider, typing.
  function copy(e) {
    let c;
    if (e.type === 'click') {                         // not a real click event, or a checkbox would switch twice
      c = new Event('click', { bubbles: true, cancelable: true });
      for (const k of CLICK) Object.defineProperty(c, k, { value: e[k] });
    } else c = new e.constructor(e.type, read(e, { composed: false }));
    for (const k of ['getCoalescedEvents', 'getPredictedEvents']) if (e[k]) c[k] = () => e[k]();
    return c;
  }
  /* Clicks. Many pages (VueUse, so n8n too) listen for them on the window from the start and hear them before anything here can stop them.
     So on Sharh the browser makes none: it drops a click when the pressed element was moved, even to the place where it already is. */
  function drop(el) {
    if (el.localName === 'select') return false;      // its open list would close
    const box = el.parentNode, next = el.nextSibling;
    try { box.moveBefore(el, next); return true; } catch { /* before Chrome 133 */ }
    if (el.closest(FIELD) || el.scrollTop || el.contains(root.activeElement)) return false;   // these would lose the cursor or their place
    el.remove(); box.insertBefore(el, next); return true;
  }
  // The click Sharh gives itself instead. A mouse event, so boxes switch and forms are sent, but it stays inside.
  function click(to, e) {
    const c = to.closest('label')?.control; if (c && !to.closest('button,input,textarea,select,a')) to = c;
    fire(to, new MouseEvent('click', read(e, { bubbles: true, cancelable: true, composed: false, relatedTarget: null })));
  }
  function release(e, to) {                           // the button came up; "to" is what of Sharh is under it now
    if (e.pointerId !== undefined && e.type === 'pointerup' && e.pointerId !== owner) return;
    const el = pressed; pressed = null; if (touching.size && e.pointerType !== 'mouse') return;   // moving anything now would cut the line another pointer is drawing, and Chrome makes no click here
    if (!el?.isConnected || !root.contains(el) || !drop(el) || e.button) return;
    let on = to; while (on && !on.contains(el)) on = on.parentElement;
    if (!on) return;
    click(on, e); if ((e.detail || last.n) === 2 && on.isConnected && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 6) fire(on, new MouseEvent('dblclick', read(e, { bubbles: true, cancelable: true, composed: false })));
  }
  function byKey(e, to) {                             // Enter and Space press buttons too
    const enter = e.type === 'keydown' && e.key === 'Enter' && !e.isComposing, space = e.type === 'keyup' && e.key === ' ';
    if (!enter && !space || e.ctrlKey || e.altKey || e.metaKey) return;
    if (to.localName === 'button' || (space && /^(checkbox|radio)$/.test(to.type))) { e.preventDefault(); if (!e.repeat) click(to, { view: window }); }
    else if (enter && to.localName === 'input' && to.form) { e.preventDefault(); if (!e.repeat) to.form.requestSubmit(); }
  }
  function byTouch(e, to) {                           // a short touch on a button
    const f = e.changedTouches[0], b = to.closest?.('button');
    if (e.type === 'touchstart') tap = b && e.touches.length === 1 ? { b, x: f.clientX, y: f.clientY } : null;
    else if (e.type === 'touchmove' && tap && Math.hypot(f.clientX - tap.x, f.clientY - tap.y) > 10 || e.type === 'touchcancel') tap = null;
    else if (e.type === 'touchend' && tap && e.cancelable) { const { b } = tap; tap = null; e.preventDefault(); if (b.isConnected) click(b, { view: window, clientX: f.clientX, clientY: f.clientY, detail: 1 }); }
  }
  const parent = e => e.parentElement || e.getRootNode?.().host || null;
  const chain = e => { const out = []; for (; e; e = parent(e)) out.push(e); return out; };
  // Tell the page, late, that the mouse went from one of its elements to another. With no "to", only that it left.
  function cross(kind, from, to, e, leaveOnly) {
    const C = kind === 'pointer' ? PointerEvent : MouseEvent, say = (el, type, other, bubbles) => fire(el, new C(kind + type, read(e, { relatedTarget: other, bubbles, composed: bubbles, cancelable: bubbles })));
    const was = chain(from), now = chain(to);
    say(from, 'out', to, true); for (const x of was) if (!now.includes(x)) say(x, 'leave', to, false);
    if (leaveOnly) return;
    say(to, 'over', from, true); for (const x of now.reverse()) if (!was.includes(x)) say(x, 'enter', from, false);
  }
  function unfocus(to) {                              // tell the page, late, that its box lost focus
    const el = focus; focus = null; if (!el?.isConnected) return;
    for (const [type, bubbles] of [['blur', false], ['focusout', true]]) fire(el, new FocusEvent(type, { bubbles, composed: true, relatedTarget: to }));
  }
  /* The second window is Sharh too, so the page is not told that the focus or the mouse went there. Nobody can know at that moment where they went,
     so it waits a little, and tells the page late when it was somewhere else. */
  let gone = null, goneT, left = false;
  function tellGone() {
    const was = gone; gone = null;
    if (was?.el?.isConnected) for (const [type, bubbles] of [['blur', false], ['focusout', true]]) fire(was.el, new FocusEvent(type, { bubbles, composed: was.el.getRootNode() !== root }));
    if (was?.win) fire(window, new FocusEvent('blur'));
    if (left) out();
  }
  function look() { clearTimeout(goneT); if (gone || left) goneT = setTimeout(() => { if (document.hasFocus()) { if (left && !second.linked) out(); } else if (!second?.front) tellGone(); }, 250); }
  function away(e, to, stop) {
    if (e.type === 'blur' || e.type === 'focusout') {
      if (!second?.linked || document.hasFocus()) return false;
      gone ??= { el: null, win: false }; if (to instanceof Element) gone.el = to; else gone.win = true;
      stop(); look(); return true;
    }
    if (!gone || (to instanceof Element && to !== gone.el)) return false;
    stop(); if (to === window) setTimeout(() => { if (document.hasFocus()) gone = null; });   // after the element has its focus back
    return true;
  }
  // Tell the page that the mouse is no longer where it still believes it is.
  function out() {
    left = false;
    for (const dev of ['pointer', 'mouse']) { const was = at[dev]; at[dev] = null; if (was?.isConnected) cross(dev, was, document.documentElement, { clientX: spot.x, clientY: spot.y, pointerId: 1, pointerType: 'mouse', isPrimary: true, view: window }, true); }
  }
  const live = () => { let a = document.activeElement; while (a?.shadowRoot?.activeElement && a !== host) a = a.shadowRoot.activeElement; return a; };

  function hear(e) {
    if (again.has(e)) return;
    const path = e.composedPath(), to = path[0], mine = path.includes(host), type = e.type, stop = () => e.stopImmediatePropagation();
    const kind = /^(pointer|mouse)(over|out|enter|leave|move|down|up|cancel)$/.exec(type);
    if (kind) { spot.x = e.clientX; spot.y = e.clientY; }
    if (type === 'pointerdown') { if (e.pointerType === 'touch' && e.isPrimary) for (const [id, k] of touching) if (k === 'touch') touching.delete(id); touching.set(e.pointerId, e.pointerType); press = mine ? 'us' : 'page'; down = true; }
    else if (type === 'pointermove' && !e.buttons) { touching.delete(e.pointerId); if (!touching.size) { press = null; down = false; } }
    else if (type === 'pointerup' || type === 'pointercancel') { touching.delete(e.pointerId); down = touching.size > 0; if (e.pointerType === 'mouse') setTimeout(() => { if (!down) press = null; }); }   // after the click that follows
    const held = kind && (e.buttons || /up|cancel/.test(kind[2]));

    if (/^focus|^blur/.test(type) && away(e, to, stop)) return;
    if (mine) {
      if (press === 'page' && held) return;           // dragging something of the page across Sharh: the page needs to know where it lands
      stop();
      if (!root.contains(to)) return;
      if (TOUCH.test(type)) { byTouch(e, to); return; }
      const other = type === 'pointerdown' ? e.pointerType === 'touch' && [...touching.keys()].some(id => id !== e.pointerId) : type === 'mousedown' && [...touching.values()].includes('pen');
      if ((type === 'pointerdown' || type === 'mousedown') && !other) { pressed = to; mute = false; if (type === 'pointerdown') owner = e.pointerId; }
      if (type === 'pointerdown' && !other) Object.assign(last, { n: e.timeStamp - last.t < 500 && last.n === 1 && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 6 ? 2 : 1, t: e.timeStamp, x: e.clientX, y: e.clientY });
      if (type === 'mousedown' && !to.closest(FIELD) && !(to.scrollHeight > to.clientHeight && (e.offsetX < 0 || e.offsetX > to.clientWidth))) {
        e.preventDefault();                           // pressing a button does not take the cursor out of the page's box
        if (root.activeElement?.matches('input,textarea')) root.activeElement.blur();
      }
      if (!fire(to, copy(e))) { e.preventDefault(); if (type === 'pointerdown' && !other) mute = true; } else if (/^key/.test(type)) byKey(e, to);
      if (type === (mute ? 'pointerup' : 'mouseup')) release(e, to);
      return;
    }
    if (/^focus|^blur/.test(type)) {
      if (!(to instanceof Element)) return;           // the whole window
      if (type === 'blur' || type === 'focusout') { if (e.relatedTarget === host || press === 'us') { focus = to; stop(); } return; }
      if (focus === to) { stop(); if (type === 'focusin') focus = null; } else if (focus) unfocus(to);
      return;
    }
    if (press === 'us' && type === (mute ? 'pointerup' : 'mouseup')) release(e, null);
    if (press === 'us' && (held || (e.detail && /^(click|dblclick|auxclick)$/.test(type)))) { stop(); return; }   // began on Sharh, so it is none of the page's business
    if (kind) {
      const [, dev, what] = kind, was = at[dev];
      if (what === 'over') left = false;
      else if (what === 'out' && dev === 'pointer') left = !e.relatedTarget && e.pointerType === 'mouse' && !!second?.linked && !held;   // off to the other screen
      if ((what === 'out' || what === 'leave') && (e.relatedTarget === host || (left && !e.relatedTarget)) && !held) { if (what === 'out' && !was) at[dev] = to; stop(); return; }
      if (was) {
        if (!was.isConnected) at[dev] = null;
        else if (what === 'over') { stop(); at[dev] = null; quiet[dev] = true; if (was !== to) cross(dev, was, to, e); return; }
        else if (/out|leave|enter/.test(what)) { stop(); return; }
        else { at[dev] = null; if (was !== to) cross(dev, was, to, e); }
      }
      if (what === 'enter') { if (quiet[dev]) stop(); } else quiet[dev] = false;
      if (what === 'up' && dev === 'mouse' && focus && live() !== focus && live() !== host) unfocus(null);
    }
  }
  const quiet = { pointer: false, mouse: false };     // the browser's own "enter" events that follow a crossing told above

  /* Whatever the page opened last in the browser's top layer. Outside of it Sharh could be seen but not used. */
  const order = new Map(); let count = 0;
  const note = e => { if (e.target === host || !(e.target instanceof Element)) return; if (e.newState === 'closed' || e.type === 'close') order.delete(e.target); else order.set(e.target, ++count); };
  function home(skip) {
    const fs = document.fullscreenElement, tops = [...document.querySelectorAll('dialog:modal,[popover]:popover-open')].filter(x => x !== host && (x.localName === 'dialog' || x.popover === 'auto'));
    if (fs && !skip.has(fs.tagName)) tops.unshift(fs);
    return tops.reduce((a, b) => (a.contains(b) ? b : b.contains(a) ? a : (order.get(b) || 0) >= (order.get(a) || 0) ? b : a), tops[0]) || document.documentElement;
  }

  const LIST = ['pointerdown', 'pointerup', 'pointermove', 'pointercancel', 'pointerover', 'pointerout', 'pointerenter', 'pointerleave', 'gotpointercapture', 'lostpointercapture',
    'mousedown', 'mouseup', 'mousemove', 'mouseover', 'mouseout', 'mouseenter', 'mouseleave', 'click', 'dblclick', 'auxclick', 'contextmenu', 'focus', 'blur', 'focusin', 'focusout',
    'keydown', 'keyup', 'keypress', 'beforeinput', 'input', 'compositionstart', 'compositionupdate', 'compositionend', 'paste', 'copy', 'cut'];
  return {
    events: [...LIST.map(n => [n, hear, true]), ['touchend', hear, { capture: true, passive: false }], ...['wheel', 'touchstart', 'touchmove', 'touchcancel'].map(n => [n, hear, { capture: true, passive: true }])],
    home, note,
    second: look,                                     // it was entered, left or closed
    get busy() { return down && press === 'us'; },            // a drag on Sharh is going on, so nothing may be moved now
    // Sharh is closing: what the page was not told, it hears now.
    end() {
      clearTimeout(goneT); if (gone) { if (document.hasFocus()) gone = null; else tellGone(); } left = false;
      const to = document.elementFromPoint(spot.x, spot.y) || document.documentElement;
      for (const dev of ['pointer', 'mouse']) { const was = at[dev]; at[dev] = null; if (was?.isConnected && was !== to) cross(dev, was, to, { clientX: spot.x, clientY: spot.y, pointerId: 1, pointerType: 'mouse', isPrimary: true, view: window }, true); }
      if (focus && live() !== focus) unfocus(null); focus = press = null; down = false; touching.clear(); order.clear();
    },
  };
};
