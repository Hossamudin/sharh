// The practice page's part in the background.
const Practice = {
  // Nobody who updates is sent to the practice page. The Library shows one quiet line until it is used or hidden.
  async news(from) {
    if (from === chrome.runtime.getManifest().version) return;
    if (!('news' in await chrome.storage.local.get('news'))) await chrome.storage.local.set({ news: from ? 'practice' : 'seen' });
  },
};
// Start over: the guides that were made there. Everything else the lessons made is removed by the page itself.
DO['practice-clean'] = async m => { for (const id of m.guides) await Store.removeGuide(id); announce({ type: 'library-changed' }); };
