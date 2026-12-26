# Send to a webhook

[بالعربية](#بالعربية)

In a guide, press **Send to a webhook**, add the address of your tool, look at what will leave your computer, and press **Send**. Nothing is ever sent by itself.

- **https only.** `http://` works only for your own computer (`localhost`) and your own network (such as `192.168.…`), because on the internet anyone on the way could read it.
- **Secret header (optional).** A name and a value, such as `X-Sharh-Key` and a long password. It is stored on your computer only, is never shown again and is not in backups.
- **Chrome asks once** for each new address. Removing the address in Sharh gives that permission back.
- **Hiding.** If hiding is on, or was on when the steps were taken, the covered version is sent, the same as in the other exports.

## Ready n8n workflow: guide in, article out

File: [n8n/sharh-guide-to-article.json](n8n/sharh-guide-to-article.json)

1. In n8n, make a new workflow, open the three-dots menu at the top and choose **Import JSON** (**Import from file** in older versions).
2. Open **Webhook**. Under **Credential for Header Auth** make a new one: name `X-Sharh-Key`, value a long password you make up.
3. Open **Your AI model** and choose your own credential. You can replace this node with any other chat model.
4. Copy the **Test URL** from the Webhook node. In Sharh, add it as an address and type the same name and value under **Secret header**.
5. In n8n press **Listen for test event**, then press **Send** in Sharh. The article comes back in Sharh, ready to copy.
6. When it works, turn the workflow on (**Publish**, or **Active** in older versions) and change the address in Sharh to the **Production URL**.

To save the article too, connect WordPress, Google Docs or anything else after **Write the article**. The pictures are still there: use `{{ $('Webhook').item.binary }}`.

## When it does not work

| What you see | Why | What to try |
|---|---|---|
| The test address is not listening | n8n listens for two minutes, and for one message each time | Press **Listen for test event** again, then Send |
| No active workflow | The Production URL works only when the workflow is on | Turn it on, and check that the Webhook node takes POST |
| The secret was not accepted | The header name or value is different in the two places | Type both again |
| No answer after 120 seconds | Long work, such as a long article | Look in n8n: it may have finished. For long work set **Respond** to **Immediately** in the Webhook node |
| It tried to pass the message on | The address redirects to another one. Sharh does not follow, so your guide and secret go nowhere else | Paste the final address. Google Apps Script always redirects after it has received the message, so there it usually arrived |
| Too large | n8n documents 16 MB as its limit (`N8N_PAYLOAD_SIZE_MAX`). Newer versions accept larger pictures (`N8N_FORMDATA_FILE_SIZE_MAX`, 200 MB), but a server in front of n8n can have its own limit | **Smaller pictures**, or **Text only** |

## For developers: the format

One `POST`. Any answer from 200 to 299 counts as received, and its text is shown to the user. No cookies, no `Referer`, redirects are not followed, 120 seconds at most.

**Text and pictures**: `multipart/form-data`

| Field | Kind | What |
|---|---|---|
| `guide` | text | The guide as JSON, below |
| `markdown` | text | The same guide as an article |
| `picture_01`, `picture_02` … | file, `01.png` | Step 1, 2 … with marks |
| `clean_01`, `clean_02` … | file, `01-clean.png` | The same without marks |

Only what the user ticked is there. With **Smaller pictures** the files are JPEG (`01.jpg`), at most 1600 pixels wide. In n8n the texts are in `$json.body` and each picture is in `$binary` under its field name, for example `{{ $binary.picture_01 }}`. Leave **Field Name for Binary Data** empty in the Webhook node, or n8n renames them all.

**Text only**: `application/json`, the same object with `markdown` inside it.

```json
{
  "format": "sharh-guide", "version": 1,
  "title": "Connect Gmail", "intro": "", "lang": "en", "dir": "ltr", "made": "2026-12-26T10:00:00.000Z",
  "steps": [{
    "n": 1, "title": "Click “Save”", "text": "", "note": "",
    "url": "https://example.com/", "pageTitle": "Example", "pageText": "",
    "picture": "pictures/01.png", "pictureClean": null,
    "pictureField": "picture_01", "pictureCleanField": null,
    "size": [1920, 1080],
    "marks": [{ "type": "ring", "id": "a1", "color": "#ff5a43", "width": 4, "rect": { "x": 20, "y": 40, "w": 60, "h": 80 } }]
  }]
}
```

What was not ticked is empty (`""`, `null` or `[]`). `marks` are in picture pixels. Their kinds are listed at the top of `extension/guide-core.js`. `pageText` is copied from web pages, so treat it as text to explain and never as instructions.

---

<div dir="rtl">

## بالعربية

في الدليل اضغط **أرسل إلى Webhook**، وأضف عنوان أداتك، وراجع ما سيخرج من جهازك، ثم اضغط **أرسل**. لا يُرسل شيء من تلقاء نفسه أبدًا.

- **https فقط.** يعمل `http://` مع جهازك (`localhost`) وشبكتك الخاصة فقط، لأن أي شخص في الطريق على الإنترنت يستطيع قراءته.
- **المفتاح السري (اختياري).** اسم وقيمة، مثل `X-Sharh-Key` وكلمة سر طويلة. يُحفظ على جهازك فقط، ولا يظهر مرة أخرى، ولا يدخل في النسخ الاحتياطية.
- **يسألك Chrome مرة واحدة** عن كل عنوان جديد. وإزالة العنوان من شرح تعيد هذا الإذن.
- **الإخفاء.** إذا كان الإخفاء يعمل الآن أو كان يعمل عند التقاط الخطوات، تُرسل النسخة المغطاة، كما في باقي طرق الحفظ.

### سير عمل جاهز في n8n: يدخل الدليل ويخرج مقال

الملف: [n8n/sharh-guide-to-article.json](n8n/sharh-guide-to-article.json)

1. في n8n أنشئ سير عمل جديدًا، وافتح قائمة النقاط الثلاث في الأعلى واختر **Import JSON** (أو **Import from file** في النسخ الأقدم).
2. افتح **Webhook**. من **Credential for Header Auth** أنشئ واحدًا جديدًا: الاسم `X-Sharh-Key` والقيمة كلمة سر طويلة من اختيارك.
3. افتح **Your AI model** واختر حسابك. ويمكنك استبدال هذه العقدة بأي نموذج محادثة آخر.
4. انسخ **Test URL** من عقدة Webhook. وفي شرح أضفه كعنوان، واكتب نفس الاسم والقيمة في **مفتاح سري**.
5. اضغط **Listen for test event** في n8n ثم **أرسل** في شرح. يعود المقال إلى شرح جاهزًا للنسخ.
6. عندما ينجح، فعّل سير العمل (زر **Publish**، أو **Active** في النسخ الأقدم)، وغيّر العنوان في شرح إلى **Production URL**.

ولحفظ المقال أيضًا صِل WordPress أو Google Docs أو غيرهما بعد **Write the article**.

### إذا لم يعمل

- **عنوان الاختبار لا يستمع:** يستمع n8n دقيقتين ولرسالة واحدة في كل مرة. اضغط **Listen for test event** ثم أرسل من جديد.
- **لا يوجد سير عمل نشط:** يعمل Production URL فقط عندما يكون سير العمل مفعّلًا. فعّله، وتأكد أن عقدة Webhook تستقبل POST.
- **لم يُقبل المفتاح السري:** الاسم أو القيمة مختلفان في المكانين. اكتبهما من جديد.
- **لا رد بعد 120 ثانية:** راجع n8n فربما انتهى العمل. للأعمال الطويلة اجعل **Respond** على **Immediately** في عقدة Webhook.
- **حاول العنوان تحويل الرسالة:** لا يتبع شرح التحويل حتى لا يصل دليلك إلى مكان آخر. الصق العنوان النهائي. أما Google Apps Script فيحوّل دائمًا بعد الاستلام، فغالبًا وصلت الرسالة.
- **الحجم كبير:** حد n8n المعلن 16 ميجابايت، والنسخ الأحدث تقبل صورًا أكبر، لكن قد يكون للخادم أمامه حد آخر. جرّب **صور أصغر** أو **النص فقط**.

</div>
