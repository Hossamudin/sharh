# Publishing Sharh on the Chrome Web Store

## What only you can do
1. Go to https://chrome.google.com/webstore/devconsole, sign in, turn on 2-Step Verification, and pay the one-time registration fee. The developer email cannot be changed later, so choose it carefully. Egypt, the UAE and Saudi Arabia are supported.
2. The privacy policy is `docs/privacy.html`. Its address is https://hossamudin.github.io/sharh/privacy.html.
3. Click **New item** and upload `sharh-3.0.0.zip`, made by `node scripts/package.mjs`. Do not zip the `extension` folder yourself: the script also keeps Alt+S working for people who update.
4. Paste the texts below, upload the images from this folder, and submit. Google says review usually takes a few days and can take a few weeks.

Tip: choose **Unlisted** first. Only people with your link can install it, it goes through the same review, and you can switch to Public later.

There is already a small extension called "Sharh Notes" in the store. To use another name, change `name` and `short` in `extension/_locales/en/messages.json` and `ar/messages.json`.

## Store listing
**Category:** pick the closest productivity or tools category. **Language:** English, then add Arabic.
**Images:** `icon-128.png`, `screenshot-1` to `screenshot-5`, `promo-small-440x280.png`, `promo-marquee-1400x560.png`.

### Description (English)
Sharh helps you explain web pages on video. Mark up the real page first, then press one key for each step while your screen recorder is running.

ON ANY PAGE
• Focus: blur everything except the part you are talking about
• Highlight, box, arrow, freehand and labels, in English or Arabic
• Hide a number and reveal it when you are ready
• Zoom to a part of the page, or hold Ctrl and scroll to zoom freely
• Quick ink that fades by itself
• Freeze the page to mark a menu that keeps closing
• Move, resize, recolour or remove any mark, with undo and redo

HIDE PRIVATE DETAILS
Press X to cover emails, phone numbers, card numbers, passwords and API keys, plus names and addresses the page labels, and any words you choose. Pick sites where hiding is always on, or hide on every site, and check your open tabs before you record. An optional AI, downloaded once and run on your computer, finds names inside sentences in Arabic and English. Hiding keeps working while the page changes and while you type, so it helps with live videos too. It cannot read text inside pictures or videos and it can miss things, so always check your recording before you publish.

A CURSOR FOR EVERY MOMENT
Faded, big arrow, hand, halo, laser, spotlight or reading line. Change the size, opacity and colour, and switch with one key while recording.

A LIBRARY FOR YOUR VIDEOS
Keep pages, X posts, pictures and clips together in a project. Open them again with your marks in place, or present the whole project from the first page to the last.

GUIDES AND VIDEOS FROM YOUR STEPS
Turn your steps into an article, a PDF, a web page or an organised folder, or copy them for any AI. Or do a task once and let Sharh save each click with its picture. Send a guide to your own tool, such as n8n. Turn it into an MP4 with your voice and music, made on your computer.

A TOOLBAR WHERE YOU WANT IT
Drag it to any side, shrink it to a small button, or work from your second screen: all the tools, your steps, private notes and a timer, outside the recording.

PRIVATE
No account, no tracking. Everything stays on your computer, unless you press Send to pass a guide to a tool of yours.

FREE AND OPEN SOURCE
Made by Hossamudin Hassan. Code: https://github.com/Hossamudin/sharh

Sharh does not record your live screen. Use it with OBS, Loom or any screen recorder. It is an independent project and is not connected to X, Google or any site you mark up.

### Description (Arabic)
شرح يساعدك على شرح صفحات الويب في الفيديو. ضع علاماتك على الصفحة الحقيقية أولًا، ثم اضغط زرًا واحدًا لكل خطوة أثناء تسجيل الشاشة.

في أي صفحة
• تركيز: موّه كل شيء ما عدا الجزء الذي تتحدث عنه
• تظليل ومربع وسهم ورسم حر وملصقات بالعربية أو الإنجليزية
• أخفِ رقمًا واكشفه في الوقت المناسب
• كبّر أي جزء، أو اضغط Ctrl مع عجلة الفأرة للتكبير الحر
• حبر سريع يختفي وحده
• جمّد الصفحة لتضع علاماتك على قائمة تُغلق وحدها
• انقل أي علامة أو غيّر حجمها ولونها أو احذفها، مع تراجع وإعادة

إخفاء البيانات الخاصة
اضغط X لتغطية الإيميلات وأرقام الهاتف والبطاقات وكلمات السر ومفاتيح API، والأسماء والعناوين التي لها عنوان واضح في الصفحة، وأي كلمات تختارها. وحدد مواقع يعمل فيها الإخفاء دائمًا، أو أخفِ في كل المواقع، وافحص تبويباتك المفتوحة قبل التسجيل. وذكاء اصطناعي اختياري، يُحمّل مرة واحدة ويعمل على جهازك، يجد الأسماء داخل الجمل بالعربية والإنجليزية. ويستمر الإخفاء أثناء تغيّر الصفحة وأثناء الكتابة، فيفيدك في البث المباشر أيضًا. لا يقرأ النص داخل الصور أو الفيديو وقد يفوته شيء، فراجع التسجيل دائمًا قبل النشر.

مؤشر لكل لحظة
شفاف، سهم كبير، يد، هالة، ليزر، كشاف، أو سطر القراءة. غيّر الحجم ودرجة الظهور واللون، وبدّل بينها بزر واحد أثناء التسجيل.

مكتبة لفيديوهاتك
اجمع الصفحات ومنشورات X والصور والمقاطع في مشروع واحد. افتحها لاحقًا وعلاماتك في مكانها، أو اعرض المشروع كله من أول صفحة إلى آخرها.

أدلة وفيديوهات من خطواتك
حوّل خطواتك إلى مقال أو PDF أو صفحة ويب أو مجلد منظم، أو انسخها لأي أداة ذكاء اصطناعي. أو نفّذ المهمة مرة واحدة ويحفظ شرح كل ضغطة مع صورتها. أرسل الدليل إلى أداة تخصك مثل n8n، أو حوّله إلى فيديو MP4 بصوتك وموسيقى، يُصنع على جهازك.

شريط الأدوات في المكان الذي تريده
اسحبه إلى أي جهة، أو صغّره إلى زر صغير، أو اعمل من شاشتك الثانية: كل الأدوات وخطواتك وملاحظاتك الخاصة ومؤقت، خارج التسجيل.

خصوصية
بدون حساب وبدون تتبع. كل شيء يبقى على جهازك، إلا إذا ضغطت «أرسل» لتمرير دليل إلى أداة تخصك.

مجاني ومفتوح المصدر
من إعداد حسام الدين حسن. الكود: https://github.com/Hossamudin/sharh

شرح لا يسجّل شاشتك مباشرة. استخدمه مع OBS أو Loom أو أي برنامج تسجيل. وهو مشروع مستقل لا صلة له بموقع X أو Google أو أي موقع تشرحه.

## Privacy tab
**Single purpose:** Mark up web pages and present those marks step by step while recording or presenting a screen.

| Permission | Justification |
|---|---|
| activeTab | Shows the markup tools on the current page when the user presses the shortcut or chooses an action in the icon's menu, and takes the screenshots and guide pictures the user asks for. |
| scripting | Adds the markup toolbar and drawing layer to that page. All code is inside the package. |
| storage | Saves the user's marks, notes guides and settings on their computer. |
| unlimitedStorage | Projects and guides can hold the user's own images, video clips and voice recordings, which are larger than the default limit. |
| contextMenus | Adds "Open the Library", "How to use Sharh" and one setting (what a click on the icon does) to the extension icon's right-click menu. |
| system.display | Opens the window with the tools and private notes on the second monitor, so it stays out of the recording. |
| offscreen | Runs the optional on-device AI model in a hidden extension page, so it stays loaded while the user's page changes. Used only if the user downloads the model. |
| Host permission (optional) | Requested only when the user reopens pages saved in a project, so their marks can be shown again, or turns on "Always hide" for a site, so private details are covered as it opens. Only for those sites. All sites are requested only when the user turns on "Hide on every site", so new tabs and sign-in windows open covered, and that permission is removed when they turn it off. It is also requested when the user lets the step recording follow them to other sites, or asks Sharh to open their saved pages and take pictures for a guide. When the user presses Send to pass a guide to a webhook address they typed, only that address is requested, so its answer can be read. Not requested at install. |

**Remote code:** No. All JavaScript and WebAssembly is in the package (`ai/`). If the user presses "Download the AI", the extension downloads a model's weights and vocabulary from huggingface.co. These are data, at a fixed version, checked against a SHA-256 value in the package, and are not run as code. X posts are shown in an iframe from platform.twitter.com, which has no access to the extension.

**Data usage:** Nothing is collected or sent to the developer. A guide (its texts, page links and pictures) is sent only when the user presses Send, only to the web address the user typed, over https (http only for the user's own computer or network), after a window has shown everything in it. If the form counts data the user sends to their own server as handled, tick “Website content” and “Web history” and say this. When the user turns on hiding of private details, the page's text is checked on the device to decide what to cover, and nothing found is saved. Read each checkbox and answer for yourself. Page addresses and highlighted text are kept only on the user's device.

**Privacy policy link:** https://hossamudin.github.io/sharh/privacy.html

## Sharing it before the store approves it
Send people the zip. They unzip it, open `chrome://extensions`, turn on Developer mode, click **Load unpacked** and choose the folder. It does not update itself this way.
