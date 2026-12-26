// Runs first on the sites you chose, or on every site, so private details are covered before anything is drawn.
(() => {
  if (SharhGuard.awake) return;                       // it listens by itself, so once is enough
  SharhGuard.awake = SharhGuard.always = true;
  // After an update the older copy cannot hear your settings any more. The new one takes its place.
  document.dispatchEvent(new Event('sharh-hiding')); document.addEventListener('sharh-hiding', () => { if (!chrome.runtime?.id) SharhGuard.stop(); });
  const all = { on: true, email: true, phone: true, card: true, secret: true, person: true, words: '', allow: '', ai: '', strict: false };
  const main = window === window.top, open = () => globalThis.__sharh?.open;
  let shown = false;                                  // an embedded part follows the page around it when you choose to show things for a moment
  if (!open()) SharhGuard.set({ guard: all });
  const sign = () => { if (main) chrome.runtime.sendMessage({ type: 'badge', text: '', hid: SharhGuard.on }).catch(() => {}); };
  const apply = async () => {
    const s = await Sharh.guard(true); SharhGuard.always = Sharh.always(s.guard);
    if (open() || SharhGuard.keep) return;            // the toolbar decides while it is there, and so does the icon's menu
    if (SharhGuard.always && !shown) SharhGuard.set(s); else SharhGuard.stop();
    sign();
  };
  // Your own words are read from storage, which takes a moment. A page that is just opening stays invisible until then.
  if (document.readyState === 'loading') {
    const veil = new CSSStyleSheet(), lift = () => { document.adoptedStyleSheets = document.adoptedStyleSheets.filter(s => s !== veil); };
    veil.replaceSync('html{opacity:0!important}'); document.adoptedStyleSheets = [...document.adoptedStyleSheets, veil];
    apply().finally(lift); setTimeout(lift, 1500);
  } else apply();
  chrome.storage.onChanged.addListener(c => { if (c.settings || c.ai) apply(); });
  chrome.runtime.onMessage.addListener(m => { if (m.type === 'show' && !main) { shown = m.on; apply(); } });
  // Chrome clears the sign on the icon when a page comes back from the past, or was prepared before you opened it.
  addEventListener('pageshow', e => { if (e.persisted) apply(); }); document.addEventListener('prerenderingchange', sign);
})();
