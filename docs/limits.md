<!-- Made from extension/limits-text.js by scripts/limits.mjs. Change the words there. -->

# Limits and what to try

[بالعربية](#ar)

Some things Sharh cannot do, or not yet. Here is what happens, why, and what helps. Start with the first group: it is about what can show private details in your video.

- [Hiding private details](#hiding)
- [Menus and pages](#menus)
- [Marks](#marks)
- [Recording and cursor](#recording)
- [Drawing pens](#pens)
- [Guides and sharing](#guides)
- [Videos](#videos)
- [Shortcuts](#keys)

## <a id="hiding"></a>Hiding private details

### <a id="names"></a>Some names and addresses are not covered

**Why:** Sharh finds a name by the label beside it, such as “Name:”. The optional AI also finds names inside sentences. Neither finds every one.

**Try:**

- Select the word, or point at it, and press **Shift + X**. It is then hidden everywhere.
- Before you record, press the shield button and write the names you always want hidden.
- Look over the page before you go live, and watch the recording before you publish.

### <a id="new-text"></a>New text can show for a moment before it is covered

**Why:** The AI needs a moment to read a new line. And an email you type looks like any other word until you reach the @.

**Try:**

- If you use the AI, press the shield button and turn on “Cover new text until it is checked”.
- Paste an email in one go instead of typing it.

### <a id="closing"></a>Closing Sharh shows the private details again

**Why:** Hiding that you switch on from the toolbar works only while the toolbar is open.

**Try:**

- Press **M** to put the toolbar out of sight instead of closing it.
- Or click the Sharh icon and turn on “Hide private details on this page”. That one stays on after you close Sharh.

### <a id="other-site"></a>Hiding stops when you go to another site or open a new tab

**Why:** Chrome lets Sharh work only where you opened it. If you switched hiding on from the icon’s menu, a “!” on the icon tells you that this site is not covered.

**Try:**

- Click the Sharh icon and turn on “Hide on every site”.
- Before you start, open “Check before recording” from the same menu. It lists every tab that is not covered.

### <a id="reload"></a>Details can flash when a page reloads

**Why:** The page can be drawn before Sharh gets its turn.

**Try:**

- Turn on “Hide on every site”, or “Always hide on …” for that site in the shield panel. Sharh is then there before the page is drawn.

### <a id="embedded"></a>A part from another site inside the page can stay uncovered

**Why:** A chat box, a form or a payment box is often a small page of its own. Chrome gives Sharh only the page around it.

**Try:**

- Turn on “Hide on every site”. It covers those parts too.

### <a id="pictures"></a>Text inside pictures and videos is not covered

**Why:** Sharh reads text, and a picture has none, only colours. Some online editors, such as Google Docs, draw their text as a picture too. Pictures, clips and X posts that you show from the Library are not covered either.

**Try:**

- Press **B** and drag over the place. It becomes a step that shows it again, so move it to the end of your steps if it must stay hidden.

### <a id="address-bar"></a>The address bar, saved logins and Chrome’s own menus can show your email

**Why:** They are outside the page, and Sharh can draw only on the page.

**Try:**

- Record only the page area, not the whole window.
- Make a separate Chrome profile for recording, without your accounts, and add Sharh to it.

### <a id="other-apps"></a>Notifications and other apps are not covered

**Why:** Sharh works only inside Chrome.

**Try:**

- Turn on “Do not disturb” on your computer, and record one area instead of the whole screen.

### <a id="chrome-pages"></a>Chrome’s own pages, the Web Store and PDF files cannot be covered

**Why:** Chrome keeps every extension out of its own pages and its store. A PDF opens in Chrome’s own viewer, and Sharh cannot read inside it.

**Try:**

- Close these tabs before you record. “Check before recording” lists them.
- To explain such a page, click the Sharh icon and choose “Mark a picture of this page”. In the picture, cover what is private with **B**.

### <a id="incognito"></a>Sharh does nothing in an Incognito window

**Why:** Chrome keeps extensions out of Incognito until you allow each one.

**Try:**

- Record in a normal window. Or open chrome://extensions, press Details on the Sharh card, and turn on “Allow in Incognito”.

### <a id="find"></a>Searching with Ctrl + F may show a covered word

**Why:** Chrome paints the word it finds by itself, on top of the page.

**Try:**

- Do not search the page while you record. Use Highlight **H** to point at a word.

### <a id="tab-name"></a>A few pages keep putting a private detail back in the tab’s name

**Why:** Sharh covers the name of the tab, but the page writes it again and again. In the end Sharh lets it be, so the page does not hang.

**Try:**

- Record only the page area, so the tabs are not in the video. “Check before recording” shows you which tab does this.

### <a id="many-covers"></a>A page with thousands of covered details becomes slow

**Why:** Chrome draws all the covers again each time the page changes. In our test 1,000 were fine, and 5,000 were clearly slower.

**Try:**

- Show fewer rows: use the page’s own filter, or open one part of the list at a time.

## <a id="menus"></a>Menus and pages

### <a id="hover-menus"></a>A menu that opens on hover closes when you go to the toolbar

**Why:** The page closes it when the mouse leaves it.

**Try:**

- Leave the mouse on the menu and choose the tool with its key, such as **A** for the arrow. If the cursor is in a text box, press **Alt + A**.
- If it still closes, press **J** first. It freezes the page as a still picture, and you mark that.

### <a id="window-menus"></a>Some menus close when you go to the second screen

**Why:** A press in the second window takes the focus from the page. Sharh keeps most menus from noticing, but some pages watch the browser window itself. Menus made only with styles, and Chrome’s own lists, close too.

**Try:**

- Open the menu and press **Alt + J** on the page. That freezes it. Then go to the second screen and choose a tool.
- Or leave the mouse where it is and choose the tool with its key.

### <a id="one-screen"></a>With one screen, the page does not come forward after you choose a tool in the second window

**Why:** It would cover the window you are working in.

**Try:**

- Click or draw on the page, and it comes forward. The tool keys also work while the window is in front. If the two windows sit side by side, it works as with two screens.

### <a id="early-menus"></a>On some sites a menu closes when you start to draw

**Why:** Sharh keeps your presses to itself, but these sites notice the press before Sharh does.

**Try:**

- Open the menu, press **J** to freeze the page, then draw. Press **J** again to go back.

### <a id="select-lists"></a>The browser’s own drop-down lists cannot be marked

**Why:** Chrome shows them in a small window of its own, above the page and above Sharh. Freeze does not see them either.

**Try:**

- Draw a box around the closed field, and open the list without marks.
- Or take a screenshot with your computer’s own tool, open the Library, paste it with **Ctrl + V**, and mark it there.

### <a id="closed-menus"></a>Marks on a menu disappear when the menu closes

**Why:** A mark belongs to the thing under it. When that is gone, the mark waits.

**Try:**

- Open the menu again and the marks come back.
- To show them without the menu, freeze with **J**, or save a picture of that moment in the Library.

### <a id="freeze-size"></a>Freeze ends when the window changes size

**Why:** The still picture has one size, and it no longer fits the page.

**Try:**

- Set the size of the window first, then freeze.

### <a id="bar-rows"></a>In a small window the toolbar covers part of the page

**Why:** It wraps into two or three rows, so that every tool stays in reach.

**Try:**

- Press **O** to shrink it to a small round button. The keys for the tools still work.
- Or drag it by its dots to a side where it covers less.

### <a id="bar-edges"></a>The toolbar does not stay in the middle of the page

**Why:** It always goes to the nearest side, so that it does not cover what you explain and the panels have room to open.

**Try:**

- Drag it along a side to any point, or press **M** to put it out of sight.

### <a id="fullscreen"></a>You cannot draw on a plain video in full screen

**Why:** In full screen Chrome passes every click to the video. The tools are there to see, but they do not react.

**Try:**

- Leave full screen and use Focus **F** or Zoom **Z** on the video.

## <a id="marks"></a>Marks

### <a id="highlight-move"></a>A text highlight cannot be moved

**Why:** It is tied to its words, so it stays on them when the page changes shape.

**Try:**

- Press **E**, click the highlight, press **Delete**, then highlight the right words. For a free area, use a box **R**.

### <a id="moved-marks"></a>After you move or resize a mark, it stops following its thing

**Why:** A box, focus, zoom or hide that you click fits itself to the thing. Once you move it, the size and place are yours. It still scrolls with the page.

**Try:**

- To make it follow again, delete it and click the thing with the same tool.

### <a id="embedded-marks"></a>A part from another site is one block: you cannot pick a word or button inside it

**Why:** It is a separate page inside this one, such as a map, a form or a player. Sharh sees only its frame.

**Try:**

- Drag a box, an arrow or a highlight over it by hand.
- Or open that part in its own tab and mark it there.

### <a id="changed-page"></a>Some steps are pale in the list, and are skipped while presenting

**Why:** The page changed after you marked it. Sharh would rather skip a step than point at the wrong thing.

**Try:**

- If the thing is inside a menu or a tab of the page, open that first.
- Otherwise press **S**, delete the pale steps and mark the page again.
- For a page that changes often, add a picture of it to the Library and mark the picture.

## <a id="recording"></a>Recording and cursor

### <a id="no-cursor"></a>The cursor is missing in the video

**Why:** With “Live” movement it is your real mouse cursor, and the recorder decides whether to show it.

**Try:**

- Turn on “capture cursor” in your recorder.
- Or press **C** and choose “Smooth”. Sharh then draws the cursor on the page.

### <a id="tab-recording"></a>The cursor disappears when the mouse rests, if you record only a Chrome tab

**Why:** When Chrome records a tab, it leaves out a mouse that has been still for about two seconds.

**Try:**

- Press **C** and choose “Smooth”, or record the window or the screen instead of the tab.

### <a id="two-cursors"></a>The video shows two cursors

**Why:** Sharh draws one, and the recorder adds another. Some recorders, such as Screen Studio, always draw their own.

**Try:**

- To keep Sharh’s cursor, turn the cursor off in the recorder and choose “Smooth” in Sharh.
- To keep the recorder’s cursor, press **C** and choose “Normal”.

Not tried with every recorder. Make a short test first.

### <a id="player-cursor"></a>Over an embedded video, your special cursor turns into the normal arrow

**Why:** The player is a page of its own and brings its own cursor.

**Try:**

- Click play, then move the mouse off the player. If the first click does nothing, click once more: the first one only reached the player.

## <a id="pens"></a>Drawing pens

So far we have tested pens with simulated pen input only, not with a real tablet. If yours behaves differently, please tell us.

### <a id="pen-pressure"></a>Every line has the same thickness

**Why:** The tablet’s driver is probably sending your pen to Chrome as a mouse, and a mouse has no pressure.

**Try:**

- On Windows, turn on “Windows Ink” in the tablet’s own app. Then close Chrome completely and open it again.
- In Sharh’s Settings look for “Pen pressure: press harder for a thicker line”. It appears after Sharh has seen a real pen. If it is there, make sure it is on. If it is not, the pen still arrives as a mouse.

### <a id="pen-hand"></a>My finger does not draw right after the pen

**Why:** For three seconds after the pen, Sharh takes a touch for your hand resting on the screen.

**Try:**

- Wait three seconds, then use your finger. Two fingers scroll the page sooner.

## <a id="guides"></a>Guides and sharing

### <a id="guide-boxes"></a>What is written in ordinary boxes shows in the pictures

**Why:** A picture shows your screen as it is. Only password boxes are always covered.

**Try:**

- Turn on hiding before you record the steps, and type made-up details.
- Look at every picture before you share. For a bad one, press “Leave this step out”.

### <a id="guide-new-site"></a>Recording steps pauses on a new site

**Why:** Chrome lets Sharh in only after you press its key there.

**Try:**

- Press **Alt + S** on the new site to go on. Then check that no step is missing.
- Or, before you start, tick “Follow me to other sites too. Chrome will ask you once.”

### <a id="guide-embedded"></a>Several clicks inside an embedded part become one step

**Why:** The part is a page of its own, so Sharh does not see each click in it. It sees only the first one, and the step points at the whole part.

**Try:**

- Mark the page yourself, with one mark for each click, then press “Make a guide”.
- Or open that part in its own tab and record there.

### <a id="guide-pdf"></a>Saving a PDF takes one more click

**Why:** Chrome makes the PDF in its own print window. That is also what keeps Arabic text correct.

**Try:**

- Choose “Save as PDF” as the printer, then press Save.

### <a id="guide-paste"></a>The pictures are gone after pasting the article

**Why:** Some editors accept pasted text but drop the pictures.

**Try:**

- Use “Save to a folder”, and add the pictures from its “pictures” folder.

### <a id="webhook-wait"></a>Sending to a webhook ends with “no answer after 120 seconds”

**Why:** Sharh waits two minutes. A long job in your tool can take more, and the guide may have arrived anyway.

**Try:**

- Look in your tool before you send again.
- In n8n, open the Webhook node and set “Respond” to “Immediately”.

### <a id="webhook-size"></a>A large guide is refused by the webhook

**Why:** Many tools take messages up to about 16 MB, and pictures are heavy.

**Try:**

- Turn on “Smaller pictures (JPEG)”, untick “The same pictures without marks”, or choose “Text only (JSON)”.

### <a id="webhook-http"></a>An address that starts with http:// is refused

**Why:** On the internet, anyone on the way could read your guide and your secret.

**Try:**

- Use the https:// address. http:// works for this computer (localhost) and your own network.

## <a id="videos"></a>Videos

### <a id="video-private"></a>A video shows whatever was on screen when the pictures were taken

**Why:** It is made from the pictures in your guide. Hiding that you turn on later does not change a picture you already have.

**Try:**

- Turn on hiding before you record the steps.
- Watch the whole video before you share it. If something shows, leave that step out or make the guide again.

### <a id="video-open"></a>Closing the video page stops the work

**Why:** The video is made on your computer, by that page.

**Try:**

- Keep the page open until it says the file is saved. You can use other tabs meanwhile.

### <a id="video-gif"></a>A GIF stops after 15 seconds and has no sound

**Why:** GIF files cannot hold sound, and longer ones become very large.

**Try:**

- Choose MP4 for a longer video, or one with your voice. For a GIF, first choose the step it should start from.

### <a id="video-webm"></a>A phone or editing program does not open the WebM file

**Why:** WebM is made for websites, and not every program reads it.

**Try:**

- Choose MP4 and make the video again.

### <a id="video-undo"></a>A voice or music you removed cannot be brought back later

**Why:** Undo works until you leave the video page. After that the sound is deleted, to save space.

**Try:**

- Press “Undo” before you leave the page. Afterwards, record it again or add the file again.

### <a id="video-logo"></a>Your logo is missing on another computer

**Why:** A backup file holds your projects, marks and guides. It does not hold your logo, your settings or your list of words to hide.

**Try:**

- Add the logo again on the video page, and write your words to hide again before you record.

### <a id="video-pale"></a>Colours look slightly pale in the old Windows Media Player

**Why:** It is the player. A file from a standard video tool looks the same there, and Chrome shows the right colours.

**Try:**

- Check the colours in Chrome: drag the file into a new tab.

## <a id="keys"></a>Shortcuts

### <a id="alt-s-update"></a>After updating from 2.2, Alt + S or a click on the icon does something else

**Why:** The icon now has a menu, and Alt + S has its own place. Chrome sometimes keeps the key on the icon, or takes it away.

**Try:**

- Open the shortcuts page (chrome://extensions/shortcuts). Find “Open or close Sharh on a page”, press the pencil, then press **Alt + S**.
- If a click still opens Sharh and you want the menu, right-click the icon and untick “Clicking the icon opens Sharh straight away”.

### <a id="key-taken"></a>The shortcut does nothing, or opens another extension

**Why:** Two extensions cannot share a key, and the one that had it first keeps it.

**Try:**

- Open the shortcuts page (chrome://extensions/shortcuts) and choose another key for Sharh, or remove it from the other extension.
- Meanwhile, click the Sharh icon and choose “Open Sharh on this page”.

---

<a id="ar"></a>

<div dir="rtl">

## حدود شرح وما يمكنك تجربته

هناك أشياء لا يستطيع شرح فعلها، أو لا يستطيعها بعد. هنا ما يحدث، ولماذا، وما الذي يساعدك. ابدأ بالمجموعة الأولى، فهي عن كل ما قد يُظهر بيانات خاصة في الفيديو.

- [إخفاء البيانات الخاصة](#ar-hiding)
- [القوائم والصفحات](#ar-menus)
- [العلامات](#ar-marks)
- [التسجيل والمؤشر](#ar-recording)
- [أقلام الرسم](#ar-pens)
- [الأدلة والمشاركة](#ar-guides)
- [الفيديو](#ar-videos)
- [الاختصارات](#ar-keys)

### <a id="ar-hiding"></a>إخفاء البيانات الخاصة

#### <a id="ar-names"></a>بعض الأسماء والعناوين لا تُغطى

**لماذا:** يعرف شرح الاسم من العنوان الذي بجانبه، مثل «الاسم:». والذكاء الاصطناعي الاختياري يجد الأسماء داخل الجمل أيضًا. لكن لا شيء منهما يجد كل الأسماء.

**جرّب:**

- حدد الكلمة أو أشر إليها واضغط **Shift + X**، فتختفي في كل مكان.
- قبل التسجيل اضغط زر الدرع واكتب الأسماء التي تريد إخفاءها دائمًا.
- انظر إلى الصفحة كلها قبل البث، وشاهد التسجيل قبل النشر.

#### <a id="ar-new-text"></a>قد يظهر النص الجديد لحظة قبل أن يُغطى

**لماذا:** يحتاج الذكاء الاصطناعي إلى لحظة ليقرأ السطر الجديد. والإيميل الذي تكتبه يبدو كلمة عادية حتى تصل إلى علامة @.

**جرّب:**

- إذا كنت تستخدم الذكاء الاصطناعي فاضغط زر الدرع وفعّل «غطِّ النص الجديد حتى يتم فحصه».
- الصق الإيميل مرة واحدة بدل كتابته.

#### <a id="ar-closing"></a>إغلاق شرح يُظهر البيانات الخاصة من جديد

**لماذا:** الإخفاء الذي تفعّله من شريط الأدوات يعمل فقط ما دام الشريط مفتوحًا.

**جرّب:**

- اضغط **M** لإخفاء الشريط بدل إغلاقه.
- أو اضغط على أيقونة شرح وفعّل «أخفِ البيانات الخاصة في هذه الصفحة». هذا الخيار يبقى يعمل بعد إغلاق شرح.

#### <a id="ar-other-site"></a>يتوقف الإخفاء عندما تنتقل إلى موقع آخر أو تفتح تبويبًا جديدًا

**لماذا:** يسمح Chrome لشرح بالعمل فقط في المكان الذي فتحته فيه. إذا فعّلت الإخفاء من قائمة الأيقونة، تظهر علامة «!» على الأيقونة عندما يكون الموقع غير مغطى.

**جرّب:**

- اضغط على أيقونة شرح وفعّل «أخفِ في كل المواقع».
- قبل أن تبدأ افتح «افحص قبل التسجيل» من نفس القائمة. ستجد فيه كل تبويب غير مغطى.

#### <a id="ar-reload"></a>قد تظهر البيانات للحظة عند إعادة تحميل الصفحة

**لماذا:** قد تُرسم الصفحة قبل أن يأتي دور شرح.

**جرّب:**

- فعّل «أخفِ في كل المواقع»، أو «أخفِ دائمًا في …» لهذا الموقع من لوحة الدرع. عندها يعمل شرح قبل رسم الصفحة.

#### <a id="ar-embedded"></a>قد يبقى جزء من موقع آخر داخل الصفحة بدون تغطية

**لماذا:** صندوق المحادثة أو النموذج أو الدفع يكون غالبًا صفحة صغيرة مستقلة. ويعطي Chrome لشرح الصفحة التي حوله فقط.

**جرّب:**

- فعّل «أخفِ في كل المواقع»، فهو يغطي هذه الأجزاء أيضًا.

#### <a id="ar-pictures"></a>النص داخل الصور والفيديو لا يُغطى

**لماذا:** شرح يقرأ النص، والصورة ليس فيها نص بل ألوان فقط. وبعض المحررات على الإنترنت، مثل Google Docs، ترسم نصها كصورة أيضًا. ولا تُغطى الصور والمقاطع ومنشورات X التي تعرضها من المكتبة.

**جرّب:**

- اضغط **B** واسحب فوق المكان. سيصبح خطوة تكشفه من جديد، فانقلها إلى آخر الخطوات إذا كان يجب أن يبقى مخفيًا.

#### <a id="ar-address-bar"></a>قد يظهر إيميلك في شريط العنوان والحسابات المحفوظة وقوائم Chrome

**لماذا:** هذه الأشياء خارج الصفحة، وشرح يرسم داخل الصفحة فقط.

**جرّب:**

- سجّل مساحة الصفحة فقط، وليس النافذة كلها.
- أنشئ ملفًا شخصيًا منفصلًا في Chrome للتسجيل بدون حساباتك، وأضف شرح إليه.

#### <a id="ar-other-apps"></a>الإشعارات والبرامج الأخرى لا تُغطى

**لماذا:** شرح يعمل داخل Chrome فقط.

**جرّب:**

- فعّل «عدم الإزعاج» على جهازك، وسجّل مساحة واحدة بدل الشاشة كلها.

#### <a id="ar-chrome-pages"></a>لا يمكن تغطية صفحات Chrome نفسه ومتجر Chrome وملفات PDF

**لماذا:** يمنع Chrome كل الإضافات في صفحاته وفي متجره. وملف PDF يفتح في عارض Chrome نفسه، ولا يستطيع شرح القراءة بداخله.

**جرّب:**

- أغلق هذه التبويبات قبل التسجيل. ستجدها في «افحص قبل التسجيل».
- لشرح صفحة منها اضغط على أيقونة شرح واختر «ضع علاماتك على صورة للصفحة». ثم غطِّ ما هو خاص في الصورة بـ **B**.

#### <a id="ar-incognito"></a>لا يعمل شرح في نافذة التصفح المتخفي

**لماذا:** لا يُدخل Chrome الإضافات إلى التصفح المتخفي حتى تسمح لكل واحدة.

**جرّب:**

- سجّل في نافذة عادية. أو افتح <span dir="ltr">chrome://extensions</span> واضغط «التفاصيل» في بطاقة شرح وفعّل السماح في وضع التصفح المتخفي.

#### <a id="ar-find"></a>البحث بـ Ctrl + F قد يُظهر كلمة مغطاة

**لماذا:** يلوّن Chrome الكلمة التي يجدها بنفسه فوق الصفحة.

**جرّب:**

- لا تبحث في الصفحة أثناء التسجيل. استخدم التظليل **H** للإشارة إلى كلمة.

#### <a id="ar-tab-name"></a>بعض الصفحات تعيد وضع بيانات خاصة في اسم التبويب

**لماذا:** يغطي شرح اسم التبويب، لكن الصفحة تكتبه مرة بعد مرة. وفي النهاية يتركه شرح حتى لا تتوقف الصفحة.

**جرّب:**

- سجّل مساحة الصفحة فقط حتى لا تظهر التبويبات في الفيديو. ويخبرك «افحص قبل التسجيل» أي تبويب يفعل ذلك.

#### <a id="ar-many-covers"></a>الصفحة التي فيها آلاف البيانات المغطاة تصبح بطيئة

**لماذا:** يعيد Chrome رسم كل الأغطية كلما تغيّرت الصفحة. في تجربتنا لم تسبب 1000 مشكلة، ومع 5000 كان البطء واضحًا.

**جرّب:**

- اعرض صفوفًا أقل: استخدم الفلتر الموجود في الصفحة، أو افتح جزءًا من القائمة كل مرة.

### <a id="ar-menus"></a>القوائم والصفحات

#### <a id="ar-hover-menus"></a>القائمة التي تفتح عند مرور الماوس تختفي عندما تتجه إلى الشريط

**لماذا:** تغلقها الصفحة عندما يبتعد الماوس عنها.

**جرّب:**

- اترك الماوس على القائمة واختر الأداة بمفتاحها، مثل **A** للسهم. وإذا كنت تكتب داخل خانة فاضغط **Alt + A**.
- إذا اختفت رغم ذلك فاضغط **J** أولًا. تتجمد الصفحة كصورة ثابتة وتضع علاماتك عليها.

#### <a id="ar-window-menus"></a>بعض القوائم تُغلق عندما تنتقل إلى الشاشة الثانية

**لماذا:** الضغط في النافذة الثانية يأخذ التركيز من الصفحة. يمنع شرح معظم القوائم من ملاحظة ذلك، لكن بعض الصفحات تراقب نافذة المتصفح نفسها. والقوائم المصنوعة بالتنسيق فقط، وقوائم Chrome نفسه، تُغلق أيضًا.

**جرّب:**

- افتح القائمة واضغط **Alt + J** في الصفحة لتجميدها. ثم انتقل إلى الشاشة الثانية واختر الأداة.
- أو اترك الماوس مكانه واختر الأداة بمفتاحها.

#### <a id="ar-one-screen"></a>على شاشة واحدة لا تأتي الصفحة إلى الأمام بعد اختيار أداة من النافذة الثانية

**لماذا:** لأنها ستغطي النافذة التي تعمل فيها.

**جرّب:**

- اضغط أو ارسم على الصفحة فتأتي إلى الأمام. ومفاتيح الأدوات تعمل أيضًا والنافذة في الأمام. وإذا كانت النافذتان جنبًا إلى جنب فستعمل كأن لديك شاشتين.

#### <a id="ar-early-menus"></a>في بعض المواقع تُغلق القائمة عندما تبدأ الرسم

**لماذا:** لا يخبر شرح الصفحة بضغطاتك، لكن هذه المواقع تلاحظ الضغطة قبل شرح.

**جرّب:**

- افتح القائمة واضغط **J** لتجميد الصفحة ثم ارسم. واضغط **J** مرة أخرى للرجوع.

#### <a id="ar-select-lists"></a>لا يمكن وضع علامات على القوائم المنسدلة الخاصة بالمتصفح

**لماذا:** يعرضها Chrome في نافذة صغيرة خاصة به فوق الصفحة وفوق شرح. ولا يراها التجميد أيضًا.

**جرّب:**

- ارسم مربعًا حول الخانة وهي مغلقة، وافتح القائمة بدون علامات.
- أو التقط صورة للشاشة بأداة جهازك، وافتح المكتبة والصقها بـ **Ctrl + V**، وضع علاماتك عليها هناك.

#### <a id="ar-closed-menus"></a>تختفي العلامات التي على القائمة عندما تُغلق

**لماذا:** العلامة مرتبطة بالشيء الذي تحتها. فإذا اختفى انتظرت العلامة.

**جرّب:**

- افتح القائمة من جديد وستعود العلامات.
- لعرضها بدون القائمة جمّد الصفحة بـ **J**، أو احفظ صورة لهذه اللحظة في المكتبة.

#### <a id="ar-freeze-size"></a>ينتهي التجميد عندما يتغير حجم النافذة

**لماذا:** الصورة الثابتة لها حجم واحد، ولم تعد تناسب الصفحة.

**جرّب:**

- اضبط حجم النافذة أولًا ثم جمّد الصفحة.

#### <a id="ar-bar-rows"></a>في النافذة الصغيرة يغطي شريط الأدوات جزءًا من الصفحة

**لماذا:** ينقسم إلى صفين أو ثلاثة حتى تبقى كل الأدوات أمامك.

**جرّب:**

- اضغط **O** لتصغيره إلى زر دائري صغير. تبقى مفاتيح الأدوات تعمل.
- أو اسحبه من النقاط إلى جهة يغطي فيها أقل.

#### <a id="ar-bar-edges"></a>لا يبقى شريط الأدوات في وسط الصفحة

**لماذا:** يذهب دائمًا إلى أقرب جهة حتى لا يغطي ما تشرحه ويبقى مكان لفتح اللوحات.

**جرّب:**

- اسحبه على طول أي جهة إلى المكان الذي تريده، أو اضغط **M** لإخفائه.

#### <a id="ar-fullscreen"></a>لا يمكن الرسم على فيديو عادي في وضع ملء الشاشة

**لماذا:** في وضع ملء الشاشة يرسل Chrome كل ضغطة إلى الفيديو. فتظهر الأدوات لكنها لا تستجيب.

**جرّب:**

- اخرج من ملء الشاشة واستخدم التركيز **F** أو التكبير **Z** على الفيديو.

### <a id="ar-marks"></a>العلامات

#### <a id="ar-highlight-move"></a>لا يمكن نقل تظليل النص

**لماذا:** هو مرتبط بكلماته، فيبقى عليها عندما يتغير شكل الصفحة.

**جرّب:**

- اضغط **E** ثم اضغط على التظليل ثم **Delete**، وظلل الكلمات الصحيحة. ولمساحة حرة استخدم المربع **R**.

#### <a id="ar-moved-marks"></a>بعد نقل العلامة أو تغيير حجمها لا تتبع الشيء الذي كانت عليه

**لماذا:** المربع والتركيز والتكبير والإخفاء تأخذ مقاس الشيء الذي تضغط عليه. وبعد أن تنقلها يصبح المكان والمقاس من اختيارك. لكنها تتحرك مع الصفحة عند التمرير.

**جرّب:**

- لتتبعه من جديد احذفها واضغط على الشيء بنفس الأداة.

#### <a id="ar-embedded-marks"></a>الجزء القادم من موقع آخر كتلة واحدة: لا يمكنك اختيار كلمة أو زر بداخله

**لماذا:** هو صفحة منفصلة داخل هذه الصفحة، مثل خريطة أو نموذج أو مشغل فيديو. ويرى شرح إطارها فقط.

**جرّب:**

- اسحب مربعًا أو سهمًا أو تظليلًا فوقه بيدك.
- أو افتح هذا الجزء في تبويب مستقل وضع علاماتك هناك.

#### <a id="ar-changed-page"></a>بعض الخطوات باهتة في القائمة ويتم تخطيها أثناء العرض

**لماذا:** تغيّرت الصفحة بعد أن وضعت علاماتك. ويفضّل شرح أن يتخطى الخطوة على أن يشير إلى شيء خطأ.

**جرّب:**

- إذا كان الشيء داخل قائمة أو قسم مغلق في الصفحة فافتحه أولًا.
- وإلا فاضغط **S** واحذف الخطوات الباهتة وضع العلامات من جديد.
- إذا كانت الصفحة تتغير كثيرًا فأضف صورة لها إلى المكتبة وضع علاماتك على الصورة.

### <a id="ar-recording"></a>التسجيل والمؤشر

#### <a id="ar-no-cursor"></a>المؤشر لا يظهر في الفيديو

**لماذا:** مع الحركة «مباشرة» هذا هو مؤشر الماوس الحقيقي، وبرنامج التسجيل هو من يقرر ظهوره.

**جرّب:**

- فعّل «التقاط المؤشر» في برنامج التسجيل.
- أو اضغط **C** واختر «ناعمة». عندها يرسم شرح المؤشر داخل الصفحة.

#### <a id="ar-tab-recording"></a>يختفي المؤشر عندما يتوقف الماوس إذا كنت تسجّل تبويب Chrome فقط

**لماذا:** عندما يسجّل Chrome تبويبًا لا يُظهر الماوس إذا توقف نحو ثانيتين.

**جرّب:**

- اضغط **C** واختر «ناعمة»، أو سجّل النافذة أو الشاشة بدل التبويب.

#### <a id="ar-two-cursors"></a>يظهر مؤشران في الفيديو

**لماذا:** يرسم شرح مؤشرًا ويضيف برنامج التسجيل مؤشرًا آخر. وبعض البرامج، مثل Screen Studio، ترسم مؤشرها الخاص.

**جرّب:**

- للاحتفاظ بمؤشر شرح أوقف المؤشر في برنامج التسجيل واختر «ناعمة» في شرح.
- للاحتفاظ بمؤشر البرنامج اضغط **C** واختر «عادي».

لم نجرّب كل برامج التسجيل. سجّل مقطعًا قصيرًا للتجربة أولًا.

#### <a id="ar-player-cursor"></a>فوق الفيديو المضمّن يتحول مؤشرك الخاص إلى السهم العادي

**لماذا:** مشغل الفيديو صفحة مستقلة ولها مؤشرها الخاص.

**جرّب:**

- اضغط تشغيل ثم أبعد الماوس عن المشغل. إذا لم تفعل الضغطة الأولى شيئًا فاضغط مرة أخرى، فالأولى أوصلتك إلى المشغل فقط.

### <a id="ar-pens"></a>أقلام الرسم

جرّبنا الأقلام حتى الآن بمحاكاة القلم فقط، وليس على تابلت حقيقي. إذا وجدت شيئًا مختلفًا فأخبرنا.

#### <a id="ar-pen-pressure"></a>كل الخطوط بنفس السُمك

**لماذا:** غالبًا يرسل برنامج تعريف التابلت القلم إلى Chrome على أنه ماوس، والماوس ليس له ضغط.

**جرّب:**

- على ويندوز فعّل «Windows Ink» في برنامج التابلت نفسه. ثم أغلق Chrome تمامًا وافتحه من جديد.
- في إعدادات شرح ابحث عن «ضغط القلم: كلما ضغطت أكثر زاد سُمك الخط». يظهر هذا الخيار بعد أن يرى شرح قلمًا حقيقيًا. إن وجدته فتأكد أنه مفعّل. وإن لم تجده فالقلم ما زال يصل كماوس.

#### <a id="ar-pen-hand"></a>إصبعي لا يرسم بعد القلم مباشرة

**لماذا:** لمدة ثلاث ثوانٍ بعد القلم يعتبر شرح أي لمسة يدًا مستندة إلى الشاشة.

**جرّب:**

- انتظر ثلاث ثوانٍ ثم استخدم إصبعك. أما تحريك الصفحة بإصبعين فيعمل قبل ذلك.

### <a id="ar-guides"></a>الأدلة والمشاركة

#### <a id="ar-guide-boxes"></a>ما هو مكتوب في الخانات العادية يظهر في الصور

**لماذا:** الصورة تُظهر شاشتك كما هي. وخانات كلمة السر فقط مغطاة دائمًا.

**جرّب:**

- فعّل الإخفاء قبل تسجيل الخطوات، واكتب بيانات غير حقيقية.
- راجع كل صورة قبل المشاركة. وإذا لم تناسبك واحدة فاضغط «استبعد هذه الخطوة».

#### <a id="ar-guide-new-site"></a>يتوقف تسجيل الخطوات في موقع جديد

**لماذا:** لا يسمح Chrome لشرح بالدخول إلى الموقع إلا بعد أن تضغط اختصاره هناك.

**جرّب:**

- اضغط **Alt + S** في الموقع الجديد ليكمل. ثم تأكد أنه لا توجد خطوة ناقصة.
- أو فعّل قبل أن تبدأ «تابعني في المواقع الأخرى أيضًا. سيسألك Chrome مرة واحدة.»

#### <a id="ar-guide-embedded"></a>عدة ضغطات داخل جزء مضمّن تصبح خطوة واحدة

**لماذا:** هذا الجزء صفحة مستقلة، فلا يرى شرح كل ضغطة بداخله. يرى الأولى فقط، وتشير الخطوة إلى الجزء كله.

**جرّب:**

- ضع العلامات بنفسك، علامة لكل ضغطة، ثم اضغط «اصنع دليلًا».
- أو افتح هذا الجزء في تبويب مستقل وسجّل هناك.

#### <a id="ar-guide-pdf"></a>حفظ PDF يحتاج إلى ضغطة إضافية

**لماذا:** يصنع Chrome ملف PDF من نافذة الطباعة. وهذا أيضًا ما يحافظ على النص العربي سليمًا.

**جرّب:**

- اختر «حفظ بتنسيق PDF» كطابعة ثم اضغط حفظ.

#### <a id="ar-guide-paste"></a>تختفي الصور بعد لصق المقال

**لماذا:** بعض المحررات تقبل النص الملصق وتحذف الصور.

**جرّب:**

- استخدم «احفظ في مجلد» وأضف الصور من مجلد «pictures» الموجود بداخله.

#### <a id="ar-webhook-wait"></a>ينتهي الإرسال إلى Webhook بدون رد بعد 120 ثانية

**لماذا:** ينتظر شرح دقيقتين. وقد تستغرق أداتك وقتًا أطول، وربما وصل الدليل رغم ذلك.

**جرّب:**

- راجع أداتك قبل أن ترسل مرة أخرى.
- في n8n افتح عقدة Webhook واجعل «Respond» على «Immediately».

#### <a id="ar-webhook-size"></a>يرفض الـ Webhook الدليل الكبير

**لماذا:** أدوات كثيرة تقبل رسائل حتى نحو 16 ميجابايت، والصور كبيرة الحجم.

**جرّب:**

- فعّل «صور أصغر (JPEG)»، أو ألغِ «الصور نفسها بدون علامات»، أو اختر «النص فقط (JSON)».

#### <a id="ar-webhook-http"></a>لا يُقبل العنوان الذي يبدأ بـ <span dir="ltr">http://</span>

**لماذا:** على الإنترنت يستطيع أي شخص في الطريق قراءة الدليل والمفتاح السري.

**جرّب:**

- استخدم عنوان <span dir="ltr">https://</span>. أما <span dir="ltr">http://</span> فيعمل مع هذا الجهاز (localhost) وشبكتك الخاصة.

### <a id="ar-videos"></a>الفيديو

#### <a id="ar-video-private"></a>يُظهر الفيديو كل ما كان على الشاشة وقت التقاط الصور

**لماذا:** يُصنع الفيديو من صور الدليل. وتفعيل الإخفاء لاحقًا لا يغيّر صورة التُقطت من قبل.

**جرّب:**

- فعّل الإخفاء قبل تسجيل الخطوات.
- شاهد الفيديو كاملًا قبل المشاركة. إذا ظهر شيء خاص فاستبعد الخطوة أو اصنع الدليل من جديد.

#### <a id="ar-video-open"></a>إغلاق صفحة الفيديو يوقف العمل

**لماذا:** يُصنع الفيديو على جهازك داخل هذه الصفحة نفسها.

**جرّب:**

- اترك الصفحة مفتوحة حتى تخبرك أن الملف حُفظ. ويمكنك استخدام تبويبات أخرى في هذا الوقت.

#### <a id="ar-video-gif"></a>ملف GIF يتوقف بعد 15 ثانية وليس له صوت

**لماذا:** ملفات GIF لا تحمل صوتًا، وحجم الطويل منها يصبح كبيرًا جدًا.

**جرّب:**

- اختر MP4 لفيديو أطول أو بصوتك. ولملف GIF اختر أولًا الخطوة التي يبدأ منها.

#### <a id="ar-video-webm"></a>الهاتف أو برنامج المونتاج لا يفتح ملف WebM

**لماذا:** صيغة WebM مناسبة للمواقع، ولا تقرؤها كل البرامج.

**جرّب:**

- اختر MP4 واصنع الفيديو من جديد.

#### <a id="ar-video-undo"></a>لا يمكن استرجاع صوت أو موسيقى حذفتها بعد فترة

**لماذا:** يعمل التراجع حتى تغادر صفحة الفيديو. بعدها يُحذف الصوت لتوفير المساحة.

**جرّب:**

- اضغط «تراجع» قبل أن تغادر الصفحة. وبعد ذلك سجّله من جديد أو أضف الملف مرة أخرى.

#### <a id="ar-video-logo"></a>شعارك غير موجود على جهاز آخر

**لماذا:** ملف النسخة الاحتياطية يحتوي على مشاريعك وعلاماتك وأدلتك. ولا يحتوي على شعارك أو إعداداتك أو قائمة الكلمات التي تخفيها.

**جرّب:**

- أضف الشعار من جديد في صفحة الفيديو، واكتب الكلمات التي تخفيها مرة أخرى قبل أن تسجّل.

#### <a id="ar-video-pale"></a>تبدو الألوان باهتة قليلًا في برنامج Windows Media Player القديم

**لماذا:** السبب هو البرنامج نفسه. فملف من أداة فيديو معروفة يبدو فيه بنفس الشكل، ويعرض Chrome الألوان الصحيحة.

**جرّب:**

- راجع الألوان في Chrome: اسحب الملف إلى تبويب جديد.

### <a id="ar-keys"></a>الاختصارات

#### <a id="ar-alt-s-update"></a>بعد التحديث من 2.2 تغيّر عمل Alt + S أو الضغط على الأيقونة

**لماذا:** أصبح للأيقونة قائمة، وأصبح لاختصار Alt + S مكان خاص. وأحيانًا يُبقي Chrome الاختصار على الأيقونة أو يلغيه.

**جرّب:**

- افتح صفحة الاختصارات (<span dir="ltr">chrome://extensions/shortcuts</span>). ابحث عن «افتح شرح أو أغلقه في الصفحة» واضغط على القلم ثم اضغط **Alt + S**.
- إذا ظل الضغط يفتح شرح وتريد القائمة، فاضغط بالزر الأيمن على الأيقونة وألغِ «الضغط على الأيقونة يفتح شرح مباشرة».

#### <a id="ar-key-taken"></a>الاختصار لا يفعل شيئًا أو يفتح إضافة أخرى

**لماذا:** لا يمكن لإضافتين استخدام نفس الاختصار، والأولى تحتفظ به.

**جرّب:**

- افتح صفحة الاختصارات (<span dir="ltr">chrome://extensions/shortcuts</span>) واختر لشرح اختصارًا آخر، أو احذفه من الإضافة الأخرى.
- وحتى ذلك الحين اضغط على أيقونة شرح واختر «افتح شرح في هذه الصفحة».

</div>
