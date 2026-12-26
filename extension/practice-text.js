// The lessons and the words of the practice page, each in English and Arabic. How a lesson knows that it is done is in practice.js.
// <H> is a key, [arrow] a picture from the toolbar, {gd_make} a text from shared.js. <open> is the key that opens Sharh.
globalThis.SharhPractice ??= (() => {
  /* do: the one thing to do now. why: one line under it. help: shown after a while. */
  const LESSONS = [
    { id: 'mark', name: ['Make your first marks', 'ضع أول علاماتك'], steps: [
      { id: 'open', do: ['Press <open> to open Sharh', 'اضغط <open> لفتح شرح'], why: ['The same key works on any web page.', 'نفس الاختصار يعمل في أي صفحة ويب.'],
        help: ['Did nothing happen? Click here on the page once and press it again. Or use this button.', 'لم يحدث شيء؟ اضغط بالماوس على الصفحة مرة ثم أعد المحاولة. أو استخدم هذا الزر.'] },
      { id: 'light', do: ['Press <H>, then click the sentence in the blue frame', 'اضغط <H> ثم اضغط على الجملة داخل الإطار الأزرق'], why: ['Each tool has its own letter. H is the highlighter.', 'لكل أداة حرف. و H هو قلم التظليل.'],
        help: ['Or press [highlight] in the toolbar, then click the sentence.', 'أو اضغط [highlight] في شريط الأدوات ثم اضغط على الجملة.'] },
      { id: 'box', do: ['Press <R>, then click the number in the frame', 'اضغط <R> ثم اضغط على الرقم داخل الإطار'], why: ['A box goes around what you click.', 'يظهر مربع حول ما تضغط عليه.'],
        help: ['Or press [box] in the toolbar, then click the number.', 'أو اضغط [box] في شريط الأدوات ثم اضغط على الرقم.'] },
    ], tip: ['Every mark is one step in your video, in the order you made it.', 'كل علامة تصبح خطوة في الفيديو، بنفس الترتيب الذي وضعته.'] },

    { id: 'menu', name: ['Draw on an open menu', 'ارسم على قائمة مفتوحة'], steps: [
      { id: 'menu', do: ['Press <V>, then open the “More” menu', 'اضغط <V> ثم افتح قائمة «المزيد»'], why: ['V puts the tools down, so you can use the page.', 'مع V تترك الأدوات وتستخدم الصفحة.'],
        help: ['First <V>, then click “More” in the blue frame.', 'أولًا <V> ثم اضغط على «المزيد» داخل الإطار الأزرق.'] },
      { id: 'arrow', do: ['Press <A>, then drag an arrow to “Connect email”', 'اضغط <A> ثم اسحب سهمًا إلى «ربط الإيميل»'], why: ['The menu stays open while you draw.', 'تبقى القائمة مفتوحة وأنت ترسم.'],
        help: ['Hold the mouse button down beside the menu, move to “Connect email”, then let go.', 'اضغط زر الماوس بجانب القائمة ولا تتركه، ثم تحرّك إلى «ربط الإيميل» واتركه.'] },
    ], tip: ['Some menus close as soon as the mouse leaves. The lesson “Freeze the page” is for those.', 'بعض القوائم تُغلق بمجرد أن يبتعد الماوس. لها درس «جمّد الصفحة».'] },

    { id: 'hide', name: ['Hide private details', 'أخفِ البيانات الخاصة'], steps: [
      { id: 'cover', do: ['Press <X> and watch the email and phone', 'اضغط <X> وراقب الإيميل والهاتف'], why: ['Sharh finds them and covers them.', 'يجدها شرح ويغطيها بنفسه.'],
        help: ['Press <X> once more if they are still showing.', 'اضغط <X> مرة أخرى إذا كانت ما زالت ظاهرة.'] },
      { id: 'word', do: ['Point at “Barqoon” and press <Shift + X>', 'ضع المؤشر على «برقون» واضغط <Shift + X>'], why: ['Your own word is covered everywhere on the page.', 'كلمتك تُغطى في كل مكان في الصفحة.'],
        help: ['No click is needed. Rest the mouse on the word, then press both keys.', 'لا تحتاج إلى ضغطة بالماوس. ضع المؤشر على الكلمة ثم اضغط الزرين معًا.'] },
    ], tip: ['Sharh can miss something, so watch your video before you share it. To hide on every site, use the menu on the Sharh icon. Chrome will ask to let Sharh read and change all sites. It needs that to cover them.',
      'قد يفوت شرح شيء، فشاهد الفيديو قبل نشره. للإخفاء في كل المواقع استخدم القائمة التي على أيقونة شرح. سيطلب Chrome السماح لشرح بقراءة كل المواقع وتغييرها، وهو يحتاج ذلك ليغطيها.'] },

    { id: 'show', name: ['Present with one key', 'اعرض بزر واحد'], steps: [
      { id: 'start', do: ['Press <Enter> to present', 'اضغط <Enter> لبدء العرض'], why: ['The toolbar goes away and your marks wait.', 'يختفي شريط الأدوات وتنتظر علاماتك دورها.'],
        help: ['Click an empty place on the page once, then press <Enter>.', 'اضغط على مكان فارغ في الصفحة مرة، ثم اضغط <Enter>.'] },
      { id: 'next', do: ['Press <→> until all your marks are back', 'اضغط <→> حتى تظهر كل علاماتك'], why: ['In a real video you talk, press, and talk again.', 'في الفيديو الحقيقي تتكلم، ثم تضغط، ثم تكمل كلامك.'],
        help: ['The right arrow on the keyboard. Space works too.', 'السهم الأيمن في الكيبورد. وزر المسافة يعمل أيضًا.'] },
      { id: 'stop', do: ['Press <Esc> to stop', 'اضغط <Esc> للإيقاف'], why: ['Your steps stay, ready for another try.', 'تبقى خطواتك جاهزة لمحاولة أخرى.'],
        help: ['Esc is at the top left of the keyboard.', 'زر Esc في أعلى يسار الكيبورد.'] },
    ], tip: ['This is all it takes to record: start your screen recorder, press Enter, then → for each step.', 'هذا كل ما يحتاجه التسجيل: شغّل برنامج تسجيل الشاشة، ثم اضغط Enter، ثم → لكل خطوة.'] },

    { id: 'guide', name: ['Turn it into a guide', 'حوّلها إلى دليل'], steps: [
      { id: 'list', do: ['Press <S> to see your steps', 'اضغط <S> لترى خطواتك'], why: ['The list opens beside the page.', 'تفتح القائمة بجانب الصفحة.'],
        help: ['Or press [list] in the toolbar.', 'أو اضغط [list] في شريط الأدوات.'] },
      { id: 'made', do: ['Press “{guideB}” below the list, then the yellow button', 'اضغط «{guideB}» أسفل القائمة، ثم الزر الأصفر'], why: ['Your guide opens in a new tab. Have a look, then come back to this one.', 'يفتح دليلك في تبويب جديد. ألقِ نظرة ثم ارجع إلى هذا التبويب.'],
        help: ['If Sharh asks for it, press <open> once so it may take the pictures.', 'إذا طلب شرح ذلك، اضغط <open> مرة واحدة ليلتقط الصور.'] },
    ], tip: ['It is in your Library. From the same guide you can make a video, or save a folder with a web page, PDF, text and pictures.', 'الدليل محفوظ في مكتبتك. ومنه تصنع فيديو، أو تحفظ مجلدًا فيه صفحة ويب و PDF ونص وصور.'] },

    { id: 'fix', more: true, name: ['Move, delete, undo', 'انقل واحذف وتراجع'], steps: [
      { id: 'new', do: ['Press <R>, then drag a box around the order in the frame', 'اضغط <R> ثم اسحب مربعًا حول الطلب داخل الإطار'], why: ['Now we have a mark to change.', 'الآن لدينا علامة نغيّرها.'],
        help: ['Hold the mouse button down, drag across the row, then let go.', 'اضغط زر الماوس ولا تتركه، واسحب فوق الصف، ثم اتركه.'] },
      { id: 'move', do: ['Press <E>, then drag your box to another place', 'اضغط <E> ثم اسحب المربع إلى مكان آخر'], why: ['E chooses marks. The mark glows when you point at its line.', 'مع E تختار العلامات. تضيء العلامة عندما تشير إلى خطها.'],
        help: ['Take the box by its line, not by the middle.', 'أمسك المربع من خطه وليس من وسطه.'] },
      { id: 'gone', do: ['Press <Delete>', 'اضغط <Delete>'], why: ['It deletes the mark you chose.', 'يحذف العلامة التي اخترتها.'],
        help: ['Click the line of the box first, then press <Delete>.', 'اضغط على خط المربع أولًا، ثم اضغط <Delete>.'] },
      { id: 'back', do: ['Press <Ctrl + Z> to bring it back', 'اضغط <Ctrl + Z> لإرجاعها'], why: ['Every change can be undone.', 'يمكنك التراجع عن أي تغيير.'],
        help: ['Or press [undo] in the toolbar.', 'أو اضغط [undo] في شريط الأدوات.'] },
    ], tip: ['Ctrl + Y does it again after an undo.', 'اضغط Ctrl + Y لتعيد ما تراجعت عنه.'] },

    { id: 'bar', more: true, name: ['Move the toolbar', 'انقل شريط الأدوات'], steps: [
      { id: 'side', do: ['Drag the toolbar by its dots to another side', 'اسحب شريط الأدوات من النقاط إلى جانب آخر'], why: ['It can stand left, right, top or bottom.', 'يمكن أن يقف يسارًا أو يمينًا أو أعلى أو أسفل.'],
        help: ['The six dots are at the start of the toolbar. A yellow outline shows where it will land.', 'النقاط الست في أول الشريط. ويظهر إطار أصفر في المكان الذي سيقف فيه.'] },
      { id: 'small', do: ['Press <O> to make it small', 'اضغط <O> لتصغيره'], why: ['Only the Sharh logo stays.', 'يبقى شعار شرح فقط.'],
        help: ['The letter O, not the number zero.', 'حرف O وليس الرقم صفر.'] },
      { id: 'large', do: ['Click the logo to open it again', 'اضغط على الشعار لفتحه من جديد'], why: ['O opens it too.', 'وحرف O يفتحه أيضًا.'],
        help: ['It is the round button on the side where the toolbar was.', 'هو الزر الدائري في الجانب الذي كان فيه الشريط.'] },
    ], tip: ['This was only for practice. On your own pages the toolbar is still where you had it.', 'كان هذا للتدريب فقط. في صفحاتك يبقى الشريط في مكانه المعتاد.'] },

    { id: 'freeze', more: true, name: ['Freeze the page', 'جمّد الصفحة'], steps: [
      { id: 'ice', do: ['Press <V>, point at “Team”, and press <J> while its list is open', 'اضغط <V> ثم أشِر إلى «الفريق» واضغط <J> والقائمة مفتوحة'], why: ['This list closes when the mouse leaves it.', 'هذه القائمة تُغلق عندما يبتعد الماوس.'],
        help: ['Keep the mouse on “Team” when you press <J>.', 'أبقِ المؤشر على «الفريق» وأنت تضغط <J>.'] },
      { id: 'draw', do: ['Press <A> and draw an arrow to the list', 'اضغط <A> وارسم سهمًا إلى القائمة'], why: ['The page is a still picture now, so nothing closes.', 'الصفحة الآن صورة ثابتة، فلا يُغلق شيء.'],
        help: ['Hold the mouse button down, move to the list, then let go.', 'اضغط زر الماوس ولا تتركه، وتحرّك إلى القائمة، ثم اتركه.'] },
      { id: 'melt', do: ['Press <J> to go back to the page', 'اضغط <J> للرجوع إلى الصفحة'], why: ['The page works again.', 'تعود الصفحة للعمل.'],
        help: ['<Esc> does the same.', 'و <Esc> يفعل نفس الشيء.'] },
    ], tip: ['The arrow comes back when the list is open again.', 'يعود السهم للظهور عندما تفتح القائمة من جديد.'] },

    { id: 'cursor', more: true, name: ['Make the cursor easy to see', 'اجعل المؤشر واضحًا'], steps: [
      { id: 'look', do: ['Press <V>, then <C>, and choose a cursor', 'اضغط <V> ثم <C> واختر مؤشرًا'], why: ['Move the mouse over the shop to see it.', 'حرّك الماوس فوق المتجر لتراه.'],
        help: ['A panel with eight cursors opens. Click one of them, such as {k_halo}.', 'تفتح لوحة فيها ثمانية مؤشرات. اضغط على أحدها، مثل {k_halo}.'] },
      { id: 'plain', do: ['Press <Shift + 1> to get your own cursor back', 'اضغط <Shift + 1> ليعود مؤشرك المعتاد'], why: ['Shift with 1 to 8 changes it at any time.', 'زر Shift مع رقم من 1 إلى 8 يغيّره في أي وقت.'],
        help: ['Hold Shift and press 1 at the top of the keyboard.', 'اضغط Shift مع رقم 1 في أعلى الكيبورد.'] },
    ], tip: ['While you present, the number alone is enough. Try 6 for a laser.', 'أثناء العرض يكفي الرقم وحده. جرّب 6 لليزر.'] },

    { id: 'screen', more: true, name: ['Tools in a second window', 'الأدوات في نافذة ثانية'], steps: [
      { id: 'window', do: ['Press <N>', 'اضغط <N>'], why: ['A window opens with the tools, your private notes and a timer.', 'تفتح نافذة فيها الأدوات وملاحظاتك الخاصة ومؤقت.'],
        help: ['Is it behind this window? Press <N> again.', 'هل هي خلف هذه النافذة؟ اضغط <N> مرة أخرى.'] },
      { id: 'tool', do: ['Press any tool in that window', 'اضغط على أي أداة في تلك النافذة'], why: ['If it covers this text, move it aside.', 'إذا غطّت هذا النص فحرّكها جانبًا.'],
        help: ['The arrow, for example. It gets chosen on this page too.', 'السهم مثلًا. وستجده مختارًا في هذه الصفحة أيضًا.'] },
      { id: 'shut', do: ['Close that window', 'أغلق تلك النافذة'], why: ['You can open it again with N at any time.', 'يمكنك فتحها من جديد بحرف N في أي وقت.'],
        help: ['Use the × at the top of the window.', 'اضغط × في أعلى النافذة.'] },
    ], tip: ['Two screens: keep it on the one you do not record. One screen: record only the page area, and keep the window outside it.', 'مع شاشتين: ضعها على الشاشة التي لا تسجلها. ومع شاشة واحدة: سجّل مساحة الصفحة فقط، وأبقِ النافذة خارجها.'] },
  ];
  // Asked for first when a lesson needs marks and there are none.
  const FIRST = { id: 'first', do: ['First press <H> and click the sentence in the blue frame', 'أولًا اضغط <H> ثم اضغط على الجملة داخل الإطار الأزرق'], why: ['This lesson needs at least one mark.', 'يحتاج هذا الدرس إلى علامة واحدة على الأقل.'], help: LESSONS[0].steps[1].help };

  const TEXT = {
    title: ['Practice with Sharh', 'تدرّب على شرح'], lead: ['This shop is pretend. Press anything, you cannot break it.', 'هذا متجر وهمي. اضغط ما تشاء، لن يتعطل شيء.'],
    basics: ['The basics, about 3 minutes', 'الأساسيات، حوالي 3 دقائق'], more: ['More, when you want', 'المزيد، وقتما تحب'], all: ['All lessons', 'كل الدروس'], of: ['{0} of {1}', '{0} من {1}'],
    skip: ['Skip', 'تخطَّ'], again: ['Start this lesson again', 'أعد هذا الدرس'], next: ['Next: {0}', 'التالي: {0}'], openIt: ['Open Sharh', 'افتح شرح'],
    done: ['Done', 'أحسنت'], doneB: ['You know the basics', 'أتقنت الأساسيات'], doneAll: ['You finished every lesson', 'أنهيت كل الدروس'],
    go: ['Open any page and press <open>. The other lessons are here when you want them.', 'افتح أي صفحة واضغط <open>. وستجد باقي الدروس هنا وقتما تحب.'],
    goAll: ['Open any page and press <open>.', 'افتح أي صفحة واضغط <open>.'],
    layout: ['Your keyboard can stay in any language.', 'لا تحتاج إلى تغيير لغة الكيبورد.'],
    saved: ['You can close this page and go on later. Your own settings do not change here.', 'يمكنك إغلاق الصفحة والمتابعة لاحقًا. لا تتغير إعداداتك هنا.'],
    keys: ['All keys and help', 'كل الاختصارات والمساعدة'], over: ['Start over', 'ابدأ من جديد'],
    overAsk: ['This removes your ticks, the marks on this page and the guide you made here. Your own pages, projects and guides stay.', 'سيُحذف تقدمك والعلامات على هذه الصفحة والدليل الذي صنعته هنا. وتبقى صفحاتك ومشاريعك وأدلتك كما هي.'], cancel: ['Cancel', 'إلغاء'],
    lessonDone: ['Lesson finished', 'انتهى الدرس'], stepDone: ['Done.', 'تم.'], ticked: ['finished', 'مكتمل'], now: ['now', 'الحالي'],
    // when something is in the way
    x_closed: ['Sharh is closed. Press <open> to open it again.', 'شرح مغلق. اضغط <open> لفتحه من جديد.'], x_live: ['You are presenting now. Press <Esc> to stop first.', 'أنت في وضع العرض. اضغط <Esc> للإيقاف أولًا.'],
    x_ice: ['The page is frozen. Press <J> to go on.', 'الصفحة مجمّدة. اضغط <J> للمتابعة.'], x_bar: ['The toolbar is hidden. Press <M> to bring it back.', 'شريط الأدوات مخفي. اضغط <M> لإظهاره.'],
    x_box: ['You are typing in a box, so the keys go there. Click an empty place on the page first.', 'أنت تكتب داخل خانة، فتذهب الحروف إليها. اضغط على مكان فارغ في الصفحة أولًا.'],
    x_menu: ['The menu closed. Press <V>, open “More” again, then press <A>.', 'أُغلقت القائمة. اضغط <V> وافتح «المزيد» من جديد، ثم اضغط <A>.'], x_miss: ['Good. Now one that points at the menu itself.', 'جيد. والآن علامة تشير إلى القائمة نفسها.'],
    x_team: ['The list was not open. Press <J>, point at “Team”, and press <J> again.', 'لم تكن القائمة مفتوحة. اضغط <J> ثم أشِر إلى «الفريق» واضغط <J> مرة أخرى.'], x_early: ['You stopped a little early. Press <Enter> to start again.', 'توقفت مبكرًا قليلًا. اضغط <Enter> للبدء من جديد.'],
    x_thaw: ['The page is live again. Press <V>, point at “Team” and press <J>, then <A>.', 'عادت الصفحة للعمل. اضغط <V> وأشِر إلى «الفريق» واضغط <J>، ثم <A>.'], x_desk: ['The window is closed. Press <N> to open it again.', 'النافذة مغلقة. اضغط <N> لفتحها من جديد.'],
    x_under: ['Part of Sharh covers the blue frame. Press <Esc>, or <S> to close the list of steps.', 'جزء من شرح يغطي الإطار الأزرق. اضغط <Esc>، أو <S> لإغلاق قائمة الخطوات.'],
    x_over: ['The toolbar covers the blue frame. Press <O> to make it small. All keys still work.', 'شريط الأدوات يغطي الإطار الأزرق. اضغط <O> لتصغيره. تبقى كل الاختصارات تعمل.'],
    x_lost: ['Your box is gone, so make another one.', 'المربع لم يعد موجودًا، فضع واحدًا آخر.'],
  };
  // The pretend shop. Every name, address and number is invented. 555-01 numbers and example.com belong to nobody.
  const SHOP = {
    shop: ['Practice Shop', 'متجر التدريب'], pretend: ['Pretend', 'وهمي'], orders: ['Orders', 'الطلبات'], products: ['Products', 'المنتجات'], team: ['Team', 'الفريق'], more: ['More', 'المزيد'],
    mail: ['Connect email', 'ربط الإيميل'], list: ['Export the list', 'تصدير القائمة'], print: ['Print labels', 'طباعة الملصقات'],
    t1: ['Mona, orders', 'منى، الطلبات'], t2: ['Karim, delivery', 'كريم، التوصيل'], t3: ['Lina, support', 'لينا، الدعم'],
    note: ['Two orders are late today, so call the customers before noon.', 'يوجد طلبان متأخران اليوم، فاتصل بالعملاء قبل الظهر.'], today: ['Orders today', 'طلبات اليوم'], late: ['Late', 'متأخرة'], sales: ['Sales', 'المبيعات'],
    show: ['Show', 'اعرض'], any: ['All orders', 'كل الطلبات'], order: ['Order', 'الطلب'], who: ['Customer', 'العميل'], state: ['Status', 'الحالة'], total: ['Total', 'المبلغ'], s_late: ['Late', 'متأخر'], s_way: ['On the way', 'في الطريق'], s_paid: ['Paid', 'مدفوع'],
    detail: ['Customer details', 'بيانات العميل'], person: ['Name', 'الاسم'], sara: ['Salma Nour', 'سلمى نور'], adam: ['Adam Zaki', 'آدم زكي'], huda: ['Huda Amin', 'هدى أمين'], company: ['Company', 'الشركة'], barqoon: ['Barqoon', 'برقون'], email: ['Email', 'الإيميل'], phone: ['Phone', 'الهاتف'],
    write: ['Message', 'رسالة'], hello: ['Your order is on its way.', 'طلبك في الطريق إليك.'], send: ['Send', 'أرسل'], sent: ['This is a pretend shop, so nothing was sent.', 'هذا متجر وهمي، فلم يُرسل شيء.'], nothing: ['Nothing happens here. It is a pretend shop.', 'لا يحدث شيء هنا، فهذا متجر وهمي.'],
  };

  const ids = LESSONS.map(l => l.id), lesson = id => LESSONS.find(l => l.id === id);
  const texts = v => (Array.isArray(v) ? v.filter(x => typeof x === 'string') : []);
  // What was saved, with anything strange left out. guides and made: what the lessons made here, so it can be taken away again.
  function clean(got) {
    const done = {}; for (const id of ids) if (got?.done?.[id]) done[id] = true;
    return { done, at: ids.includes(got?.at) ? got.at : ids.find(id => !done[id]) || ids[0], guides: texts(got?.guides), made: Object.fromEntries(ids.map(id => [id, texts(got?.made?.[id])])) };
  }
  // The next lesson that is not done yet: the ones after this one first, and the basics before the others.
  function next(at, done) {
    const i = ids.indexOf(at), order = [...ids.slice(i + 1), ...ids.slice(0, i)].filter(id => !done[id]), basic = order.filter(id => !lesson(id).more);
    return (lesson(at)?.more ? order[0] : basic[0] || order[0]) || null;
  }
  const basicsDone = done => LESSONS.every(l => l.more || done[l.id]);
  return { LESSONS, ids, FIRST, TEXT, SHOP, clean, next, lesson, basicsDone };
})();
