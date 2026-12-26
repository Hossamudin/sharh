// The guide's part in the background: takes the pictures, keeps the steps, and follows you from page to page while steps are recorded.
importScripts('pen.js', 'guide-draw.js');
const GUIDE = HOME + 'guide.html', ON_PAGE = ['shared.js', 'guard.js', 'guide-core.js', 'guide-page.js'];
const ALL = { origins: ['<all_urls>'] };              // taking a picture on a page you did not open Sharh on needs exactly this; *://*/* is not enough for Chrome
const Guides = {
  held: new Map(),                                    // pictures waiting to be used
  // Chrome allows two pictures a second, so a quick third one waits for its turn.
  // It shows whatever tab is in front, so the page has to be there each time.
  async snap(tabId) {
    for (let i = 0; ; i++) try { const { active, windowId } = await chrome.tabs.get(tabId); if (!active) throw new Error('The page is not in front'); return await chrome.tabs.captureVisibleTab(windowId, { format: 'png' }); } catch (e) { if (!/MAX_CAPTURE|quota/i.test(e.message) || i > 9) throw e; await new Promise(r => setTimeout(r, 180)); }
  },
  // Covers go into the picture itself. The picture without them is never kept.
  async picture(tabId, burn, view) {
    const url = await this.snap(tabId), blob = await (await fetch(url)).blob(), bmp = await createImageBitmap(blob), { width: w, height: h } = bmp, k = w / view[0];
    if (!burn?.length) { bmp.close(); return { blob, w, h }; }
    const c = new OffscreenCanvas(w, h), x = c.getContext('2d'); x.drawImage(bmp, 0, 0);
    GuideDraw.cover(x, bmp, burn, k);
    bmp.close(); return { blob: await c.convertToBlob({ type: 'image/png' }), w, h };
  },
  async start(title) {
    const p = await currentProject(); announce({ type: 'library-changed' });
    return Store.addGuide(p.id, { title: String(title || '').slice(0, 200), lang: Sharh.lang });
  },
  async add(id, step, pic) {
    if (pic) { step.shot = Store.id(); step.w = pic.w; step.h = pic.h; await Store.putShot({ id: step.shot, guideId: id, blob: pic.blob }); }
    const g = await Store.editGuide(id, x => { x.steps.push(step); }); announce({ type: 'guide-changed', id }); return g?.steps.length || 0;
  },
  open: id => openPage(GUIDE + '#' + id, GUIDE),

  /* ---- while steps are recorded ---- */
  mark(tab, text, alert) {
    const title = alert ? Sharh.t('gd_stuck') : chrome.runtime.getManifest().action.default_title; chrome.action.setTitle({ tabId: tab, title }).catch(() => {});
    for (const f of [['setBadgeBackgroundColor', { color: alert ? '#ffd92e' : '#ff5a43' }], ['setBadgeTextColor', { color: '#17181c' }], ['setBadgeText', { text }]]) chrome.action[f[0]]({ tabId: tab, ...f[1] }).catch(() => {});
  },
  async follow(tabId, done) {                         // a page opened in a tab that is being recorded
    const rec = await change(s => s.rec); if (!rec?.tabs.includes(tabId)) return;
    const target = { tabId }, settings = await Sharh.guard(); Sharh.pickLang(await Sharh.settings());
    try {
      if (settings.guard.on) await chrome.scripting.executeScript({ target, files: ['guard.js'], injectImmediately: true }).then(() => chrome.scripting.executeScript({ target, injectImmediately: true, args: [settings], func: s => globalThis.SharhGuard.set(s) }));
      await chrome.scripting.executeScript({ target, files: ON_PAGE, injectImmediately: true });
      await chrome.scripting.executeScript({ target, injectImmediately: true, args: [rec.n], func: async n => { Sharh.pickLang(await Sharh.settings()); __sharhGuide.record({ n }); } });
      this.mark(tabId, String(rec.n || '●'));
      if (done && !await chrome.permissions.contains(ALL)) {   // allowed to be there, but maybe not to take pictures
        const tab = await chrome.tabs.get(tabId); if (tab.active) await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'jpeg', quality: 1 }).catch(e => { if (/permission/i.test(e.message)) { this.stuck(tabId); tell(tabId, { type: 'guide-stuck' }); } });
      }
    } catch { if (done && await alive(tabId)) this.stuck(tabId); }
  },
  stuck(tabId) { this.mark(tabId, '!', true); change(async s => { if (s.rec) { s.rec.stuck = tabId; await Store.editGuide(s.rec.guide, g => { g.missed = true; }); } }); },
  // Alt+S (or the first button in the icon's menu) while recording: go on when Chrome had stopped us, otherwise finish. True when it was handled here.
  async key(tabId) {
    const rec = await change(s => { const r = s.rec; if (!r?.tabs.includes(tabId)) return null; const was = { ...r }; r.stuck = null; return was; }); if (!rec) return false;
    if (rec.stuck === tabId) { await this.follow(tabId, true); tell(tabId, { type: 'guide-resume' }); } else await this.stop();
    return true;
  },
  async stop() {
    await Promise.all([...this.held.values()].map(p => p.done)); const rec = await change(s => { const r = s.rec; s.rec = null; return r; }); if (!rec) return;
    for (const id of rec.tabs) { this.mark(id, ''); chrome.tabs.sendMessage(id, { type: 'guide-stop' }).catch(() => {}); }
    const g = await Store.guide(rec.guide); if (!g) return;
    if (g.steps.length) this.open(g.id); else { await Store.removeGuide(g.id); announce({ type: 'library-changed' }); }
  },
};
Object.assign(DO, {
  async 'guide-menu'(m, tab) {
    const target = { tabId: tab.id }, info = { all: await chrome.permissions.contains(ALL), rec: m.rec };
    if (tab.url?.startsWith(HOME)) { announce({ type: 'guide-menu', info, to: tab.id }); return; }   // the practice page has these files already
    await chrome.scripting.executeScript({ target, files: ON_PAGE }); await chrome.scripting.executeScript({ target, args: [info], func: i => __sharhGuide.menu(i) });
  },
  'guide-allow': async () => ({ on: await chrome.permissions.request(ALL) }),   // first thing after the click, or Chrome refuses to ask
  async 'guide-new'(m) { return { id: (await Guides.start(m.title)).id }; },
  async 'guide-drop-new'(m) { const g = await Store.guide(m.id); if (g && !g.steps.length) { await Store.removeGuide(g.id); announce({ type: 'library-changed' }); } },
  'guide-open': m => Guides.open(m.id),
  async 'guide-shot'(m, tab) {
    const id = 'g' + Store.id(), pic = await Guides.picture(tab.id, m.burn, m.view); for (const k of Guides.held.keys()) if (k.startsWith('g')) Guides.held.delete(k);
    Guides.held.set(id, { pic }); return { shot: id };
  },
  async 'guide-step'(m) { const h = m.shot && Guides.held.get(m.shot); if (m.shot && !h) throw new Error('lost'); Guides.held.delete(m.shot); return { n: await Guides.add(m.guide, m.step, h?.pic) }; },

  async 'guide-rec'(m, tab) {
    if (await change(s => !!s.rec)) await Guides.stop();
    const g = await Guides.start(m.title); await change(s => { s.rec = { guide: g.id, tabs: [tab.id], n: 0, stuck: null }; }); Guides.mark(tab.id, '●'); return { id: g.id };
  },
  'guide-beat': () => ({}),
  // The mouse went down: take the picture now, before the page can react. It is used only if this turns out to be a click.
  async 'guide-press'(m, tab) {
    const at = Date.now(), h = { at }; for (const [k, v] of Guides.held) if (v.at < at - 15000 && !v.used) Guides.held.delete(k);
    h.done = Guides.picture(tab.id, m.burn, m.view).then(pic => { h.pic = pic; h.took = Date.now() - at; }, e => { h.error = e; });
    Guides.held.set(m.id, h); await h.done; if (h.error && /permission|activeTab/i.test(h.error.message)) { Guides.stuck(tab.id); throw h.error; }
  },
  async 'guide-click'(m, tab) {
    let h; for (let i = 0; i < 20 && !(h = Guides.held.get(m.id)); i++) await new Promise(r => setTimeout(r, 25));   // the press may still be on its way
    if (h) { h.used = true; await h.done; Guides.held.delete(m.id); }
    const n = await change(async s => {               // one after another, so the order is the order of the clicks
      if (!s.rec) return 0; s.rec.n = await Guides.add(s.rec.guide, { ...m.step, late: !h?.pic || h.took > 450 }, h?.pic); return s.rec.n;
    });
    if (n) Guides.mark(tab.id, String(n)); return { n };
  },
  'guide-release': m => { Guides.held.delete(m.id); },
  'guide-double': async m => { const rec = await change(s => s.rec); if (rec) await Store.editGuide(rec.guide, g => { const x = g.steps.find(k => k.id === m.id); if (x) x.auto.act = 'double'; }); },
  'guide-rec-stop': () => Guides.stop(),
});
chrome.tabs.onUpdated.addListener((tabId, info) => { if (info.status) Guides.follow(tabId, info.status === 'complete'); });
// A link that opens in a new tab is still the same recording.
chrome.tabs.onCreated.addListener(tab => change(s => { if (s.rec && tab.openerTabId && s.rec.tabs.includes(tab.openerTabId)) s.rec.tabs.push(tab.id); }));
chrome.tabs.onRemoved.addListener(async tabId => { if (await change(s => { if (!s.rec?.tabs.includes(tabId)) return false; s.rec.tabs = s.rec.tabs.filter(x => x !== tabId); return !s.rec.tabs.length; })) Guides.stop(); });
