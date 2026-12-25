// node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const dir = new URL('../extension/', import.meta.url), read = f => fs.readFileSync(new URL(f, dir), 'utf8');
const files = fs.readdirSync(dir), manifest = JSON.parse(read('manifest.json'));
const en = JSON.parse(read('_locales/en/messages.json')), ar = JSON.parse(read('_locales/ar/messages.json'));

test('every script parses', () => { for (const f of files.filter(f => f.endsWith('.js'))) new vm.Script(read(f), { filename: f }); });

test('the manifest points at real files and messages', () => {
  for (const f of [manifest.background.service_worker, ...Object.values(manifest.icons), ...Object.values(manifest.action.default_icon)]) assert.ok(fs.existsSync(new URL(f, dir)), f);
  for (const [, k] of JSON.stringify(manifest).matchAll(/__MSG_(\w+)__/g)) assert.ok(en[k] && ar[k], k);
  for (const l of [en, ar]) { assert.ok(l.name.message.length <= 75); assert.ok(l.desc.message.length <= 132); }
});

test('pages load only files from the package', () => {
  for (const f of files.filter(f => f.endsWith('.html'))) for (const [, u] of read(f).matchAll(/(?:src|href)="([^"#]+)/g)) assert.ok(fs.existsSync(new URL(u, dir)), `${f}: ${u}`);
});

// Key-shaped samples are put together here, so that no scanner mistakes them for real ones.
new vm.Script(read('guard.js')).runInThisContext();
const guard = globalThis.SharhGuard, all = { email: true, phone: true, card: true, secret: true }, join = (...p) => p.join('');
const PRIVATE = ['mail me at sara.ali+news@example.co.uk now', 'name (at) example.com', 'sara@', '+20 100 123 4567', '01001234567', '(415) 555-2671', '00971 50 123 4567',
  '4111 1111 1111 1111', '5500-0000-0000-0004', 'GB82 WEST 1234 5698 7654 32', '29801011234567', '784-1990-1234567-1',
  join('sk-', 'ant-api03-', 'abcdefghijklmnop1234'), join('gh', 'p_', 'abcdefghijklmnopqrstuvwxyz0123456789'), join('AK', 'IA', 'IOSFODNN7EXAMPLE'), join('ey', 'JhbGciOiJI.', 'eyJzdWIiOiIx.', 'abc123'),
  'password: hunter2!', 'API key = abcd1234', 'كلمة السر: سمسم123', join('postgres://user:', 'pa55@db.example.com/x')];
const ORDINARY = ['On 25/12/2026 we met', '2026-12-25', 'Version 5.6.12', '$1,234,567.89', '102.4K likes', '1234567890123', 'ISBN 978-3-16-148410-0', 'from 2019 to 2026', 'about 450 nm',
  'the password is important', '@someone posted', 'Order #0012345678', '1,000,000,000', '0.0001234567', '192.168.1.1', 'Tokens: 1M', 'sk-learn is a library'];
for (const t of PRIVATE) test(`hides: ${t.slice(0, 24)}`, () => assert.ok(guard.find(t, all).length));
for (const t of ORDINARY) test(`leaves alone: ${t}`, () => assert.equal(guard.find(t, all).length, 0));
test('redact keeps the rest of the sentence', () => assert.equal(guard.redact('Write to a@example.com today.'), 'Write to [hidden] today.'));
