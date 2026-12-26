// Runs first on the sites you chose, so private details are covered before anything is drawn.
(() => {
  if (SharhGuard.always) return;
  SharhGuard.always = true;
  const all = { on: true, email: true, phone: true, card: true, secret: true, person: true, words: '', allow: '', ai: '', strict: false };
  SharhGuard.set({ guard: all });
  // Your own words are read from storage, which takes a moment. The page stays invisible until then.
  const veil = new CSSStyleSheet(), lift = () => { document.adoptedStyleSheets = document.adoptedStyleSheets.filter(s => s !== veil); };
  veil.replaceSync('html{opacity:0!important}'); document.adoptedStyleSheets = [...document.adoptedStyleSheets, veil];
  const apply = async () => { const s = await Sharh.guard(true); if (SharhGuard.always && !globalThis.__sharh?.open) SharhGuard.set(s); };
  apply().finally(lift); setTimeout(lift, 1500);
  chrome.storage.onChanged.addListener(c => { if (c.settings || c.ai) apply(); });
})();
