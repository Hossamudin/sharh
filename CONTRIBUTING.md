# Contributing

Issues and pull requests are welcome, in English or Arabic.

1. Load the `extension` folder from `chrome://extensions` with Developer mode on. There is no build step and there are no dependencies.
2. After a change, press the reload arrow on the Sharh card and reload the page.
3. Run `node --test tests/*.test.mjs` before you open a pull request.

Things to keep:

- Nothing leaves the computer by itself. There is one exception: a guide is sent only when the user presses **Send** in “Send to a webhook”, only to the address the user typed, and only what the window shows. The only download is the AI model, and only when the user asks. No analytics, no remote code, no new permission without a strong reason.
- Every text in the interface exists in English and Arabic (`extension/shared.js`, `extension/welcome.js`, `extension/practice-text.js`, `extension/_locales`).
- Nothing Sharh draws for the person recording, such as tools and counters, may appear in the recording.

## Where things are
| File | What it does |
|---|---|
| `overlay.js` | The toolbar, marks, steps and presenting, on the page itself |
| `guard.js` | Finds and hides private details |
| `always.js` | Starts hiding first on the sites the user chose, or on every site |
| `tabs.*` | The check before recording: which open tabs are covered |
| `ai.*`, `ai/` | The optional AI: `worker.mjs` downloads and runs it, `tags.mjs` turns its answers into covers. The other files there are from other projects, see `ai/LICENSES.txt` |
| `cursor.js` | Cursor looks |
| `select.js` | Choosing a mark in Edit: what is under the pointer, how it stands out, its size |
| `practice.*`, `practice-text.js`, `practice-store.js`, `practice-back.js` | The practice page: the lessons and how each one knows it is done, their words, and a copy of the settings so that nothing changes for your own pages |
| `popup.*`, `icon-back.js`, `cover.js` | The menu on the icon, what the icon and Alt+S do, and hiding on a page without the toolbar |
| `pen.js` | Drawing pens: thick and thin lines, the eraser end, and ignoring a resting hand |
| `quiet.js` | Keeps the mouse, keys and focus on Sharh to itself, so the page's menus stay open |
| `dock.js` | Where the toolbar stands: its four sides, dragging, the small round button, tooltips, and the room left for panels |
| `freeze.js` | The still picture of the page, and where everything was on it |
| `background.js` | Opens Sharh, takes screenshots, moves between pages of a project |
| `library.*`, `store.js` | The Library and its database |
| `stage.*` | X posts, pictures and clips |
| `notes.*` | The second window (N): the tools, private notes and a timer |
| `desk.js` | The page's end of the second window: what it is told, what it may do, and keeping the toolbar off the page |
| `guide-core.js`, `guide-draw.js` | Guides: the text, files and links, and drawing marks on a picture. No page needed, so easy to test |
| `guide-page.js`, `guide-back.js`, `guide.*` | Guides: on the page (taking and recording steps), in the background, and the page where you edit and save them |
| `video.*`, `video-plan.js`, `video-draw.js`, `video-sound.js`, `video-files.js`, `video-worker.js` | A guide as a video: the page where you edit it, what happens when, the pictures, the sound, writing MP4, WebM and GIF, and the work in the background |
| `send-core.js`, `send.*` | Send to a webhook: which addresses are allowed, what goes, what an answer means, and the window with the Send button. `send.js` is the only file that sends anything. The format is in `docs/webhook.md` |
| `limits.*`, `limits-text.js` | What Sharh cannot do and what to try. The words are only in `limits-text.js`. After changing them, run `node scripts/limits.mjs` to write `docs/limits.md` again |
| `shared.js` | Settings, texts in both languages, small helpers |

To add a kind of private detail, add its pattern to `RULES` in `guard.js`, and add examples that should and should not match to `tests/check.test.mjs`. Never use a real key, number or address as an example.
