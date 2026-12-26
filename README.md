<img src="store/icon-128.png" alt="" width="72">

# Sharh (شرح)

**[اقرأ هذا بالعربية](README.ar.md)**

A free Chrome extension for explaining web pages on video. Mark up the real page, then press one key for each step while you record. Works in Chrome, Edge, Brave and other Chromium browsers on Windows, Mac, Linux and Chromebook. Phones cannot run it.

![A paragraph in focus while the rest of the page is blurred](store/screenshot-1.png)

Made by [Hossamudin Hassan](https://www.youtube.com/@ePreneurs).

**[Guide with pictures](docs/guide.md)** · [What is new, and how to go back to an older version](docs/versions.md) · [Limits and what to try](docs/limits.md) · [n8n and webhooks](docs/webhook.md)

## Install or update
1. Download `sharh-….zip` from [Releases](https://github.com/Hossamudin/sharh/releases) and unzip it into a folder you will keep.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. New: click **Load unpacked** and choose the folder. Updating: replace the files in that folder, then press the reload arrow on the Sharh card.
4. Reload any page that was already open.

To use an older version again, follow [Go back to an older version](docs/versions.md#go-back-to-an-older-version). Your projects and marks stay.

New to Sharh? A practice page opens after you install it: ten small lessons on a pretend shop, and each one ticks itself off. Later you find it in the icon's menu and in the Library.

## On any page: Alt+S
**Alt+S** opens and closes Sharh at once. **Click the icon** for a menu: open Sharh here, the Library, hide private details on this page or on every site, check before recording, the second screen, record steps, and help. If you prefer the icon to open Sharh straight away, there is a switch at the bottom of the menu. Right-click the icon to change it back.

| Key | What it does |
|---|---|
| F / H / B / Z | Focus, highlight, hide and reveal, zoom |
| R / A / P / T | Box, arrow, freehand, label |
| E | Edit: click a mark to move, resize, recolour or remove it. Double-click a label to change its words. Click again at the same place for the mark underneath |
| Tab, arrows, + and - | In Edit: go to the next mark, move it (Shift for bigger moves), make it bigger or smaller. F2 changes the words of a label |
| V | Use the page normally |
| J | Freeze: a still picture of the page to mark, for menus that close when the mouse moves. J or Esc to go back |
| Alt + letter | Choose a tool while the cursor is in a text box, such as Alt + A for the arrow |
| 1 to 5 | Colour (5 is your own, set it in Settings) |
| ↑ / ↓ | While pointing at something: select a bigger or smaller part |
| 0 | Add a step that returns to the full view |
| **X** | **Hide private details automatically** |
| I | Steps from any AI |
| C | Cursor looks and settings. **Shift + 1 to 8** switches straight away |
| Ctrl + scroll | Zoom freely. Move to an edge to look around. Esc to leave |
| D | Quick ink that fades by itself |
| G | Save a screenshot, with your marks |
| L | Save the page to a project, or add a picture of the view |
| S / N | Steps / the second screen: tools, private notes and a timer |
| Ctrl+Z / Ctrl+Y | Undo / redo. It still works after you close and reopen Sharh on the page |
| Delete / Shift+Delete | Remove one mark / clear the page. Both can be undone |
| M / Esc | Hide the toolbar / step back out |
| O | Shrink the toolbar to a small round button, or open it again |
| Enter | Present |

**Moving the toolbar:** drag it by the dots at its start, or by any empty part. It stands at the bottom, top, left or right, wherever you let go. The small button can be dragged too, and shows whether hiding is on, the page is frozen and which tool is chosen. From the keyboard: Tab to the dots, then the arrow keys. Settings has the four sides as well. The place is kept on this computer.

## While presenting
→ or Space or a clicker: next. ←: back. **1 to 8**: cursor. **C**: next cursor. **D**: quick ink. **K**: play or pause a video. **G**: screenshot. **X**: hide private details. **Esc**: stop.

The step count is on the Sharh icon, outside the page, so record only the page area.

## The second screen
Press **N**. A window opens on your other screen with every tool, the colours, undo, clear, hiding, freeze and cursor looks, next to your steps, private notes and a timer. Press a tool there, then draw on the page. The same keys work in both windows, and the page gets the keyboard back after you choose a tool, unless you are writing a note.

- **Keep the toolbar off the recorded page** takes the toolbar, its panels and messages away from the page. Close or minimise the window, or press **M** on the page, and the toolbar is back.
- It works with the page you used last, in any tab or browser window where Sharh is open.
- Most page menus stay open while you press there. Some close as soon as the browser window loses the focus, and Sharh cannot stop that. Open the menu, press **Alt + J** on the page to freeze it, then go to the window.
- On one screen it works too. The page does not come to the front by itself then, because it would cover the window.

## Hiding private details
Press **X**. Sharh covers emails, phone numbers, card, bank and ID numbers, password boxes and API keys, in English and Arabic digits. It also covers names, addresses and birthdays where the page labels them, such as a "Name" column or "Address: …", and a name written just before an email ("From: …"). It keeps covering new text as the page changes and as you type, so it also works live. Everything is found on your computer, and nothing is sent.

- **Hide a word everywhere:** select it or point at it, then press **Shift + X**. Do the same on something covered by mistake to show it. While presenting, Shift + X only hides.
- **Always hide on this site:** a site you choose opens with private details already covered, even before you open Sharh. Chrome asks you to allow that site.
- **Hide on every site:** in the icon's menu. New tabs, sign-in windows and parts from other sites inside a page open covered too, and so do private details in the names of tabs. Chrome asks once. Turning it off gives that permission back.
- **Check before recording:** in the same menu. It lists your open tabs and shows which are not covered.

### Optional: smart finding with AI
Names and addresses inside ordinary sentences need AI. Open the X panel and press **Download the AI**. It downloads about 180 MB once from Hugging Face, then works offline, on your computer. Pages are never sent. You can remove it from the same panel.

- Turn on **Cover new text until it is checked** for live work. New text stays covered for the moment the AI needs to read it.
- With a graphics card, a new line takes a few hundredths of a second. Without one, the first names can take a few seconds, and a very long page more than a minute.
- It needs Chrome 137 or later. Everything else works without it.
- The model is [decima-pii](https://huggingface.co/amyrmahdy/decima-pii) by amyrmahdy, under the Apache 2.0 licence.

It cannot:
- read text inside pictures or videos
- cover parts from another site inside a page, or other tabs, unless “Hide on every site” is on
- cover the address bar, Chrome's own menus or other apps
- find every name, with or without the AI
- know that a word is private before it looks private. An email you type shows until you reach the @

It can miss things. **Watch your recording before you publish it.** If a password or key was shown, change it.

## Steps from any AI
Press **I**, copy the request, and paste it into the AI you use. Paste its answer back and Sharh places the steps on the page. The request contains the page's text with the private details it recognises removed, so read it before you paste it anywhere.

## The Library: Alt+Shift+S
Projects hold web pages, X posts, pictures and clips in the order you want. **Present project** goes through all of them, and → carries on from one page to the next. Every page you mark is also kept under "Not in a project". Export a project to move it to another computer or share it.

The first time you open saved pages, Chrome asks to allow those sites. That is what lets your marks appear by themselves.

## Guides: your steps as an article, a PDF or a folder
Mark a page, open **S** and press **Guide**. Or choose **Record steps** in the icon's menu and do the task once: each click becomes a step with its picture. What you type is never written down.

Then change the titles, order and words, and leave out any step. Take it with you as:
- **A folder** you choose once: the guide as a web page, its text, a file for AI, `steps.json`, and the pictures with and without marks. Files you changed there are never replaced.
- **PDF, one web page or a ZIP.**
- **Copy as an article**, or **Copy for AI** to paste into ChatGPT, Claude or any AI.
- **Send to a webhook** of your own, such as n8n. Nothing is sent until you press Send, and you see everything first. [How to set it up, with a ready n8n workflow](docs/webhook.md).

If hiding was on, the pictures and words are covered. Look at every picture before you share: it shows what was on your screen.

### Turn a guide into a video
Press **Make a video** in a guide. The picture moves in and the marks draw themselves. Add your voice step by step, music, your name and logo if you like, then save an **MP4**, WebM or short GIF, wide, tall or square. It is made on your computer and nothing is uploaded. Sharh does not record your live screen: use OBS or Loom for that.

## Good to know
- A page has one set of marks, even if it is in two projects.
- **Pictures**, in the Steps panel, saves one image for each step, ready for a carousel or slides.
- Drawing pens and tablets work with **P** and **D**: press harder for a thicker line, and use the eraser end to erase. The palm is ignored and two fingers scroll. So far this is tested with simulated pen input only, not on a real tablet.
- Write your name in Settings to show it in the corner while presenting.
- Over an X post with a special cursor on, click once to reach the post, then click play.
- PDFs, and pages Chrome does not let extensions touch, are added to the Stage as a picture. On Chrome's own pages, click the icon to do it.
- Updating from 2.2 or earlier: if a click on the icon still opens Sharh instead of the menu, Chrome kept the shortcut on the icon. Right-click the icon, untick “Clicking the icon opens Sharh straight away”, and follow the note that opens.
- When a plain video is fullscreen, Chrome blocks drawing on it. Use Focus instead.
- The cursor moves in one of two ways, set in the C panel. **Live** is your real mouse cursor, so keep cursor capture on in your recorder. **Smooth** is drawn by Sharh and follows a little behind; if a recording then shows two cursors, turn cursor capture off.
- Recording only a Chrome tab? Chrome leaves out the real cursor when the mouse rests for two seconds. Choose Smooth there.
- Something does not work as you expect? [Limits and what to try](docs/limits.md) says why and what helps. It is also inside Sharh, from the help page.

## Please note
- Sharh is free and comes as it is, with no guarantee of any kind. See [LICENSE](LICENSE).
- Hidden or blurred text is covered on screen only. It is still in the page. Do not use Sharh to remove information from a document you send to someone.
- You are responsible for what you show. Make sure you may use the page, post or clip, and do not mark it up in a way that changes its meaning.
- Check steps written by an AI before you present them.
- Sharh is an independent project. It is not made by, approved by or connected to X, Google, Anthropic, OpenAI or any site you mark up. Their names belong to them.

## Privacy
No account, no server, no tracking. [Read the privacy policy](https://hossamudin.github.io/sharh/privacy.html).

## Help build it
See [CONTRIBUTING.md](CONTRIBUTING.md). `extension/` is the extension, `store/` has the images and texts for the Chrome Web Store, and `node scripts/package.mjs` builds the zip.

The code is under the [MIT licence](LICENSE). The AI engine in `extension/ai/` has [its own licences](extension/ai/LICENSES.txt). The name, photo and icon are not: see [BRAND.md](BRAND.md).
