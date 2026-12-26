import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
const src = f => readFileSync(new URL('../extension/' + f, import.meta.url), 'utf8');
(0, eval)(src('guide-core.js')); (0, eval)(src('send-core.js')); (0, eval)(src('shared.js')); const S = globalThis.SendCore, G = globalThis.GuideCore, W = globalThis.Sharh;

test('http only for this computer and your own network', () => {
  for (const u of ['http://localhost:5678/webhook/a', 'http://127.0.0.1/x', 'http://[::1]:5678/x', 'http://10.0.0.4/x', 'http://172.16.0.1/', 'http://172.31.255.1/', 'http://192.168.1.20:5678/x', 'http://nas:5678/x', 'http://n8n.local/x', 'http://[fd12:3456::1]/x', 'http://[fe80::1]/x', 'http://0x7f.1/x', 'https://example.com/x']) assert.ok(S.address(u).url, u);
  for (const u of ['http://example.com/x', 'http://8.8.8.8/x', 'http://172.32.0.1/', 'http://172.15.0.1/', 'http://192.169.1.1/', 'http://100.64.0.1/', 'http://localhost.example.com/', 'http://10.0.0.1.example.com/', 'http://127.0.0.1.nip.io/', 'http://[2001:db8::1]/', 'http://xlocal.com/']) assert.equal(S.address(u).bad, 'sd_badHttp', u);
});
test('addresses: what is typed, what is asked for', () => {
  assert.deepEqual(S.address(' https://n8n.example.com/webhook/a?b=1#c '), { url: 'https://n8n.example.com/webhook/a?b=1', host: 'n8n.example.com', origins: ['https://n8n.example.com/*'] });
  assert.equal(S.address('n8n.example.com/webhook/a').url, 'https://n8n.example.com/webhook/a'); assert.equal(S.address('localhost:5678/webhook/a').url, 'http://localhost:5678/webhook/a'); assert.deepEqual(S.address('localhost:5678/a').origins, ['http://localhost:5678/*']);
  for (const [u, bad] of [['', 'sd_noUrl'], [undefined, 'sd_noUrl'], ['ftp://a.com/', 'sd_badUrl'], ['javascript:alert(1)', 'sd_badUrl'], ['file:///c:/x', 'sd_badUrl'], ['two words', 'sd_badUrl'], ['https://a:b@example.com/', 'sd_badLogin']]) assert.equal(S.address(u).bad, bad, String(u));
});
test('secret header: names Chrome would drop are refused', () => {
  assert.deepEqual(S.header(' X-Sharh-Key ', ' abc '), { name: 'X-Sharh-Key', value: 'abc' }); assert.ok(S.header('Authorization', 'Bearer x').name); assert.deepEqual(S.header('', ''), { none: true });
  for (const n of ['Cookie', 'Host', 'Content-Type', 'Origin', 'Sec-X', 'Proxy-A', 'a b', 'مفتاح', 'X:Y', '']) assert.equal(S.header(n, 'v').bad, 'sd_badName', n);
  assert.equal(S.header('X-A', '').bad, 'sd_noValue'); for (const v of ['سر', 'a\nb: c', 'a\r\nEvil: 1']) assert.equal(S.header('X-A', v).bad, 'sd_badValue');
});
const step = x => ({ shot: 's', w: 2000, h: 1000, view: [1000, 500], auto: { act: 'click', label: 'Save' }, note: 'My note', url: 'https://example.com/a', pageTitle: 'Page', pageText: 'Text', marks: [{ type: 'text', text: 'LABEL', at: [10, 10], scale: 1, color: '#ffd92e' }, { type: 'ring', rect: { x: 10, y: 10, w: 10, h: 10 }, width: 4 }], ...x });
const built = () => G.build({ title: 'T', intro: 'I', lang: 'en', steps: [step(), step({ shot: undefined })] }), all = { words: true, links: true, pageText: true, marked: true, clean: true };
test('every file is named in the guide, and the other way round', () => {
  const { guide, files } = S.pick(built(), all, G.scale); assert.deepEqual(files.map(f => f.field), ['picture_01', 'clean_01']); assert.equal(guide.steps[0].pictureField, 'picture_01'); assert.equal(guide.steps[0].pictureCleanField, 'clean_01'); assert.equal(guide.steps[1].pictureField, null); assert.equal(guide.steps[1].size, null);
  assert.deepEqual(files.map(f => f.name), ['01.png', '01-clean.png']);
});
test('smaller pictures: size and marks follow, and nothing is made larger', () => {
  const { guide, files } = S.pick(built(), { ...all, small: true }, G.scale); assert.deepEqual(guide.steps[0].size, [1600, 800]); assert.equal(guide.steps[0].marks[1].rect.x, 16); assert.equal(files[0].name, '01.jpg'); assert.equal(guide.steps[0].picture, 'pictures/01.jpg');
  const b = built(); b.steps[0].size = [800, 400]; assert.deepEqual(S.pick(b, { ...all, small: true }, G.scale).guide.steps[0].size, [800, 400]);
});
test('what is not ticked is nowhere in the message', () => {
  const none = JSON.stringify(S.pick(built(), { marked: true }, G.scale).guide); assert.ok(!/My note|LABEL|example\.com|"Page"|"Text"|Save|"I"/.test(none), none);
  const json = S.pick(built(), { ...all, json: true }, G.scale); assert.equal(json.files.length, 0); assert.ok(json.guide.steps.every(s => !s.marks.length && s.picture === null)); assert.ok(!/!\[/.test(G.markdown(json.guide)));
  assert.equal(built().steps[0].note, 'My note');     // the guide itself is left as it was
});
test('page text is on by itself only when hiding was on', () => { assert.ok(S.pageTextSafe([{ pageText: 'a', hid: true }, { pageText: '' }])); assert.ok(!S.pageTextSafe([{ pageText: 'a', hid: true }, { pageText: 'b', hid: false }])); });
test('answers are explained, also those of n8n', () => {
  const lost = p => `{"code":404,"message":"The requested webhook \\"POST ${p}\\" is not registered.","hint":"…"}`, k = (...a) => S.meaning(...a).key;
  assert.equal(k(404, lost('a'), 'https://n.test/webhook-test/a'), 'sd_listen'); assert.equal(k(404, lost('a'), 'https://n.test/webhook/a'), 'sd_activate'); assert.equal(k(404, '{"message":"This webhook is not registered for POST requests. Did you mean to make a GET request?"}', 'https://n.test/webhook/a'), 'sd_post');
  assert.equal(k(500, '<html><pre>Internal Server Error</pre>', 'https://n.test/webhook/a'), 'sd_activate'); assert.equal(k(500, '{"message":"Error in workflow"}', 'https://n.test/webhook/a'), 'sd_broke');
  assert.equal(k(404, 'x', ''), 'sd_404'); assert.equal(k(0, '', ''), 'sd_moved'); assert.equal(k(500, 'No authentication data defined on node!', ''), 'sd_key'); assert.equal(k(500, '', ''), 'sd_broke'); assert.ok(S.meaning(204, '', '').ok); assert.ok(!S.meaning(302, '', '').ok);
  for (let c = 0; c < 600; c++) for (const l of ['en', 'ar']) { W.lang = l; const key = k(c, '', ''); assert.notEqual(W.t(key), key, `${c} ${l}`); }
});
test('one place sends, without cookies and without following to another address', () => {
  const s = src('send.js'); assert.equal(s.match(/fetch\(/g).length, 1); assert.match(s, /credentials: 'omit', redirect: 'manual', referrerPolicy: 'no-referrer'/); assert.ok(!/XMLHttpRequest|sendBeacon|WebSocket|EventSource|chrome\.storage/.test(s));
  for (const f of readdirSync(new URL('../extension/', import.meta.url)).filter(f => f.endsWith('.js') && !/^(send|background)\.js$/.test(f))) assert.ok(!/fetch\(\s*(?!(got\.)?url\))/.test(src(f)), f);
  assert.ok(!/'hooks'|hook-secret|'kept'/.test(src('store.js').split('async pack(')[1]), 'backups never read the addresses');
});
test('the ready n8n workflow: no credentials inside, and its code reads both kinds of message', async () => {
  const w = JSON.parse(readFileSync(new URL('../docs/n8n/sharh-guide-to-article.json', import.meta.url), 'utf8')); assert.ok(!/"credentials"/.test(JSON.stringify(w))); assert.equal(w.active, false);
  const names = w.nodes.map(n => n.name); for (const [from, c] of Object.entries(w.connections)) { assert.ok(names.includes(from)); for (const o of Object.values(c).flat(2)) assert.ok(names.includes(o.node), o.node); }
  const code = w.nodes.find(n => n.type === 'n8n-nodes-base.code').parameters.jsCode, run = body => new Function('$input', code)({ first: () => ({ json: { body }, binary: { picture_01: 1 } }) });
  const { guide } = S.pick(built(), all, G.scale);
  for (const body of [{ guide: JSON.stringify(guide), markdown: 'm' }, { ...guide, markdown: 'm' }]) { const [out] = await run(body); assert.match(out.json.prompt, /My note/); assert.match(out.json.prompt, /Step 1/); assert.match(out.json.rules, /English/); assert.ok(out.binary); }
  assert.throws(() => run({ hello: 1 }), /Sharh/);
});
