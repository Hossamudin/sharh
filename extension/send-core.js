// Sending a guide to a webhook: is the address safe to use, what goes in the message, and what an answer means.
// Pure on purpose: nothing here touches the network (send.js does that, only when you press Send). Tested in tests/send.test.mjs.
//
// The message, also described in docs/webhook.md. POST, one of:
//   multipart/form-data   guide = the object below as JSON text, markdown = the article as text, then one file per picture: picture_01, clean_01, picture_02 …
//   application/json      the object below with `markdown` inside it, and no pictures
// The object is the one GuideCore.build makes (steps.json). Each step also has pictureField and pictureCleanField, the names of its files in this message, or null.
globalThis.SendCore ??= (() => {
  const WIDE = 1600, LIMIT = 16 * 1024 * 1024;     // 16 MB is what n8n accepts unless its owner changed N8N_PAYLOAD_SIZE_MAX
  /* ---- the address ---- */
  // Your own computer and your own network. Everywhere else the way there must be encrypted.
  function isPrivate(host) {
    const h = host.toLowerCase().replace(/\.$/, '');
    if (h === 'localhost' || /\.(localhost|local|internal|home\.arpa)$/.test(h)) return true;
    const v4 = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(h);
    if (v4) { const [a, b] = v4.slice(1).map(Number); return a === 127 || a === 10 || (a === 172 && b > 15 && b < 32) || (a === 192 && b === 168) || (a === 169 && b === 254); }
    if (h.startsWith('[')) return h === '[::1]' || /^\[f[cd][0-9a-f]{2}:/.test(h) || /^\[fe[89ab][0-9a-f]:/.test(h);
    return !h.includes('.');                        // a bare name such as http://nas:5678 only exists on your network
  }
  // Gives { url, host, origins } or { bad: name of the text that explains it }.
  function address(text) {
    let s = String(text ?? '').trim(), u; if (!s) return { bad: 'sd_noUrl' };
    if (!/^[a-z][a-z\d+.-]*:\/\//i.test(s)) { let p = false; try { p = isPrivate(new URL('http://' + s).hostname); } catch {} s = (p ? 'http://' : 'https://') + s; }
    try { u = new URL(s); } catch { return { bad: 'sd_badUrl' }; }
    if (!/^https?:$/.test(u.protocol) || !u.hostname || s.length > 4000 || /\s/.test(s)) return { bad: 'sd_badUrl' };
    if (u.username || u.password) return { bad: 'sd_badLogin' };
    if (u.protocol === 'http:' && !isPrivate(u.hostname)) return { bad: 'sd_badHttp' };
    u.hash = '';
    return { url: u.href, host: u.host, origins: [`${u.protocol}//${u.host}/*`] };
  }
  // Chrome drops these without a word, or they would break the message, so they are refused here instead.
  const TAKEN = /^(accept-charset|accept-encoding|access-control-.*|connection|content-.*|cookie2?|date|dnt|expect|host|keep-alive|origin|permissions-policy|proxy-.*|referer|sec-.*|set-cookie2?|te|trailer|transfer-encoding|upgrade|via|x-http-method.*|x-method-override)$/i;
  function header(name, value) {
    name = String(name ?? '').trim(); value = String(value ?? '').trim();
    if (!name && !value) return { none: true };
    if (!/^[\w!#$%&'*+.^`|~-]{1,100}$/.test(name) || TAKEN.test(name)) return { bad: 'sd_badName' };
    if (!value) return { bad: 'sd_noValue' };
    if (!/^[\x20-\x7e]{1,4000}$/.test(value)) return { bad: 'sd_badValue' };
    return { name, value };
  }

  /* ---- what goes ---- */
  const two = n => String(n).padStart(2, '0');
  // Page text is ticked by itself only when hiding was working at every step that has some. Otherwise it may hold private details nobody covered.
  const pageTextSafe = steps => steps.every(s => !s.pageText || s.hid);
  // guide: from GuideCore.build. want: { json, words, pageText, links, marked, clean, small }. Gives the guide to send and its files.
  function pick(guide, want, scale) {
    const files = [], marked = want.marked && !want.json, clean = want.clean && !want.json, ext = want.small ? 'jpg' : 'png';
    const steps = guide.steps.map(s => {
      const has = !!s.picture, k = has && want.small ? Math.min(1, WIDE / s.size[0]) : 1, a = has && marked, b = has && clean;
      if (a) files.push({ n: s.n, clean: false, field: 'picture_' + two(s.n), name: `${two(s.n)}.${ext}` });
      if (b) files.push({ n: s.n, clean: true, field: 'clean_' + two(s.n), name: `${two(s.n)}-clean.${ext}` });
      return { ...s, ...(!want.words && { title: '', text: '', note: '' }), ...(!want.pageText && { pageText: '' }), ...(!want.links && { url: '', pageTitle: '' }),
        picture: a ? `pictures/${two(s.n)}.${ext}` : null, pictureClean: b ? `pictures-clean/${two(s.n)}.${ext}` : null, pictureField: a ? 'picture_' + two(s.n) : null, pictureCleanField: b ? 'clean_' + two(s.n) : null,
        size: a || b ? [Math.round(s.size[0] * k), Math.round(s.size[1] * k)] : null,
        marks: a || b ? s.marks.filter(m => want.words || m.type !== 'text').map(m => (k < 1 ? scale(m, k) : m)) : [] };
    });
    return { guide: { ...guide, ...(!want.words && { intro: '' }), steps }, files };
  }

  /* ---- the answer ---- */
  // status 0 is a redirect that was not followed. Gives the name of the text that explains it, and `ok` when it arrived.
  function meaning(status, body, url) {
    const lost = /webhook.{0,2100}is not registered/is.test(body), test = /\/webhook-test\//.test(url);
    if (status >= 200 && status < 300) return { ok: true, key: 'sd_ok' };
    if (!status || (status >= 300 && status < 400)) return { key: 'sd_moved' };
    if (status === 405 || (lost && /not registered for POST/i.test(body))) return { key: 'sd_post' };
    if (status === 404 && lost) return { key: test ? 'sd_listen' : 'sd_activate' };
    // n8n 3.7 falls over with a plain page, not its own 404, when a browser asks for a production address that is not on.
    if (status === 500 && /<pre>Internal Server Error/i.test(body) && /\/webhook\//.test(url)) return { key: 'sd_activate' };
    if (status === 404 || status === 410) return { key: 'sd_404' };
    if (status === 401 || status === 403 || status === 407 || /No authentication data defined/i.test(body)) return { key: 'sd_key' };
    if (status === 413) return { key: 'sd_big' };
    if (status === 429) return { key: 'sd_many' };
    if (status === 408 || status === 504 || status === 524) return { key: 'sd_slow' };
    return { key: status >= 500 ? 'sd_broke' : 'sd_no' };
  }
  return { WIDE, LIMIT, isPrivate, address, header, pageTextSafe, pick, meaning };
})();
