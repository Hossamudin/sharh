// What Sharh cannot do and what to try. The words are in limits-text.js. Nothing here needs the internet.
const $ = id => document.getElementById(id), T = Sharh.t, L = SharhLimits, el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const say = pair => L.pick(pair, Sharh.lang), words = pair => L.fill(say(pair), Sharh.lang, T);
const ALL = L.items(); let leak = false, spoken = '';

// Keys become keycaps, and an address keeps its order inside Arabic text.
const rich = text => text.split(/(<[^>]+>|(?:https?|chrome):\/\/[^\s)،.]*)/).map((p, i) => (i % 2 ? el(p[0] === '<' ? 'kbd' : 'bdi', { dir: 'ltr', textContent: p.replace(/^<|>$/g, '') }) : p));
// Arabic is written in more than one way, so letters that people swap count as the same. A leading "ال" is left out of what you search for.
const plain = s => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[<>]/g, '');
// Everything one entry says, in both languages, with the names of its section and of the buttons in it.
const inside = i => { const all = [L.GROUPS.find(g => g.id === i.group).name, i.what, i.why, ...i.try].flat().join(' '); return plain(all + ' ' + [...all.matchAll(/\{(\w+)\}/g)].map(m => T(m[1])).join(' ')); };

function entry(i) {
  const tries = el('ul', {}, ...i.try.map(x => el('li', {}, ...rich(words(x)))));
  return el('article', { id: i.id },
    ...(i.leak && i.group !== 'hiding' ? [el('span', { className: 'leak', textContent: say(L.TEXT.leak) })] : []),
    el('h3', { tabIndex: -1 }, ...rich(words(i.what)), el('a', { href: '#' + i.id, textContent: '#', ariaLabel: `${say(L.TEXT.link)}: ${say(i.what)}` })),
    el('dl', {}, el('dt', { textContent: say(L.TEXT.why) }), el('dd', { className: 'why' }, ...rich(words(i.why))), el('dt', { textContent: say(L.TEXT.try) }),
      el('dd', {}, tries, ...(i.go ? [el('button', { type: 'button', textContent: T('shortcuts'), onclick: () => chrome.tabs.create({ url: 'chrome://extensions/shortcuts' }) })] : []), ...(i.note ? [el('p', { className: 'note', textContent: say(i.note) })] : []))));
}
function draw() {
  spoken = Sharh.lang; Sharh.apply(); document.title = 'Sharh · ' + say(L.TEXT.title);
  $('title').textContent = say(L.TEXT.title); $('lead').textContent = say(L.TEXT.lead); $('ask').placeholder = say(L.TEXT.find); $('ask').ariaLabel = say(L.TEXT.search); $('leak').textContent = say(L.TEXT.only); $('nav').ariaLabel = say(L.TEXT.groups);
  $('none').firstChild.textContent = say(L.TEXT.none); $('none').lastChild.textContent = say(L.TEXT.reset);
  $('nav').replaceChildren(...L.GROUPS.map(g => el('a', { href: '#' + g.id, textContent: say(g.name) })));
  $('list').replaceChildren(...L.GROUPS.map(g => el('section', { id: g.id }, el('h2', { tabIndex: -1, textContent: say(g.name) }), ...(g.note ? [el('p', { textContent: say(g.note) })] : []), ...ALL.filter(i => i.group === g.id).map(entry))));
  $('more').replaceChildren(say(L.TEXT.more), ' ', el('a', { href: 'https://github.com/Hossamudin/sharh/issues', target: '_blank', rel: 'noopener', textContent: say(L.TEXT.tell) }));
  sift();
}
function sift() {
  const ask = plain($('ask').value).split(/\s+/).filter(Boolean).map(w => (w.length > 4 ? w.replace(/^ال/, '') : w)); let n = 0;
  for (const i of ALL) { const ok = (!leak || i.leak) && (!ask.length || ask.every(w => inside(i).includes(w))); $(i.id).hidden = !ok; n += ok; }
  L.GROUPS.forEach((g, k) => { $('nav').children[k].hidden = $(g.id).hidden = !$(g.id).querySelector('article:not([hidden])'); });
  $('leak').setAttribute('aria-pressed', leak); $('none').hidden = !!n; $('count').textContent = (ask.length || leak) && n ? say(L.TEXT.count).replace('{0}', n) : '';
}
const reset = () => { $('ask').value = ''; leak = false; sift(); };
// A link to one entry: from the menu, the X panel or another page of Sharh. If a search hides it, the search is cleared.
function go() {
  const to = $(decodeURIComponent(location.hash.slice(1))); for (const e of document.querySelectorAll('.here')) e.classList.remove('here');
  if (!to?.matches('article,section')) return;
  if (to.hidden) reset(); if (to.matches('article')) to.classList.add('here');
  to.scrollIntoView(); to.querySelector('h2,h3').focus({ preventScroll: true });
}
// What was found starts at the top, also when you were further down.
const change = () => { sift(); const y = document.querySelector('.wrap').getBoundingClientRect().top + scrollY - 20; if (scrollY > y) scrollTo(0, y); };
$('ask').oninput = change; $('leak').onclick = () => { leak = !leak; change(); };
$('none').lastChild.onclick = () => { reset(); $('ask').focus(); };
$('list').onclick = $('nav').onclick = e => { if (e.target.closest?.('a')?.hash === location.hash) go(); };   // the same link again
$('lang').onclick = async () => { const s = await Sharh.settings(); s.lang = Sharh.lang === 'ar' ? 'en' : 'ar'; await chrome.storage.local.set({ settings: s }); };
chrome.storage.local.onChanged.addListener(c => { if (!c.settings) return; Sharh.pickLang(Sharh.merge(c.settings.newValue)); if (Sharh.lang !== spoken) { draw(); go(); } });
addEventListener('hashchange', go);
Sharh.settings().then(s => { Sharh.pickLang(s); draw(); go(); });
