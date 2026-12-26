# Contributing

Issues and pull requests are welcome, in English or Arabic.

1. Load the `extension` folder from `chrome://extensions` with Developer mode on. There is no build step and there are no dependencies.
2. After a change, press the reload arrow on the Sharh card and reload the page.
3. Run `node --test tests/*.test.mjs` before you open a pull request.

Things to keep:

- Nothing leaves the computer. The only download is the AI model, and only when the user asks. No analytics, no remote code, no new permission without a strong reason.
- Every text in the interface exists in English and Arabic (`extension/shared.js`, `extension/welcome.js`, `extension/_locales`).
- Nothing Sharh draws for the person recording, such as tools and counters, may appear in the recording.

## Where things are
| File | What it does |
|---|---|
| `overlay.js` | The toolbar, marks, steps and presenting, on the page itself |
| `guard.js` | Finds and hides private details |
| `always.js` | Starts hiding first on the sites the user chose |
| `ai.*`, `ai/` | The optional AI: `worker.mjs` downloads and runs it, `tags.mjs` turns its answers into covers. The other files there are from other projects, see `ai/LICENSES.txt` |
| `cursor.js` | Cursor looks |
| `background.js` | Opens Sharh, takes screenshots, moves between pages of a project |
| `library.*`, `store.js` | The Library and its database |
| `stage.*` | X posts, pictures and clips |
| `notes.*` | The private notes window |
| `shared.js` | Settings, texts in both languages, small helpers |

To add a kind of private detail, add its pattern to `RULES` in `guard.js`, and add examples that should and should not match to `tests/check.test.mjs`. Never use a real key, number or address as an example.
