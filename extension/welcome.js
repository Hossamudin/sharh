// First-run guide and practice page. The overlay runs right here, so people learn by doing.
const overlay = globalThis.__sharh, $ = id => document.getElementById(id), T = Sharh.t;
let main = 'Alt+S', lib = 'Alt+Shift+S', myTab = null;
const TEXT = {
  en: {
    brand: 'Sharh', h1: 'Point at anything on a page while you record',
    lead: 'Mark up the real web page first. Then press one key for each step while your screen recorder is running.',
    pTitle: 'Practise on this page', p1: 'People follow one thing at a time. When a page is full of text, they read ahead of you, and they stop listening. Blur what does not matter yet, and they stay with your voice.',
    p2: 'Prepare the steps before you record. If you make a mistake, press Esc and start again. Your steps are still there, in the same order.',
    lookTitle: 'Pick the cursor for the moment', lookText: 'Press C for the settings. While presenting, press the number to switch, and press it again to go back to normal.',
    keysTitle: 'Every key', recTitle: 'Recording', privTitle: 'Your pages stay yours',
    priv: 'Everything you mark, write or add is kept on this computer. Sharh has no account, no server and no tracking. X posts are loaded from X when you show one. The AI request is only copied to your clipboard, and you choose where to paste it.',
    fairTitle: 'Before you publish a video', fair: ['Watch the recording first. Sharh covers private details on screen, but it can miss some, and it cannot cover pictures, videos, the address bar or other apps. If a password or key was shown, change it.', 'Covered text is still on the page. This is for videos, not for sending someone a document.', 'Make sure you may show the page, post or clip, and do not mark it up in a way that changes its meaning.', 'Check steps written by an AI before you present them.', 'Sharh is free and comes as it is, with no guarantee. It is not made by or connected to X, Google, Anthropic, OpenAI or the sites you mark up.'],
    byTitle: 'Made by Hossamudin Hassan', by: 'Videos and courses about AI and automation at Khabeer Online. Sharh is free and open source.', code: 'Source code', site: 'Khabeer Online',
    tryTitle: 'Try it now', done: 'That is all you need. Open any page and press the same key.',
    looks: ['Your own cursor', 'Less distracting while you talk', 'Easy to see on a phone screen', 'For “click here” moments', 'A soft circle, good for following along', 'A glowing dot with a trail, good on charts and video', 'Darkens everything except where you point', 'Keeps one line of text lit while you read aloud'],
    keys: [['F', 'Focus: blur everything except what you click or drag around'], ['H', 'Highlight: drag over text, or click a sentence'], ['B', 'Hide something, to reveal it later'], ['Z', 'Zoom in on something'], ['R A P T', 'Box, arrow, freehand, label'], ['E', 'Edit: move, resize, recolour, change the words'], ['X', 'Hide emails, phone numbers, cards, passwords and keys automatically'], ['Shift + X', 'Hide the selected word, or the one under the pointer, everywhere'], ['I', 'Get steps written by any AI you use'], ['V', 'Use the page normally'], ['1 – 5', 'Colour'], ['0', 'Add a step that returns to the full view'],
      ['Ctrl + scroll', 'Zoom freely at the pointer. Move to an edge to look around'], ['D', 'Quick ink: draw, and it fades by itself'], ['C', 'Cursor'], ['G', 'Save a screenshot with your marks'], ['L', 'Save the page to the Library'], ['S', 'Steps: reorder, group, delete, or save a picture of each one'], ['N', 'Your private notes and a timer, in another window'], ['M', 'Hide the toolbar'], ['Ctrl + Z', 'Undo'], ['Ctrl + Y', 'Redo'], ['Delete', 'Remove the mark you chose, or the one under the pointer'], ['Shift + Delete', 'Clear the whole page. You can undo it'], ['Enter', 'Present'], ['→ ←', 'Next and back, while presenting. A clicker works too'], ['K', 'Play or pause the video on the page'], ['Esc', 'Step back out']],
    rec: ['Record only the page area. The step counter sits on the Sharh icon, so it stays out of the video.', 'If you have a second screen, the notes window opens there. Keep it outside the area you record.', 'In a project, → continues from one page to the next by itself.', 'For a cursor that Sharh draws, turn off “capture cursor” in your recorder if you see two.'],
    todo: () => [[`Press <${main}>`, () => overlay.open], ['Press <F> and click a paragraph', () => overlay.types.includes('focus')], ['Press <H> and click a sentence', () => overlay.types.includes('highlight')], ['Press <Enter>, then <→> for each step', () => overlay.presenting && overlay.stepNo > 0], ['Press <6> for the laser, then <Esc>', () => seen.laser]],
  },
  ar: {
    brand: 'شرح', h1: 'أشِر إلى أي شيء في الصفحة أثناء التسجيل',
    lead: 'ضع علاماتك على الصفحة الحقيقية أولًا. ثم اضغط زرًا واحدًا لكل خطوة أثناء تسجيل الشاشة.',
    pTitle: 'جرّب على هذه الصفحة', p1: 'الناس تتابع شيئًا واحدًا في كل مرة. عندما تكون الصفحة مليئة بالنص يسبقونك في القراءة ويتوقفون عن الاستماع. موّه ما لم يأتِ دوره بعد، وسيبقون مع صوتك.',
    p2: 'جهّز الخطوات قبل التسجيل. إذا أخطأت اضغط Esc وابدأ من جديد. ستجد خطواتك كما هي وبنفس الترتيب.',
    lookTitle: 'اختر المؤشر المناسب للحظة', lookText: 'اضغط C للإعدادات. وأثناء العرض اضغط الرقم للتبديل، واضغطه مرة أخرى للرجوع للمؤشر العادي.',
    keysTitle: 'كل الاختصارات', recTitle: 'أثناء التسجيل', privTitle: 'صفحاتك تبقى لك',
    priv: 'كل ما تظلله أو تكتبه أو تضيفه محفوظ على جهازك فقط. لا يوجد حساب ولا خادم ولا تتبع. منشورات X تُحمَّل من موقع X عند عرضها. وطلب الذكاء الاصطناعي يُنسخ إلى الحافظة فقط، وأنت تختار أين تلصقه.',
    fairTitle: 'قبل أن تنشر الفيديو', fair: ['شاهد التسجيل أولًا. شرح يغطي البيانات الخاصة على الشاشة، لكن قد يفوته شيء، ولا يغطي الصور والفيديو وشريط العنوان والبرامج الأخرى. إذا ظهرت كلمة سر أو مفتاح فغيّره.', 'النص المغطى ما زال موجودًا في الصفحة. هذا للفيديو، وليس لإرسال مستند لشخص آخر.', 'تأكد أن من حقك عرض الصفحة أو المنشور أو المقطع، ولا تضع علامات تغيّر معناه.', 'راجع الخطوات التي يكتبها الذكاء الاصطناعي قبل عرضها.', 'شرح مجاني ويُقدَّم كما هو بدون أي ضمان. وليس من إنتاج X أو Google أو Anthropic أو OpenAI أو المواقع التي تشرحها، ولا صلة له بها.'],
    byTitle: 'من إعداد حسام الدين حسن', by: 'فيديوهات وكورسات عن الذكاء الاصطناعي والأتمتة في خبير أونلاين. شرح مجاني ومفتوح المصدر.', code: 'الكود المصدري', site: 'خبير أونلاين',
    tryTitle: 'جرّب الآن', done: 'هذا كل ما تحتاجه. افتح أي صفحة واضغط نفس الاختصار.',
    looks: ['مؤشرك المعتاد', 'أقل تشتيتًا أثناء الكلام', 'واضح حتى على شاشة الموبايل', 'للحظات «اضغط هنا»', 'دائرة خفيفة تساعد على المتابعة', 'نقطة مضيئة لها أثر، مناسبة للرسوم والفيديو', 'يعتّم كل شيء ما عدا مكان المؤشر', 'يضيء سطرًا واحدًا وأنت تقرأ بصوت عالٍ'],
    keys: [['F', 'تركيز: يموّه كل شيء إلا ما تختاره'], ['H', 'تظليل: اسحب على النص أو اضغط على جملة'], ['B', 'إخفاء شيء لتكشفه لاحقًا'], ['Z', 'تكبير جزء من الصفحة'], ['R A P T', 'مربع، سهم، رسم حر، ملصق'], ['E', 'تعديل: انقل وغيّر الحجم واللون والكلمات'], ['X', 'أخفِ الإيميلات والأرقام والبطاقات وكلمات السر والمفاتيح تلقائيًا'], ['Shift + X', 'أخفِ الكلمة المحددة، أو التي تحت المؤشر، في كل مكان'], ['I', 'خطوات يكتبها لك أي ذكاء اصطناعي تستخدمه'], ['V', 'استخدم الصفحة عادي'], ['1 – 5', 'اللون'], ['0', 'أضف خطوة ترجع للعرض الكامل'],
      ['Ctrl + scroll', 'تكبير حر عند المؤشر. حرّكه نحو الحافة لتتجول'], ['D', 'حبر سريع: ارسم وسيختفي وحده'], ['C', 'المؤشر'], ['G', 'احفظ لقطة شاشة مع علاماتك'], ['L', 'احفظ الصفحة في المكتبة'], ['S', 'الخطوات: ترتيب ودمج وحذف، أو حفظ صورة لكل خطوة'], ['N', 'ملاحظاتك الخاصة ومؤقت في نافذة أخرى'], ['M', 'أخفِ شريط الأدوات'], ['Ctrl + Z', 'تراجع'], ['Ctrl + Y', 'إعادة'], ['Delete', 'احذف العلامة المختارة أو التي تحت المؤشر'], ['Shift + Delete', 'امسح علامات الصفحة كلها، ويمكنك التراجع'], ['Enter', 'ابدأ العرض'], ['→ ←', 'التالي والسابق أثناء العرض. ويعمل مع جهاز التقديم'], ['K', 'شغّل أو أوقف الفيديو في الصفحة'], ['Esc', 'رجوع خطوة للخارج']],
    rec: ['سجّل مساحة الصفحة فقط. عدّاد الخطوات يظهر على أيقونة شرح، فلا يظهر في الفيديو.', 'إذا كانت لديك شاشة ثانية ستفتح نافذة الملاحظات عليها. أبقها خارج منطقة التسجيل.', 'في المشروع، زر → ينقلك من صفحة إلى التي بعدها تلقائيًا.', 'مع المؤشرات التي يرسمها شرح، أوقف «التقاط المؤشر» في برنامج التسجيل إذا ظهر لك مؤشران.'],
    todo: () => [[`اضغط <${main}>`, () => overlay.open], ['اضغط <F> ثم اضغط على فقرة', () => overlay.types.includes('focus')], ['اضغط <H> ثم اضغط على جملة', () => overlay.types.includes('highlight')], ['اضغط <Enter> ثم <→> لكل خطوة', () => overlay.presenting && overlay.stepNo > 0], ['اضغط <6> لليزر، ثم <Esc>', () => seen.laser]],
  },
};
const LINKS = [['YouTube', 'https://www.youtube.com/@ePreneurs'], ['LinkedIn', 'https://www.linkedin.com/in/hossamudin/'], ['Facebook', 'https://www.facebook.com/KhabeerOnline'], ['Instagram', 'https://www.instagram.com/epreneurshossam/'], ['TikTok', 'https://www.tiktok.com/@hossamudinepreneurs'], ['site', 'https://khabeer.online'], ['code', 'https://github.com/Hossamudin/sharh']];
const seen = {}, ticks = [];
const keycap = t => { const k = document.createElement('kbd'); k.textContent = t; k.dir = 'ltr'; return k; };
const rich = text => text.split(/<([^>]+)>/).map((p, i) => (i % 2 ? keycap(p) : p));
const row = (...cells) => { const tr = document.createElement('tr'); for (const c of cells) { const td = document.createElement('td'); td.append(...[].concat(c)); tr.append(td); } return tr; };
function render() {
  const w = TEXT[Sharh.lang];
  Sharh.apply(); for (const e of document.querySelectorAll('[data-w]')) e.textContent = w[e.dataset.w];
  $('looks').replaceChildren(...Sharh.LOOKS.map((k, i) => { const b = document.createElement('b'); b.textContent = T('k_' + k); return row(keycap(String(i + 1)), b, w.looks[i]); }));
  $('keys').replaceChildren(row(keycap(main), T('present') === 'Present' ? 'Open or close Sharh on a page' : 'افتح شرح أو أغلقه في الصفحة'), row(keycap(lib), T('openLib')), ...w.keys.map(([k, t]) => row(keycap(k), t)));
  $('rec').replaceChildren(...w.rec.map(t => { const li = document.createElement('li'); li.textContent = t; return li; }));
  $('fair').replaceChildren(...w.fair.map(t => { const li = document.createElement('li'); li.textContent = t; return li; }));
  $('links').replaceChildren(...LINKS.map(([k, href]) => { const a = document.createElement('a'); Object.assign(a, { href, target: '_blank', rel: 'noopener', textContent: w[k] || k }); return a; }));
  $('todo').replaceChildren(...w.todo().map(([t]) => { const li = document.createElement('li'), d = document.createElement('div'); d.append(...rich(t)); li.append(d); return li; }));
  watch();
}
function watch() {
  if (seen.laserOn && !overlay.presenting) seen.laser = true;
  TEXT[Sharh.lang].todo().forEach(([, test], i) => { if (!ticks[i] && test()) ticks[i] = true; $('todo').children[i]?.classList.toggle('ok', !!ticks[i]); });
  $('done').hidden = ticks.filter(Boolean).length < 5;
}
setInterval(watch, 300);
chrome.storage.local.onChanged.addListener(c => {
  const s = c.settings?.newValue; if (!s) return;
  if (s.look === 'laser') seen.laserOn = true;
  const was = Sharh.lang; if (s.lang) { Sharh.lang = s.lang; if (was !== s.lang || document.documentElement.lang !== s.lang) render(); }
});
chrome.runtime.onMessage.addListener(m => { if (m.to !== myTab) return; if (m.type === 'toggle') overlay.toggle(); else overlay.hear(m); });
$('lib').onclick = () => chrome.runtime.sendMessage({ type: 'library' });
$('lang').onclick = async () => { const s = await Sharh.settings(); s.lang = Sharh.lang === 'ar' ? 'en' : 'ar'; await chrome.storage.local.set({ settings: s }); };
(async () => {
  myTab = (await chrome.tabs.getCurrent()).id;
  Sharh.pickLang(await Sharh.settings());
  for (const c of await chrome.commands.getAll()) { if (c.name === '_execute_action' && c.shortcut) main = c.shortcut; if (c.name === 'open-library' && c.shortcut) lib = c.shortcut; }
  overlay.setPage('demo:welcome'); render();
})();
