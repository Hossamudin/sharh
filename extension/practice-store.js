// The practice page has its own settings, toolbar place and marks, so nothing you try there changes how Sharh is set up for your own pages.
// Sharh reads and writes through this instead of chrome.storage.local. The language is the only thing that is shared.
globalThis.__sharhStore ??= (() => {
  const real = chrome.storage.local, SHARED = new Set(['ai']), NAMES = { settings: 'practice:settings', dock: 'practice:dock' };
  const to = k => (SHARED.has(k) ? k : NAMES[k] || 'practice:marks'), from = Object.fromEntries(Object.entries(NAMES).map(([a, b]) => [b, a]));
  let first = null;                                    // the settings lessons start with: Sharh's own, in your language, with nothing hidden
  const start = async () => (first ??= Sharh.merge({ lang: Sharh.pickLang((await real.get('settings')).settings) }));
  async function lang(l) { const { settings } = await real.get('settings'), old = Sharh.pickLang(settings); if (l) Sharh.lang = l; if (l && l !== old) await real.set({ settings: { ...settings, lang: l } }); }
  const heard = new Map();
  return {
    async get(keys) {
      const list = [].concat(keys), got = await real.get(list.map(to)), out = {};
      for (const k of list) if (got[to(k)] !== undefined) out[k] = got[to(k)];
      if (list.includes('settings')) { const { settings } = await real.get('settings'), s = out.settings || await start(); out.settings = { ...s, lang: Sharh.pickLang(settings) }; }
      return out;
    },
    async set(all) { if (all.settings) await lang(all.settings.lang); await real.set(Object.fromEntries(Object.entries(all).map(([k, v]) => [to(k), v]))); },
    remove: keys => real.remove([].concat(keys).map(to)),
    onChanged: { addListener(fn) { const f = c => { const out = {}; for (const [k, v] of Object.entries(c)) if (SHARED.has(k) || from[k]) out[from[k] || k] = v; if (Object.keys(out).length) fn(out); }; heard.set(fn, f); real.onChanged.addListener(f); }, removeListener(fn) { real.onChanged.removeListener(heard.get(fn)); } },
    clear: () => real.remove(['practice', 'practice:settings', 'practice:dock', 'practice:marks']),
  };
})();
