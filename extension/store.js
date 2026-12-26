// The Library: projects and what is in them. Kept in IndexedDB because items hold images and videos.
// Marks (highlights, notes and so on) live in chrome.storage.local, one entry per page or item.
const Store = {
  // Projects and their items are in "sharh", which has kept version 2 since Sharh 2.1. A higher number would lock every older Sharh out, so someone who goes back would lose their Library.
  // Anything newer goes into a database of its own, which older versions never look at: guides are in "sharh-guides".
  db: {},
  connect(name, version, build) {
    return this.db[name] ??= new Promise((ok, no) => {
      const ask = v => {
        const r = indexedDB.open(name, v);
        r.onupgradeneeded = e => build(r.result, r.transaction, e.oldVersion);
        r.onsuccess = () => { r.result.onversionchange = r.result.onclose = () => { r.result.close(); delete this.db[name]; }; ok(r.result); };
        r.onerror = () => { if (v && r.error?.name === 'VersionError') return ask(); delete this.db[name]; no(r.error); };   // a newer Sharh was here: open it as it is
      };
      ask(version);
    });
  },
  main() {
    return this.connect('sharh', 2, (db, tx, old) => {
      const now = Date.now();
      if (old < 1) db.createObjectStore('items', { keyPath: 'id' });
      db.createObjectStore('projects', { keyPath: 'id' });
      const items = tx.objectStore('items');
      items.createIndex('project', 'projectId');
      if (old === 1) items.getAll().onsuccess = q => {     // version 1 had a single unnamed Stage
        if (!q.target.result.length) return;
        tx.objectStore('projects').put({ id: 'stage', name: 'Stage', notes: '', at: now, made: now });
        for (const it of q.target.result) items.put({ ...it, projectId: 'stage' });
      };
    });
  },
  // Guides: the steps and words, and apart from them the pictures, so that saving a word does not write every picture again.
  async side() {
    const main = await this.main(); if (main.objectStoreNames.contains('guides')) return main;      // made by a trial copy of 3.0
    return this.connect('sharh-guides', 1, db => { for (const n of ['guides', 'shots', 'kept']) db.createObjectStore(n, { keyPath: 'id' }); });
  },
  async run(store, mode, fn) {
    const db = await (store === 'projects' || store === 'items' ? this.main() : this.side());
    return new Promise((ok, no) => {
      const tx = db.transaction(store, mode), req = fn(tx.objectStore(store));
      tx.oncomplete = () => ok(req?.result);
      tx.onerror = tx.onabort = () => no(tx.error);
    });
  },
  id: () => crypto.randomUUID().slice(0, 12),
  async projects() { return (await this.run('projects', 'readonly', s => s.getAll())).sort((a, b) => b.at - a.at); },
  project(id) { return this.run('projects', 'readonly', s => s.get(id)); },
  putProject(p) { return this.run('projects', 'readwrite', s => s.put(p)).then(() => p); },
  addProject(name) { const now = Date.now(); return this.putProject({ id: this.id(), name, notes: '', at: now, made: now }); },
  async touch(id) { const p = await this.project(id); if (p) await this.putProject({ ...p, at: Date.now() }); },
  async allItems() { return (await this.run('items', 'readonly', s => s.getAll())).sort((a, b) => a.order - b.order); },
  async items(projectId) { return (await this.run('items', 'readonly', s => s.index('project').getAll(projectId))).sort((a, b) => a.order - b.order); },
  item(id) { return this.run('items', 'readonly', s => s.get(id)); },
  put(item) { return this.run('items', 'readwrite', s => s.put(item)); },
  async add(projectId, item) {
    const full = { id: this.id(), order: Date.now(), ...item, projectId };
    await this.put(full); await this.touch(projectId);
    return full;
  },
  async remove(it) {
    await this.run('items', 'readwrite', s => s.delete(it.id));
    if (it.type !== 'page') await chrome.storage.local.remove('stage:' + it.id);
  },
  async removeProject(id) {
    for (const it of await this.items(id)) await this.remove(it);
    for (const g of await this.guides(id)) await this.removeGuide(g.id);
    await this.run('projects', 'readwrite', s => s.delete(id));
  },
  /* ---- guides made from steps. A guide is { id, projectId, title, intro, lang, earlier, at, made, steps }, each step names its picture in `shot` ---- */
  async guides(projectId) { return (await this.run('guides', 'readonly', s => s.getAll())).filter(g => !projectId || g.projectId === projectId).sort((a, b) => b.at - a.at); },
  guide(id) { return this.run('guides', 'readonly', s => s.get(id)); },
  async addGuide(projectId, g) { const now = Date.now(), full = { title: '', intro: '', lang: 'en', earlier: true, steps: [], ...g, id: this.id(), projectId, at: now, made: now }; await this.run('guides', 'readwrite', s => s.put(full)); return full; },
  // Reads and writes in one go, so a step that is just being recorded and a word that is just being typed never undo each other.
  async editGuide(id, fn) { let g = null; await this.run('guides', 'readwrite', s => { s.get(id).onsuccess = e => { g = e.target.result; if (!g) return; fn(g); g.at = Date.now(); s.put(g); }; }); return g; },
  async removeGuide(id) { for (const s of await this.shotIds(id)) await this.run('shots', 'readwrite', t => t.delete(s)); for (const k of await this.keptIds(`audio:${id}:`)) await this.unkeep(k); await this.run('guides', 'readwrite', s => s.delete(id)); },
  shot(id) { return this.run('shots', 'readonly', s => s.get(id)); },
  putShot(shot) { return this.run('shots', 'readwrite', s => s.put(shot)); },
  async shotIds(guideId) { const out = []; await this.run('shots', 'readonly', s => { s.openCursor().onsuccess = e => { const c = e.target.result; if (!c) return; if (c.value.guideId === guideId) out.push(c.key); c.continue(); }; }); return out; },
  async kept(id) { return (await this.run('kept', 'readonly', s => s.get(id)))?.value; },
  keep(id, value) { return this.run('kept', 'readwrite', s => s.put({ id, value })); },
  unkeep(id) { return this.run('kept', 'readwrite', s => s.delete(id)); },
  // Sounds of a guide's video are kept here as audio:<guide>:<sound>, and named in guide.video.
  keptIds(start) { return this.run('kept', 'readonly', s => s.getAllKeys(IDBKeyRange.bound(start, start + '\uffff'))); },

  marksKey: it => (it.type === 'page' ? Sharh.keyOf(it.real || it.url) : 'stage:' + it.id),
  // A pasted link: an X post or any web page. Returns null when it is not a link.
  async addLink(projectId, text) {
    const x = Sharh.xPost(text);
    if (x) return this.add(projectId, { type: 'x', xid: x[2], title: '@' + x[1], url: `https://x.com/${x[1]}/status/${x[2]}` });
    let u; try { u = new URL(/^https?:\/\//i.test(text.trim()) ? text.trim() : 'https://' + text.trim()); } catch { return null; }
    if (!/^https?:$/.test(u.protocol) || !/\.[a-z]{2,}$|^localhost$/i.test(u.hostname) || /\s/.test(text.trim())) return null;
    const known = (await this.items(projectId)).find(i => i.type === 'page' && this.marksKey(i) === Sharh.keyOf(u.href));
    return known || this.add(projectId, { type: 'page', url: u.href, bare: true, title: u.hostname.replace(/^www\./, '') + (u.pathname === '/' ? '' : u.pathname) });
  },
  async addFiles(projectId, files) {
    let last = null, skipped = 0, order = Date.now();
    for (const f of files) {
      const type = f.type.split('/')[0];
      if (type !== 'image' && type !== 'video') { skipped++; continue; }
      last = await this.add(projectId, { type, blob: f, title: f.name || 'Screenshot', order: order++ });
    }
    return { last, skipped };
  },

  /* ---- sharing and backup ---- */
  async pack(projectIds) {
    const toUrl = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(blob); });
    const out = { app: 'sharh', v: 1, projects: [], items: [], marks: {}, guides: [] };
    const local = await chrome.storage.local.get();
    for (const p of await this.projects()) {
      if (projectIds && !projectIds.includes(p.id)) continue;
      out.projects.push(p);
      for (const it of await this.items(p.id)) {
        const { blob, thumb, ...rest } = it;
        if (blob) rest.blob = await toUrl(blob); if (thumb) rest.thumb = await toUrl(thumb);
        out.items.push(rest);
        const key = this.marksKey(it); if (local[key]) out.marks[key] = local[key];
      }
    }
    for (const g of await this.guides()) {
      if (!out.projects.some(p => p.id === g.projectId)) continue;
      const shots = {}; for (const s of g.steps) if (s.shot) { const pic = await this.shot(s.shot); if (pic) shots[s.shot] = await toUrl(pic.blob); }
      const sounds = {}, used = JSON.stringify(g.video || {}); for (const k of await this.keptIds(`audio:${g.id}:`)) if (used.includes(k)) sounds[k] = await toUrl(await this.kept(k));
      out.guides.push({ ...g, folder: undefined, shots, sounds });
    }
    if (!projectIds) for (const k in local) if (k.startsWith('page:')) out.marks[k] = local[k];
    return new Blob([JSON.stringify(out)], { type: 'application/json' });
  },
  // Files can come from other people, so nothing is taken on trust: only known fields, web links and plain colours.
  async unpack(text) {
    const src = JSON.parse(text);
    if (src?.app !== 'sharh' || !Array.isArray(src.projects) || !Array.isArray(src.items)) throw new Error('format');
    const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : ''), num = v => (Number.isFinite(v) ? v : undefined);
    const web = v => { try { return /^https?:$/.test(new URL(v).protocol) ? v : ''; } catch { return ''; } };
    const file = async (v, kinds) => {
      const m = /^data:((image|video|audio)\/[\w.+-]+);base64,/.exec(v || ''); if (!m || !kinds.includes(m[2])) return null;
      const raw = atob(v.slice(m[0].length)), bytes = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
      return new Blob([bytes], { type: m[1] });
    };
    const TYPES = ['focus', 'highlight', 'blur', 'zoom', 'box', 'arrow', 'pen', 'text', 'reset'];
    const cleanMark = m => {
      const t = m?.target, ok = TYPES.includes(m?.type) && /^#[0-9a-f]{6}$/i.test(m.color) && (m.type === 'reset' || t && ['el', 'text', 'region', 'pts'].includes(t.kind) && typeof t.sel === 'string');
      if (!ok) return null;
      const pts = Array.isArray(t?.pts) ? t.pts.filter(p => Array.isArray(p) && num(p[0]) !== undefined && num(p[1]) !== undefined).map(p => (m.type === 'pen' && num(t.pts[0]?.[2]) !== undefined ? [p[0], p[1], Math.min(1, Math.max(0, num(p[2]) ?? 0.37))] : [p[0], p[1]])) : undefined;   // a third number: how hard the pen pressed
      if (t && ['region', 'pts'].includes(t.kind) && !(pts?.length)) return null;
      if (t?.kind === 'region' && pts.length < 2 || ['arrow', 'pen'].includes(m.type) && pts?.length < (pts?.[0]?.length > 2 ? 1 : 2)) return null;
      return { id: str(m.id, 24) || this.id(), type: m.type, color: m.color, wide: !!m.wide, flat: !!m.flat, group: !!m.group, shown: !!m.shown, at: num(m.at), th: num(m.th), fs: num(m.fs), note: str(m.note, 5000), text: str(m.text, 2000),
        target: t && { kind: t.kind, sel: str(t.sel, 4000), print: str(t.print, 200), quote: str(t.quote, 200), full: str(t.full, 50000), start: num(t.start), end: num(t.end), frac: !!t.frac, pts } };
    };
    const clean = e => (Array.isArray(e?.marks) ? e.marks.map(cleanMark).filter(Boolean) : []);
    const ids = new Map(), names = [], now = Date.now();
    for (const p of src.projects) {
      const made = await this.putProject({ id: this.id(), name: str(p.name, 80), notes: str(p.notes, 50000), at: num(p.at) || now, made: num(p.made) || now });
      ids.set(p.id, made.id); names.push(made.name || Sharh.t('untitled'));
    }
    const marks = {};
    for (const it of src.items) {
      const projectId = ids.get(it.projectId); if (!projectId) continue;
      const base = { id: this.id(), projectId, order: num(it.order) || now, title: str(it.title, 300), url: web(it.url) }, thumb = await file(it.thumb, ['image']);
      if (thumb) base.thumb = thumb;
      if (it.type === 'page' && base.url) await this.put({ ...base, type: 'page' });
      else if (it.type === 'x' && /^\d{1,25}$/.test(it.xid)) await this.put({ ...base, type: 'x', xid: it.xid });
      else if (it.type === 'image' || it.type === 'video') { const blob = await file(it.blob, [it.type]); if (!blob) continue; await this.put({ ...base, type: it.type, blob }); }
      else continue;
      if (it.type !== 'page') { const m = clean(src.marks?.['stage:' + it.id]); if (m.length) marks['stage:' + base.id] = { marks: m, at: now }; }
    }
    for (const [k, e] of Object.entries(src.marks || {})) {
      if (!k.startsWith('page:') || !web(k.slice(5))) continue;
      const m = clean(e), have = (await chrome.storage.local.get(k))[k], seen = new Set(have?.marks.map(x => x.id));
      const all = [...(have?.marks || []), ...m.filter(x => !seen.has(x.id))];
      if (all.length) marks[k] = { marks: all, at: now, title: have?.title || str(e.title, 300), url: have?.url || web(e.url) || k.slice(5) };
    }
    await chrome.storage.local.set(marks);
    for (const raw of Array.isArray(src.guides) ? src.guides : []) {
      const projectId = ids.get(raw?.projectId); if (!projectId) continue;
      const { id } = await this.addGuide(projectId, {}), g = GuideCore.checked(raw), fresh = new Map();
      for (const s of g.steps) { const blob = s.shot && Object.hasOwn(raw.shots || {}, s.shot) && await file(raw.shots[s.shot], ['image']); const was = s.id; s.id = this.id(); fresh.set(was, s.id); s.shot = null; if (blob) { s.shot = this.id(); await this.putShot({ id: s.shot, guideId: id, blob }); } }
      for (const k of new Set(GuideCore.soundsOf(g.video))) { const blob = Object.hasOwn(raw.sounds || {}, k) && await file(raw.sounds[k], ['audio']); if (blob) { const key = `audio:${id}:${this.id()}`; fresh.set(k, key); await this.keep(key, blob); } }
      g.video = GuideCore.renamed(g.video, fresh); await this.editGuide(id, x => Object.assign(x, g));
    }
    return names;
  },
};
