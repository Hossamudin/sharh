// Hiding switched on from the icon's menu, on a page where the toolbar may be closed. It stays until you switch it off or leave the site.
globalThis.SharhCover ??= (() => {
  // After an update the older copy cannot hear anything any more. The new one takes its place.
  document.dispatchEvent(new Event('sharh-hiding')); document.addEventListener('sharh-hiding', () => { if (!chrome.runtime?.id) SharhGuard.stop(); });
  const open = () => globalThis.__sharh?.open, sign = () => chrome.runtime.sendMessage({ type: 'badge', text: '', hid: SharhGuard.on }).catch(() => {});
  chrome.storage.onChanged.addListener(async c => { if ((c.settings || c.ai) && SharhGuard.keep) { const s = await Sharh.guard(true); if (SharhGuard.keep && SharhGuard.on && !open()) SharhGuard.set(s); } });   // new words to hide
  addEventListener('pageshow', e => { if (e.persisted && SharhGuard.keep) sign(); });
  return {
    on(s) { SharhGuard.keep = true; if (!open()) { SharhGuard.set(s); sign(); } },
    off() { SharhGuard.keep = false; if (!open()) { SharhGuard.stop(); sign(); } },
  };
})();
