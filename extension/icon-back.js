// The icon's part in the background: its menu, and hiding private details on a page where the toolbar is not open.
const HIDE = ['shared.js', 'guard.js', 'cover.js'];
const Icon = {
  // Chrome treats a click on the icon and a key on the icon as the same thing. So when the key is still on the icon (Chrome kept it from an older version,
  // or it is your own), a click opens Sharh at once as it always did, until you choose the menu. New installs have the key on a command of its own.
  async settle() {
    const { straight } = await chrome.storage.local.get('straight'), onIcon = !!(await this.key('_execute_action'));
    if (straight === undefined && !onIcon) await chrome.storage.local.set({ straight: false });
    await chrome.action.setPopup({ popup: straight ?? onIcon ? '' : 'popup.html' });
    await chrome.contextMenus.update('straight', { checked: straight ?? onIcon }).catch(() => {});
  },
  key: async name => (await chrome.commands.getAll()).find(c => c.name === name)?.shortcut,
  // Chrome takes the key off the icon when it reads the new version, but gives it to the new command only when it reads that version a second time.
  // A copy loaded from a folder can ask for that itself. Once is enough.
  async moveKey(reason) {
    const { keyMoved } = await chrome.storage.local.get('keyMoved'); if (keyMoved) return;
    await chrome.storage.local.set({ keyMoved: true });
    if (reason === 'update' && !await this.key('_execute_action') && !await this.key('open-sharh') && (await chrome.management.getSelf()).installType === 'development') chrome.runtime.reload();
  },
  async menus() {
    Sharh.pickLang(await Sharh.settings()); await chrome.contextMenus.removeAll();
    for (const [id, key] of [['library', 'openLib'], ['help', 'help'], ['straight', 'straight']]) chrome.contextMenus.create({ id, title: Sharh.t(key), contexts: ['action'], ...(id === key && { type: 'checkbox' }) }, () => chrome.runtime.lastError);
    await this.settle();
  },
  async choose(on) {
    await chrome.storage.local.set({ straight: on });
    if (!on && await this.key('_execute_action') && !await this.key('open-sharh')) openPage(WELCOME + '#move', WELCOME);   // the key now opens the menu too: say how to change that
  },
  async cover(tabId) {
    const target = { tabId };
    const ready = chrome.scripting.executeScript({ target, files: HIDE, injectImmediately: true }), s = await Sharh.guard(true).catch(() => null);   // both at once: every moment counts after a reload
    await ready; await chrome.scripting.executeScript({ target, injectImmediately: true, args: [s], func: s => SharhCover.on(s) });
  },
};
chrome.storage.local.onChanged.addListener(c => { if (c.straight) Icon.settle(); if (c.settings && c.settings.newValue?.lang !== c.settings.oldValue?.lang) Icon.menus(); });
chrome.runtime.onInstalled.addListener(({ reason }) => Icon.menus().then(() => Icon.moveKey(reason)));
chrome.runtime.onStartup.addListener(() => Icon.settle());
Icon.settle();

// A page hidden from the menu is covered again after a reload. On another site Chrome has taken the permission back, so say so instead of leaving it to be noticed.
chrome.tabs.onUpdated.addListener(async (tabId, info) => {
  if (!info.status || !await change(s => s.cover.includes(tabId))) return;
  try { await Icon.cover(tabId); } catch {
    if (info.status !== 'complete' || !await alive(tabId) || (await change(s => s.rec))?.tabs.includes(tabId)) return;
    Sharh.pickLang(await Sharh.settings());
    chrome.action.setBadgeBackgroundColor({ tabId, color: '#ffd92e' }); chrome.action.setBadgeTextColor({ tabId, color: '#17181c' });
    chrome.action.setBadgeText({ tabId, text: '!' }); chrome.action.setTitle({ tabId, title: Sharh.t('hideLost') });
  }
});
chrome.tabs.onRemoved.addListener(tabId => change(s => { s.cover = s.cover.filter(x => x !== tabId); }));

Object.assign(DO, {
  'icon-open': async m => { await openHere(await chrome.tabs.get(m.tab)); },
  'icon-picture': async m => picture(await chrome.tabs.get(m.tab)),
  'icon-notes': m => openNotes(m.tab),
  'icon-help': m => openPage(WELCOME + (m.at || ''), WELCOME), 'icon-practice': () => openPage(PRACTICE),
  'icon-settle': () => Icon.settle(),
  async 'icon-hide'(m) {
    if (m.on) {
      await Icon.cover(m.tab); await change(s => { if (!s.cover.includes(m.tab)) s.cover.push(m.tab); });
      const s = await Sharh.settings(); if (!s.guard.on) { s.guard.on = true; await chrome.storage.local.set({ settings: s }); }   // so that opening Sharh here does not show everything again
    } else {
      await change(s => { s.cover = s.cover.filter(x => x !== m.tab); });
      await chrome.scripting.executeScript({ target: { tabId: m.tab }, func: () => globalThis.SharhCover?.off() });
    }
    await tell(m.tab, { type: m.on ? 'cover' : 'uncover' });   // the toolbar decides while it is there
  },
  // The sheet explains what is recorded and asks about other sites, so it comes first. It is part of the toolbar.
  async 'icon-guide'(m) {
    await inject(m.tab, true);
    await chrome.scripting.executeScript({ target: { tabId: m.tab }, func: async () => {
      const key = Sharh.keyOf(location.href), want = (await chrome.storage.local.get(key))[key]?.marks.length || 0;
      for (let i = 0; i < 40 && __sharh.types.length < want; i++) await new Promise(r => setTimeout(r, 50));
    } });
    await DO['guide-menu']({ rec: m.rec }, { id: m.tab });
  },
});
