import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = f => fs.readFileSync(new URL('../extension/' + f, import.meta.url), 'utf8');

// The background part on its own, with only as much of Chrome as it asks for.
async function icon({ keys = {}, store = {}, type = 'development', reason }) {
  const did = { popup: null, checked: null, reloads: 0, opened: null }, on = { addListener(f) { this.f = f; } };
  const local = { get: async k => (k === 'straight' || k === 'keyMoved' ? { [k]: store[k] } : store), set: async v => { Object.assign(store, v); }, onChanged: { addListener() {} } };
  const chrome = {
    storage: { local }, commands: { getAll: async () => Object.entries(keys).map(([name, shortcut]) => ({ name, shortcut })) }, management: { getSelf: async () => ({ installType: type }) },
    action: { setPopup: async p => { did.popup = p.popup; } }, contextMenus: { update: async (_, p) => { did.checked = p.checked; }, removeAll: async () => {}, create() {} },
    runtime: { onInstalled: { ...on }, onStartup: { ...on }, reload: () => { did.reloads++; } }, tabs: { onUpdated: { ...on }, onRemoved: { ...on } },
  };
  const box = vm.createContext({ chrome, DO: {}, WELCOME: 'w', openPage: u => { did.opened = u; }, Sharh: { settings: async () => ({}), pickLang() {}, t: k => k } });
  vm.runInContext(read('icon-back.js') + ';globalThis.Icon = Icon;', box);
  await box.Icon.settle(); if (reason) await box.Icon.moveKey(reason);
  return { ...did, store, Icon: box.Icon, did };
}

test('new install: the menu, and the key on its own command', async () => {
  const r = await icon({ keys: { _execute_action: '', 'open-sharh': 'Alt+S' }, reason: 'install' });
  assert.equal(r.popup, 'popup.html'); assert.equal(r.checked, false); assert.equal(r.reloads, 0); assert.equal(r.store.straight, false);
});
test('the key is still on the icon: a click works as before, until the menu is chosen', async () => {
  const r = await icon({ keys: { _execute_action: 'Alt+S', 'open-sharh': '' }, reason: 'update' });
  assert.equal(r.popup, ''); assert.equal(r.checked, true); assert.equal(r.reloads, 0); assert.equal(r.store.straight, undefined);
  await r.Icon.choose(false); await r.Icon.settle();
  assert.equal(r.did.popup, 'popup.html'); assert.equal(r.did.opened, 'w#move');
});
test('no key anywhere after an update: a folder reads itself again, once; a store copy cannot', async () => {
  const keys = { _execute_action: '', 'open-sharh': '' }, first = await icon({ keys, reason: 'update' });
  assert.equal(first.reloads, 1);
  assert.equal((await icon({ keys, reason: 'update', store: first.store })).reloads, 0);
  assert.equal((await icon({ keys, reason: 'update', type: 'normal' })).reloads, 0);
});
test('your own choice wins over where the key is', async () => {
  assert.equal((await icon({ keys: { _execute_action: 'Alt+Q' }, store: { straight: false } })).popup, 'popup.html');
  assert.equal((await icon({ keys: { 'open-sharh': 'Alt+S' }, store: { straight: true } })).popup, '');
});
test('every text of the menu exists in both languages', () => {
  const words = read('shared.js'), used = [...(read('popup.js') + read('popup.html') + read('icon-back.js')).matchAll(/'((?:m|gd)_\w+|hide[A-Z]\w+|straight\w*|openLib|every\w*|tabs|help|failed)'|data-t="(\w+)"/g)].map(m => m[1] || m[2]);
  assert.ok(used.length > 25);
  for (const k of new Set(used)) assert.match(words, new RegExp(`\\b${k}: \\['[^']+', '[^']*[\\u0600-\\u06ff][^']*'\\]|\\b${k}: \\['العربية'`), k);
});
