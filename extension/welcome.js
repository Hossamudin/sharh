// Help: every key, recording, privacy, about. Sharh works right here too. The lessons are in practice.html.
const overlay = globalThis.__sharh, $ = id => document.getElementById(id), T = Sharh.t;
let main = 'Alt+S', lib = 'Alt+Shift+S', stuck = '', myTab = null;
const TEXT = {
  en: {
    brand: 'Sharh', h1: 'Point at anything on a page while you record',
    lead: 'Mark up the real web page first. Then press one key for each step while your screen recorder is running.',
    pTitle: 'One thing at a time', p1: 'People follow one thing at a time. When a page is full of text, they read ahead of you, and they stop listening. Blur what does not matter yet, and they stay with your voice.',
    p2: 'Prepare the steps before you record. If you make a mistake, press Esc and start again. Your steps are still there, in the same order.',
    lookTitle: 'Pick the cursor for the moment', lookText: 'Press C for the settings. While presenting, press the number to switch, and press it again to go back to normal.',
    keysTitle: 'Every key', icon: 'Sharh icon', iconText: 'A menu: open Sharh here, the Library, hiding, the check before recording, the second screen and guides', move: 'Chrome kept <{0}> on the Sharh icon, so it does the same as a click on the icon. To let the icon show the menu while <{0}> opens Sharh at once: open the shortcuts page, find “Open or close Sharh on a page”, press the pencil, then press <{0}>.', recTitle: 'Recording', privTitle: 'Your pages stay yours',
    priv: 'Everything you mark, write or add is kept on this computer. Sharh has no account, no server and no tracking. X posts are loaded from X when you show one. The AI request is only copied to your clipboard, and you choose where to paste it. A guide is sent only when you press Send, to the address you typed.',
    fairTitle: 'Before you publish a video', fair: ['Watch the recording first. Sharh covers private details on screen, but it can miss some, and it cannot cover pictures, videos, the address bar or other apps. If a password or key was shown, change it.', 'Covered text is still on the page. This is for videos, not for sending someone a document.', 'Make sure you may show the page, post or clip, and do not mark it up in a way that changes its meaning.', 'Check steps written by an AI before you present them.', 'Sharh is free and comes as it is, with no guarantee. It is not made by or connected to X, Google, Anthropic, OpenAI or the sites you mark up.'],
    byTitle: 'Made by Hossamudin Hassan', by: 'Videos and courses about AI and automation at Khabeer Online. Sharh is free and open source.', code: 'Source code', site: 'Khabeer Online',
    tryTitle: 'Learn by doing', how: 'Small lessons on a pretend shop. The basics take about 3 minutes.', some: '{0} of {1} lessons finished', go: 'Start practising', more: 'Go on practising',
    looks: ['Your own cursor', 'Less distracting while you talk', 'Easy to see on a phone screen', 'For “click here” moments', 'A soft circle, good for following along', 'A glowing dot with a trail, good on charts and video', 'Darkens everything except where you point', 'Keeps one line of text lit while you read aloud'],
    keys: [['F', 'Focus: blur everything except what you click or drag around'], ['H', 'Highlight: drag over text, or click a sentence'], ['B', 'Hide something, to reveal it later'], ['Z', 'Zoom in on something'], ['R A P T', 'Box, arrow, freehand, label'], ['E', 'Edit: move, resize, recolour, change the words'], ['X', 'Hide emails, phone numbers, cards, passwords and keys automatically'], ['Shift + X', 'Hide the selected word, or the one under the pointer, everywhere'], ['I', 'Get steps written by any AI you use'], ['V', 'Use the page normally'], ['J', 'Freeze: a still picture of the page, for menus that close when the mouse moves. Press again to go back'], ['Alt + letter', 'Choose a tool while you are typing in a text box, such as Alt + A for the arrow'], ['1 – 5', 'Colour'], ['0', 'Add a step that returns to the full view'],
      ['Ctrl + scroll', 'Zoom freely at the pointer. Move to an edge to look around'], ['D', 'Quick ink: draw, and it fades by itself'], ['P  D', 'Drawing pens and tablets work here: press harder for a thicker line, and use the eraser end to erase. So far tested with simulated pen input only'], ['C', 'Cursor'], ['G', 'Save a screenshot with your marks'], ['L', 'Save the page to the Library'], ['S', 'Steps: reorder, group, delete, or save a picture of each one'], ['N', 'Second screen: the tools, your private notes and a timer, in another window. It can keep the toolbar off the page you record'], ['M', 'Hide the toolbar'], ['O', 'Shrink the toolbar to a small Sharh button, or open it again. Drag the dots on the toolbar to move it to any side'], ['Ctrl + Z', 'Undo'], ['Ctrl + Y', 'Redo'], ['Delete', 'Remove the mark you chose, or the one under the pointer'], ['Shift + Delete', 'Clear the whole page. You can undo it'], ['Enter', 'Present'], ['→ ←', 'Next and back, while presenting. A clicker works too'], ['K', 'Play or pause the video on the page'], ['Esc', 'Step back out']],
    rec: ['Record only the page area. The step counter sits on the Sharh icon, so it stays out of the video.', 'If you have a second screen, press N: the tools and your notes open there. Switch on “Keep the toolbar off the recorded page” and the page shows only your marks. Keep that window outside the area you record.', 'In a project, → continues from one page to the next by itself.', 'With Live movement the cursor is your real mouse cursor, so keep “capture cursor” on in your recorder. With Smooth, Sharh draws it: turn that option off if you see two.'],
  },
  ar: {
    brand: 'شرح', h1: 'أشِر إلى أي شيء في الصفحة أثناء التسجيل',
    lead: 'ضع علاماتك على الصفحة الحقيقية أولًا. ثم اضغط زرًا واحدًا لكل خطوة أثناء تسجيل الشاشة.',
    pTitle: 'شيء واحد في كل مرة', p1: 'الناس تتابع شيئًا واحدًا في كل مرة. عندما تكون الصفحة مليئة بالنص يسبقونك في القراءة ويتوقفون عن الاستماع. موّه ما لم يأتِ دوره بعد، وسيبقون مع صوتك.',
    p2: 'جهّز الخطوات قبل التسجيل. إذا أخطأت اضغط Esc وابدأ من جديد. ستجد خطواتك كما هي وبنفس الترتيب.',
    lookTitle: 'اختر المؤشر المناسب للحظة', lookText: 'اضغط C للإعدادات. وأثناء العرض اضغط الرقم للتبديل، واضغطه مرة أخرى للرجوع للمؤشر العادي.',
    keysTitle: 'كل الاختصارات', icon: 'أيقونة شرح', iconText: 'قائمة: افتح شرح هنا، والمكتبة، والإخفاء، والفحص قبل التسجيل، والشاشة الثانية، والأدلة', move: 'أبقى Chrome الاختصار <{0}> على أيقونة شرح، فهو يفعل نفس ما يفعله الضغط على الأيقونة. لتُظهر الأيقونة القائمة ويفتح <{0}> شرح مباشرة: افتح صفحة الاختصارات، وابحث عن «افتح شرح أو أغلقه في الصفحة»، واضغط على القلم ثم اضغط <{0}>.', recTitle: 'أثناء التسجيل', privTitle: 'صفحاتك تبقى لك',
    priv: 'كل ما تظلله أو تكتبه أو تضيفه محفوظ على جهازك فقط. لا يوجد حساب ولا خادم ولا تتبع. منشورات X تُحمَّل من موقع X عند عرضها. وطلب الذكاء الاصطناعي يُنسخ إلى الحافظة فقط، وأنت تختار أين تلصقه. ولا يُرسل أي دليل إلا عندما تضغط «أرسل»، وإلى العنوان الذي كتبته فقط.',
    fairTitle: 'قبل أن تنشر الفيديو', fair: ['شاهد التسجيل أولًا. شرح يغطي البيانات الخاصة على الشاشة، لكن قد يفوته شيء، ولا يغطي الصور والفيديو وشريط العنوان والبرامج الأخرى. إذا ظهرت كلمة سر أو مفتاح فغيّره.', 'النص المغطى ما زال موجودًا في الصفحة. هذا للفيديو، وليس لإرسال مستند لشخص آخر.', 'تأكد أن من حقك عرض الصفحة أو المنشور أو المقطع، ولا تضع علامات تغيّر معناه.', 'راجع الخطوات التي يكتبها الذكاء الاصطناعي قبل عرضها.', 'شرح مجاني ويُقدَّم كما هو بدون أي ضمان. وليس من إنتاج X أو Google أو Anthropic أو OpenAI أو المواقع التي تشرحها، ولا صلة له بها.'],
    byTitle: 'من إعداد حسام الدين حسن', by: 'فيديوهات وكورسات عن الذكاء الاصطناعي والأتمتة في خبير أونلاين. شرح مجاني ومفتوح المصدر.', code: 'الكود المصدري', site: 'خبير أونلاين',
    tryTitle: 'تعلّم بالتجربة', how: 'دروس صغيرة على متجر وهمي. الأساسيات تأخذ حوالي 3 دقائق.', some: 'أنهيت {0} من {1} دروس', go: 'ابدأ التدريب', more: 'أكمل التدريب',
    looks: ['مؤشرك المعتاد', 'أقل تشتيتًا أثناء الكلام', 'واضح حتى على شاشة الموبايل', 'للحظات «اضغط هنا»', 'دائرة خفيفة تساعد على المتابعة', 'نقطة مضيئة لها أثر، مناسبة للرسوم والفيديو', 'يعتّم كل شيء ما عدا مكان المؤشر', 'يضيء سطرًا واحدًا وأنت تقرأ بصوت عالٍ'],
    keys: [['F', 'تركيز: يموّه كل شيء إلا ما تختاره'], ['H', 'تظليل: اسحب على النص أو اضغط على جملة'], ['B', 'إخفاء شيء لتكشفه لاحقًا'], ['Z', 'تكبير جزء من الصفحة'], ['R A P T', 'مربع، سهم، رسم حر، ملصق'], ['E', 'تعديل: انقل وغيّر الحجم واللون والكلمات'], ['X', 'أخفِ الإيميلات والأرقام والبطاقات وكلمات السر والمفاتيح تلقائيًا'], ['Shift + X', 'أخفِ الكلمة المحددة، أو التي تحت المؤشر، في كل مكان'], ['I', 'خطوات يكتبها لك أي ذكاء اصطناعي تستخدمه'], ['V', 'استخدم الصفحة عادي'], ['J', 'تجميد: صورة ثابتة للصفحة، للقوائم التي تختفي عندما يتحرك المؤشر. اضغطه مرة أخرى للرجوع'], ['Alt + letter', 'اختر أداة وأنت تكتب داخل خانة، مثل Alt + A للسهم'], ['1 – 5', 'اللون'], ['0', 'أضف خطوة ترجع للعرض الكامل'],
      ['Ctrl + scroll', 'تكبير حر عند المؤشر. حرّكه نحو الحافة لتتجول'], ['D', 'حبر سريع: ارسم وسيختفي وحده'], ['P  D', 'أقلام الرسم والتابلت تعمل هنا: اضغط أكثر ليصبح الخط أسمك، وامسح بطرف الممحاة. جُرّبت حتى الآن بمحاكاة القلم فقط'], ['C', 'المؤشر'], ['G', 'احفظ لقطة شاشة مع علاماتك'], ['L', 'احفظ الصفحة في المكتبة'], ['S', 'الخطوات: ترتيب ودمج وحذف، أو حفظ صورة لكل خطوة'], ['N', 'الشاشة الثانية: الأدوات وملاحظاتك الخاصة ومؤقت في نافذة أخرى. ويمكنها إبعاد شريط الأدوات عن الصفحة التي تسجلها'], ['M', 'أخفِ شريط الأدوات'], ['O', 'صغّر شريط الأدوات إلى زر شرح صغير، أو افتحه من جديد. واسحب النقاط التي على الشريط لنقله إلى أي جانب'], ['Ctrl + Z', 'تراجع'], ['Ctrl + Y', 'إعادة'], ['Delete', 'احذف العلامة المختارة أو التي تحت المؤشر'], ['Shift + Delete', 'امسح علامات الصفحة كلها، ويمكنك التراجع'], ['Enter', 'ابدأ العرض'], ['→ ←', 'التالي والسابق أثناء العرض. ويعمل مع جهاز التقديم'], ['K', 'شغّل أو أوقف الفيديو في الصفحة'], ['Esc', 'رجوع خطوة للخارج']],
    rec: ['سجّل مساحة الصفحة فقط. عدّاد الخطوات يظهر على أيقونة شرح، فلا يظهر في الفيديو.', 'إذا كانت لديك شاشة ثانية فاضغط N لتفتح الأدوات وملاحظاتك عليها. فعّل «أبعد شريط الأدوات عن الصفحة المسجَّلة» فلا يظهر في الصفحة إلا علاماتك. وأبقِ هذه النافذة خارج منطقة التسجيل.', 'في المشروع، زر → ينقلك من صفحة إلى التي بعدها تلقائيًا.', 'مع الحركة المباشرة هذا هو مؤشر الماوس الحقيقي، فاترك «التقاط المؤشر» مفعّلًا في برنامج التسجيل. ومع الحركة الناعمة يرسمه شرح، فأوقف هذا الخيار إذا ظهر لك مؤشران.'],
  },
};
const LINKS = [['YouTube', 'https://www.youtube.com/@ePreneurs'], ['LinkedIn', 'https://www.linkedin.com/in/hossamudin/'], ['Facebook', 'https://www.facebook.com/KhabeerOnline'], ['Instagram', 'https://www.instagram.com/epreneurshossam/'], ['TikTok', 'https://www.tiktok.com/@hossamudinepreneurs'], ['site', 'https://khabeer.online'], ['code', 'https://github.com/Hossamudin/sharh']];
const keycap = t => { const k = document.createElement('kbd'); k.textContent = t; k.dir = 'ltr'; return k; };
const rich = text => text.split(/<([^>]+)>/).map((p, i) => (i % 2 ? keycap(p) : p));
const row = (...cells) => { const tr = document.createElement('tr'); for (const c of cells) { const td = document.createElement('td'); td.append(...[].concat(c)); tr.append(td); } return tr; };
function render() {
  const w = TEXT[Sharh.lang];
  Sharh.apply(); for (const e of document.querySelectorAll('[data-w]')) e.textContent = w[e.dataset.w];
  $('looks').replaceChildren(...Sharh.LOOKS.map((k, i) => { const b = document.createElement('b'); b.textContent = T('k_' + k); return row(keycap(String(i + 1)), b, w.looks[i]); }));
  const go = document.createElement('button'); go.type = 'button'; go.textContent = T('shortcuts'); go.onclick = () => chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
  $('move').hidden = !stuck; $('move').replaceChildren(...rich(w.move.replaceAll('{0}', stuck)), ' ', go);
  $('keys').replaceChildren(row(w.icon, w.iconText), row(keycap(main), T('present') === 'Present' ? 'Open or close Sharh on a page' : 'افتح شرح أو أغلقه في الصفحة'), row(keycap(lib), T('openLib')), ...w.keys.map(([k, t]) => row(keycap(k), t)));
  $('rec').replaceChildren(...w.rec.map(t => { const li = document.createElement('li'); li.textContent = t; return li; }));
  $('fair').replaceChildren(...w.fair.map(t => { const li = document.createElement('li'); li.textContent = t; return li; }));
  $('links').replaceChildren(...LINKS.map(([k, href]) => { const a = document.createElement('a'); Object.assign(a, { href, target: '_blank', rel: 'noopener', textContent: w[k] || k }); return a; }));
  const doc = f => `https://github.com/Hossamudin/sharh/blob/main/docs/${f}${Sharh.lang === 'ar' ? '.ar' : ''}.md`;
  $('full').href = doc('guide'); $('versions').href = doc('versions'); $('versions').textContent = T('versions', chrome.runtime.getManifest().version);
  practised();
}
async function practised() {
  const w = TEXT[Sharh.lang], n = Object.keys(SharhPractice.clean((await chrome.storage.local.get('practice')).practice).done).length;
  $('how').textContent = n ? w.some.replace('{0}', n).replace('{1}', SharhPractice.ids.length) : w.how; $('practice').textContent = n ? w.more : w.go;
}
chrome.storage.local.onChanged.addListener(c => {
  if (c.practice) practised(); const s = c.settings?.newValue; if (!s) return;
  const was = Sharh.lang; if (s.lang) { Sharh.lang = s.lang; if (was !== s.lang || document.documentElement.lang !== s.lang) render(); }
});
chrome.runtime.onMessage.addListener(m => { if (m.to !== myTab) return; if (m.type === 'toggle') overlay.toggle(); else overlay.hear(m); });
$('lib').onclick = () => chrome.runtime.sendMessage({ type: 'library' });
$('lang').onclick = async () => { const s = await Sharh.settings(); s.lang = Sharh.lang === 'ar' ? 'en' : 'ar'; await chrome.storage.local.set({ settings: s }); };
async function readKeys() {
  const key = Object.fromEntries((await chrome.commands.getAll()).map(c => [c.name, c.shortcut]));
  main = key['open-sharh'] || key._execute_action || 'Alt+S'; lib = key['open-library'] || lib; stuck = !key['open-sharh'] && key._execute_action || '';
}
// Back from the shortcuts page: Chrome tells nobody that a key changed.
addEventListener('focus', async () => { const was = main + lib + stuck; await readKeys(); if (was !== main + lib + stuck) { render(); chrome.runtime.sendMessage({ type: 'icon-settle' }).catch(() => {}); } });
addEventListener('hashchange', () => { if (location.hash === '#move') readKeys().then(() => { render(); $('move').scrollIntoView({ block: 'center' }); }); });
(async () => {
  myTab = (await chrome.tabs.getCurrent()).id;
  Sharh.pickLang(await Sharh.settings());
  await readKeys(); overlay.setPage('demo:welcome'); render(); if (location.hash === '#move' && stuck) $('move').scrollIntoView({ block: 'center' });
})();
