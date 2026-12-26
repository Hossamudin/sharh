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
const guard = globalThis.SharhGuard, all = { email: true, phone: true, card: true, secret: true, person: true }, join = (...p) => p.join('');
const PRIVATE = ['npm asked me@example.com', 'me@next', 'me@latest.com', 'mail me at sara.ali+news@example.co.uk now', 'name (at) example.com', 'sara@', '+20 100 123 4567', '01001234567', '(415) 555-2671', '00971 50 123 4567',
  '4111 1111 1111 1111', '5500-0000-0000-0004', 'GB82 WEST 1234 5698 7654 32', '29801011234567', '784-1990-1234567-1',
  join('sk-', 'ant-api03-', 'abcdefghijklmnop1234'), join('gh', 'p_', 'abcdefghijklmnopqrstuvwxyz0123456789'), join('AK', 'IA', 'IOSFODNN7EXAMPLE'), join('ey', 'JhbGciOiJI.', 'eyJzdWIiOiIx.', 'abc123'),
  'password: hunter2!', 'API key = abcd1234', 'كلمة السر: سمسم123', join('postgres://user:', 'pa55@db.example.com/x'),
  '٠١٠٠١٢٣٤٥٦٧', '۰۹۱۲ ۳۴۵ ۶۷۸۹ هاتف: ۰۹۱۲۳۴۵۶۷۸۹', 'Name: Sara Ali', 'الاسم: سارة علي', 'العنوان: ١٢ شارع النيل', 'Address: 12 Example Street', 'Date of birth: 1 May 1990', 'my name is Sara Ali', 'اسمي سارة علي'];
const ORDINARY = ['On 25/12/2026 we met', '2026-12-25', 'Version 5.6.12', '$1,234,567.89', '102.4K likes', '1234567890123', 'ISBN 978-3-16-148410-0', 'from 2019 to 2026', 'about 450 nm',
  'the password is important', '@someone posted', 'Order #0012345678', '1,000,000,000', '0.0001234567', '192.168.1.1', 'Tokens: 1M', 'sk-learn is a library',
  'معك حق في هذا', 'عدد المشاهدات ١٢٣٤', 'This is Claude Opus 5.6', 'اسمي الكتب كثيرة'.slice(5), 'File name', 'Name your price', 'the address bar', 'Cairo, Egypt', 'npm install -g example-tool@latest', 'npx example-tool@1.2.3', 'example-tool@latest'];
for (const t of PRIVATE) test(`hides: ${t.slice(0, 24)}`, () => assert.ok(guard.find(t, all).length));
for (const t of ORDINARY) test(`leaves alone: ${t}`, () => assert.equal(guard.find(t, all).length, 0));
test('redact keeps the rest of the sentence', () => assert.equal(guard.redact('Write to a@example.com today.'), 'Write to [hidden] today.'));

/* ---- the optional AI, without the model itself ---- */
const { tokens, spans, windows, WINDOW } = await import('../extension/ai/tags.mjs');
const NAME = [1, 2], PLACE = [15, 16];
// A stand-in tokenizer: every word is one token, with the space before it, and so is every comma.
const words = t => [...t.matchAll(/,|\s*[^\s,]+/g)].map(m => [0, m.index, m.index + m[0].length]);
const found = (text, tags) => spans(text, words(text), tags).map(([a, b]) => text.slice(a, b));
test('joins the parts of a name', () => assert.deepEqual(found('Ask Sara Ali, please', [0, NAME[0], NAME[1], 0, 0]), ['Sara Ali']));
test('keeps two names apart', () => assert.deepEqual(found('Sara, Omar called', [NAME[0], 0, NAME[0], 0]), ['Sara', 'Omar']));
test('takes the father word before an Arabic name', () => assert.deepEqual(found('رسالة من أبو يوسف اليوم', [0, 0, 0, NAME[0], 0]), ['أبو يوسف']));
test('products are not people', () => {
  for (const s of ['Claude', 'Claude Code', 'Claude Opus 5.6', 'Try Claude', 'Try ClaudeContact sales', 'Contact sales', 'كلود', 'عدل']) assert.deepEqual(found(s, s.split(' ').map((_, i) => NAME[+!!i])), [], s);
  for (const s of ['Claude Dupont', 'Max Weber', 'عادل', 'Grace']) assert.deepEqual(found(s, s.split(' ').map((_, i) => NAME[+!!i])), [s], s);
});
test('drops a scrap of a word', () => assert.deepEqual(spans('Open Figma now', [[0, 0, 4], [0, 4, 8], [0, 8, 10], [0, 10, 14]], [0, 0, NAME[0], 0]), []));
test('a city alone is not an address', () => { assert.deepEqual(found('Cairo, Egypt', [PLACE[0], PLACE[1], PLACE[1]]), []); assert.deepEqual(found('12 Example Street', [PLACE[0], PLACE[1], PLACE[1]]), ['12 Example Street']); });
test('long text is read in overlapping pieces with no gap', () => { for (const n of [1, WINDOW, WINDOW + 1, 900]) { const s = windows(n); assert.equal(s[0], 0); assert.ok(s.at(-1) + WINDOW >= n); s.forEach((x, i) => assert.ok(!i || x - s[i - 1] < WINDOW)); } });
test('finds where each token sits', () => {
  const parts = { 'Hi': ['H', 'i'], ' 😀': ['▁', '<0xF0>', '<0x9F>', '<0x98>', '<0x80>'], ' علي': ['▁ع', 'لي'] }, tok = { encode: p => ({ tokens: parts[p] }), token_to_id: () => 7 };
  assert.deepEqual(tokens(tok, 'Hi 😀 علي').map(t => 'Hi 😀 علي'.slice(t[1], t[2])).filter(Boolean), ['H', 'i', ' ', '😀', '😀', '😀', '😀', ' ع', 'لي']);
});
test('the engine is in the package and the model is pinned', () => {
  const w = read('ai/worker.mjs'); for (const [, f] of w.matchAll(/'\.\/([\w.-]+)'/g)) assert.ok(fs.existsSync(new URL('ai/' + f, dir)), f);
  assert.match(w, /resolve\/[0-9a-f]{40}\//); assert.equal([...w.matchAll(/sha: '[0-9a-f]{64}'/g)].length, 3); assert.ok(manifest.permissions.includes('offscreen'));
});
test('every text exists in both languages', () => { for (const [, k, v] of read('shared.js').matchAll(/\b(brain\w*|guard\w*|word[A-Z]\w*|site[A-Z]\w*|g_\w+): (\[[^\]]*\])/g)) assert.match(v, /[\u0600-\u06ff]/, k); });
