// The Library: projects and what is in them. Kept in IndexedDB because items hold images and videos.
// Marks (highlights, notes and so on) live in chrome.storage.local, one entry per page or item.
const Store = {
  db: null,
  open() {
    return this.db ??= new Promise((ok, no) => {
      const r = indexedDB.open('sharh', 2);
      r.onupgradeneeded = e => {
        const db = r.result, tx = r.transaction, now = Date.now();
        if (e.oldVersion < 1) db.createObjectStore('items', { keyPath: 'id' });
        db.createObjectStore('projects', { keyPath: 'id' });
        const items = tx.objectStore('items');
        items.createIndex('project', 'projectId');
        if (e.oldVersion === 1) items.getAll().onsuccess = q => {     // version 1 had a single unnamed Stage
          if (!q.target.result.length) return;
          tx.objectStore('projects').put({ id: 'stage', name: 'Stage', notes: '', at: now, made: now });
          for (const it of q.target.result) items.put({ ...it, projectId: 'stage' });
        };
      };
      r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); this.db = null; }; ok(r.result); };
      r.onerror = () => { this.db = null; no(r.error); };
    });
  },
  async run(stores, mode, fn) {
    const db = await this.open();
    return new Promise((ok, no) => {
      const tx = db.transaction(stores, mode), req = fn(...[].concat(stores).map(n => tx.objectStore(n)));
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
    await this.run('projects', 'readwrite', s => s.delete(id));
  },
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
    const out = { app: 'sharh', v: 1, projects: [], items: [], marks: {} };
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
      const m = /^data:((image|video)\/[\w.+-]+);base64,/.exec(v || ''); if (!m || !kinds.includes(m[2])) return null;
      const raw = atob(v.slice(m[0].length)), bytes = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
      return new Blob([bytes], { type: m[1] });
    };
    const TYPES = ['focus', 'highlight', 'blur', 'zoom', 'box', 'arrow', 'pen', 'text', 'reset'];
    const cleanMark = m => {
      const t = m?.target, ok = TYPES.includes(m?.type) && /^#[0-9a-f]{6}$/i.test(m.color) && (m.type === 'reset' || t && ['el', 'text', 'region', 'pts'].includes(t.kind) && typeof t.sel === 'string');
      if (!ok) return null;
      const pts = Array.isArray(t?.pts) ? t.pts.filter(p => Array.isArray(p) && num(p[0]) !== undefined && num(p[1]) !== undefined).map(p => [p[0], p[1]]) : undefined;
      if (t && ['region', 'pts'].includes(t.kind) && !(pts?.length)) return null;
      if (t?.kind === 'region' && pts.length < 2 || ['arrow', 'pen'].includes(m.type) && pts?.length < 2) return null;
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
    return names;
  },
};
