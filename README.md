<img src="store/icon-128.png" alt="" width="72">

# Sharh (شرح)

**[اقرأ هذا بالعربية](README.ar.md)**

A free Chrome extension for explaining web pages on video. Mark up the real page, then press one key for each step while you record. Works in Chrome, Edge, Brave and other Chromium browsers on Windows, Mac, Linux and Chromebook. Phones cannot run it.

![A paragraph in focus while the rest of the page is blurred](store/screenshot-1.png)

Made by [Hossamudin Hassan](https://www.youtube.com/@ePreneurs).

## Install or update
1. Download `sharh-….zip` from [Releases](https://github.com/Hossamudin/sharh/releases) and unzip it into a folder you will keep.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. New: click **Load unpacked** and choose the folder. Updating: replace the files in that folder, then press the reload arrow on the Sharh card.
4. Reload any page that was already open.

## On any page: Alt+S
| Key | What it does |
|---|---|
| F / H / B / Z | Focus, highlight, hide and reveal, zoom |
| R / A / P / T | Box, arrow, freehand, label |
| E | Edit: click a mark to move, resize, recolour or remove it. Double-click a label to change its words |
| V | Use the page normally |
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
| S / N | Steps / your private notes window |
| Ctrl+Z / Ctrl+Y | Undo / redo. It still works after you close and reopen Sharh on the page |
| Delete / Shift+Delete | Remove one mark / clear the page. Both can be undone |
| M / Esc | Hide the toolbar / step back out |
| Enter | Present |

## While presenting
→ or Space or a clicker: next. ←: back. **1 to 8**: cursor. **C**: next cursor. **D**: quick ink. **K**: play or pause a video. **G**: screenshot. **X**: hide private details. **Esc**: stop.

The step count is on the Sharh icon, outside the page, so record only the page area.

## Hiding private details
Press **X**. Sharh covers emails, phone numbers, card, bank and ID numbers, password boxes and API keys, in English and Arabic digits. It also covers names, addresses and birthdays where the page labels them, such as a "Name" column or "Address: …". It keeps covering new text as the page changes and as you type, so it also works live. Everything is found on your computer, and nothing is sent.

- **Hide a word everywhere:** select it or point at it, then press **Shift + X**. Do the same on something covered by mistake to show it. While presenting, Shift + X only hides.
- **Always hide on this site:** a site you choose opens with private details already covered, even before you open Sharh. Chrome asks you to allow that site.

### Optional: smart finding with AI
Names and addresses inside ordinary sentences need AI. Open the X panel and press **Download the AI**. It downloads about 180 MB once from Hugging Face, then works offline, on your computer. Pages are never sent. You can remove it from the same panel.

- Turn on **Cover new text until it is checked** for live work. New text stays covered for the moment the AI needs to read it.
- With a graphics card, a new line takes a few hundredths of a second. Without one, the first names can take a few seconds, and a very long page more than a minute.
- It needs Chrome 137 or later. Everything else works without it.
- The model is [decima-pii](https://huggingface.co/amyrmahdy/decima-pii) by amyrmahdy, under the Apache 2.0 licence.

It cannot:
- read text inside pictures, videos or embedded frames
- cover the address bar, other tabs or other apps
- find every name, with or without the AI
- know that a word is private before it looks private. An email you type shows until you reach the @

It can miss things. **Watch your recording before you publish it.** If a password or key was shown, change it.

## Steps from any AI
Press **I**, copy the request, and paste it into the AI you use. Paste its answer back and Sharh places the steps on the page. The request contains the page's text with the private details it recognises removed, so read it before you paste it anywhere.

## The Library: Alt+Shift+S
Projects hold web pages, X posts, pictures and clips in the order you want. **Present project** goes through all of them, and → carries on from one page to the next. Every page you mark is also kept under "Not in a project". Export a project to move it to another computer or share it.

The first time you open saved pages, Chrome asks to allow those sites. That is what lets your marks appear by themselves.

## Good to know
- A page has one set of marks, even if it is in two projects.
- **Pictures**, in the Steps panel, saves one image for each step, ready for a carousel or slides.
- Write your name in Settings to show it in the corner while presenting.
- Over an X post with a special cursor on, click once to reach the post, then click play.
- PDFs, and pages Chrome does not let extensions touch, are added to the Stage as a picture.
- When a plain video is fullscreen, Chrome blocks drawing on it. Use Focus instead.
- If you see two cursors in a recording, turn off cursor capture in your recorder.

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
