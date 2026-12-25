# Sharh for desktop: product requirements

Draft 1, 25 December 2026. Owner: Hossamudin Hassan. Status: for discussion, nothing is built.

## Summary

Sharh for Chrome marks up a web page and plays the marks back one key at a time while you record. This document proposes the same thing for **any app**: one app for Windows and one for Mac.

Three conclusions shape the plan:

1. **Marking up any app is achievable on both systems.** Focus, highlight, zoom, arrows, steps, cursors and notes can all be drawn in a clear layer over the screen.
2. **Automatic hiding cannot be fully safe as a layer.** In Chrome, the page itself paints the cover, so it moves with the text. On a desktop the cover sits on top of somebody else's window, so when that window scrolls, private text can show for a moment. The safe way is for viewers to see a slightly delayed picture that Sharh has already checked. This document calls it the **safe view**.
3. **Start with two small prototypes, then build Windows first.** Windows lets an app keep its own toolbar out of recordings. Current macOS does not do this reliably.

## The problem

People who explain things on video do not stay in the browser. They show a code editor, a terminal, a spreadsheet, a design tool, a PDF or a settings window. Today they switch between a drawing tool, a zoom tool and a video editor, then check every frame for a visible email or key.

### Who it is for

| Person | What they need |
|---|---|
| Creator who records explanations (first) | Prepare the steps, record in one take, edit less |
| Teacher or trainer, live | Draw attention quickly, without showing private data |
| Developer or support person sharing a screen | Keep keys, customer names and numbers off the call |

## Goals

1. Prepare steps on any window, then present them with one key.
2. Keep private details out of a recording or call, and be honest about what is not covered.
3. Feel the same as the Chrome extension: same keys, same look, English and Arabic.
4. Keep everything on the computer. No account and no tracking.

### Not in the first version

- A full video editor
- Phones, tablets and Linux
- Team accounts or cloud storage
- Removing information from documents. Sharh covers what is on screen only
- Replacing the Chrome extension, which stays better inside web pages

## What exists today

Based on each maker's own pages in December 2026. We have not tested these products.

| Product | System | Price shown | Strong at | Not mentioned |
|---|---|---|---|---|
| [ZoomIt](https://learn.microsoft.com/en-us/sysinternals/downloads/zoomit) | Windows | None shown | Zoom, drawing, blur pen, recording | Saved steps, notes, automatic hiding |
| [Presentify](https://presentifyapp.com) | Mac | "Pay once"; amount not checked | Drawing, spotlight, zoom | Saved steps, notes, automatic hiding |
| [DemoPro](https://demoproapp.com) | Mac | $3.99 | Quick drawing, cursor styles | Zoom, saved steps, automatic hiding |
| [Epic Pen](https://epicpen.com) | Both | Free, plus paid Pro | Drawing | Zoom, saved steps, automatic hiding |
| [Screen Studio](https://www.screen.studio) | Mac | From $9 a month, billed yearly | Automatic zoom after recording | Live markup, automatic hiding |
| [PixelHush](https://pixelhush.dev) | Mac, plus Chrome and code editors | Free; Pro $5 a month or $99 once | Hiding keys and personal data in supported apps | Drawing, zoom, steps |
| [ScreenSafe](https://github.com/xersbtt/ScreenSafe) | Both | Open source | Hiding data in a finished recording | Live use |

**The gap:** we found no product that joins prepared steps, private notes and automatic hiding across apps. Drawing alone is crowded. Steps and hiding are the reasons to build this.

## How it works for the user

1. Open any app and press the Sharh shortcut. A small toolbar appears.
2. Point at something. Sharh outlines the button, row, paragraph or panel under the pointer. Click to focus, highlight, hide or zoom to it, or drag an area by hand.
3. Reorder the steps and write a private note for each.
4. Press Present. One key moves to the next step. Notes and a timer stay on the second screen.
5. For anything sensitive, turn on hiding and choose **safe view**. Record or share the safe view, not the whole screen.

## Requirements

**Must** is needed for the first public version. **Should** follows soon after. **Later** is not planned yet.

### Marking and presenting

| # | Requirement | Priority |
|---|---|---|
| M1 | Draw over any normal or full-screen window: focus, highlight, box, arrow, freehand, label | Must |
| M2 | Undo, redo, edit, delete one mark, clear all with undo | Must |
| M3 | Prepare steps and play them with a key or a clicker | Must |
| M4 | Select what is under the pointer, using the system's accessibility information. Fall back to a hand-drawn area | Must |
| M5 | Marks follow their window when it moves or changes size | Must |
| M6 | Zoom to a step, and free zoom at the pointer | Must |
| M7 | Cursor looks: large arrow, halo, laser, spotlight, reading line | Must |
| M8 | Right-to-left interface, Arabic labels, correct behaviour on several screens with different scaling | Must |
| M9 | Marks follow text when the content scrolls, where the app gives text positions | Should |
| M10 | Private notes and timer on another screen | Must |
| M11 | Save projects, and open `.sharh` files made in Chrome for pictures and clips | Should |
| M12 | Steps suggested by any AI, by copy and paste as in Chrome | Later |

### Hiding private details

| # | Requirement | Priority |
|---|---|---|
| H1 | Find emails, phone numbers, card, bank and ID numbers, keys and the user's own words, with the same rules as the extension | Must |
| H2 | Read text through accessibility first, then by reading the picture (OCR) | Must |
| H3 | **Safe view:** show and record only pictures that have been checked | Must |
| H4 | When a picture cannot be checked in time, cover the changed area until it can | Must |
| H5 | Choose apps or windows that are always fully covered, such as a password manager or chat | Must |
| H6 | Show clearly, off camera, whether hiding is on, paused or failing | Must |
| H7 | On camera, one key turns hiding on. Turning it off needs a second confirmation | Must |
| H8 | Cover notifications while presenting, or guide the user to turn on Do Not Disturb | Should |
| H9 | Check a finished video for private details | Later |

### Recording and sharing

| # | Requirement | Priority |
|---|---|---|
| R1 | Work with OBS, Zoom, Teams, Meet and Loom | Must |
| R2 | Sharh's toolbar and notes never appear in the safe view | Must |
| R3 | Record the safe view to a video file, with microphone | Should |
| R4 | Offer the safe view as a camera in call apps | Later |
| R5 | Vertical 9:16 frame for Shorts | Later |

## Two ways to show it

| | Quick layer | Safe view |
|---|---|---|
| How | A clear window on top of everything | Sharh captures the screen, checks it, adds covers and marks, then shows the result in its own window |
| Delay | None | A short one, to be measured. The target is under 300 ms |
| Private text can flash | Yes, when content moves | Not for text Sharh recognises, because unchecked areas stay covered |
| Best for | Ordinary explaining | Recordings and calls with sensitive content |
| Weak point | Not safe for secrets | Easiest with a second screen, uses more power, and sound must match the delay |

Safe view still depends on recognising the text. It can miss unusual formats, handwriting or very small text. The app must say so, and must never use the word "guaranteed".

## What each system allows

| Need | Windows | Mac |
|---|---|---|
| Keep our toolbar out of other recorders | Yes, from [Windows 10 version 2004](https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-setwindowdisplayaffinity). Microsoft does not present it as strict protection | Not reliably. Developers report the old setting [no longer works from macOS 15](https://developer.apple.com/forums/thread/792152), and Apple's engineer says there is no public way to prevent capture. Our own safe view [can leave our windows out](https://developer.apple.com/documentation/screencapturekit/sccontentfilter) |
| Find the text under the pointer | [UI Automation](https://learn.microsoft.com/en-us/windows/win32/api/uiautomationclient/nn-uiautomationclient-iuiautomationtextpattern) gives text and its position in apps that support it. Chromium browsers have [native support since version 138](https://developer.chrome.com/blog/windows-uia-support-update) | The Accessibility API, with the user's permission. Electron apps may need it [switched on per app](https://www.electronjs.org/docs/latest/tutorial/accessibility) |
| Permission prompts | To confirm in the prototype | Accessibility and Screen Recording. macOS [asks again from time to time](https://www.macrumors.com/2024/10/07/apple-screen-recording-popup-update/), with no permanent approval for ordinary apps |
| Read text in pictures | Built-in OCR. On one Windows 11 PC, two 1280×800 pictures took about 35 ms each. Arabic was available there, but depends on installed languages. The newer Windows AI reader [needs an NPU](https://learn.microsoft.com/en-us/windows/ai/apis/text-recognition) | Built-in Vision text recognition. Arabic, speed and accuracy must be checked on a real Mac |
| Official store | Microsoft Store. [Registration is free](https://learn.microsoft.com/en-us/windows/apps/publish/partner-center/open-a-developer-account) | Uncertain for the full app. Apple lists "use of accessibility APIs in assistive apps" among the things [its App Store sandbox forbids](https://developer.apple.com/documentation/security/protecting-user-data-with-app-sandbox). Plan for a direct download |
| Signing cost | Microsoft's signing service accepts individual developers [only in the US and Canada](https://learn.microsoft.com/en-us/azure/artifact-signing/quickstart), and organisations in a listed set of countries that does not include Egypt or the UAE. The Store is the simpler route | [99 USD a year](https://developer.apple.com/programs/whats-included/) |

## Technical approach

**Recommendation: two native apps that share their rules and design, not their code.**

| Option | For | Against |
|---|---|---|
| **Native on each** (Swift on Mac, C# on Windows) | Direct access to capture, accessibility and graphics, where all the difficulty is | Two codebases to maintain |
| One codebase (Tauri or Electron) | Faster start, and the extension's interface could be reused | The hard parts need native code on each system anyway |

Shared between the extension and both apps:

- **Detection rules** as one data file, with the same examples that must and must not match. Today these are in `extension/guard.js` and `tests/check.test.mjs`
- The project file format, keyboard shortcuts, colours, icons and all texts in both languages

The parts of each app:

1. **Layer:** clear, always-on-top windows, one for each screen, that let clicks through while presenting
2. **Finder:** what is under the pointer, and where text is
3. **Checker:** reads text, applies the rules, returns areas to cover
4. **Safe view:** captures, waits for the checker, draws covers and marks, shows or records
5. **Steps, notes and Library**

**How marks stay attached.** First by window and relative position. Then by the text or control they were placed on. If neither can be found again, the step is skipped and the user is told, as in the extension.

## Privacy and security

- Captured pictures stay in memory and are thrown away, unless the user records.
- Found details are never saved or logged, including in crash reports.
- No network access is needed. Update checks can be turned off.
- Password boxes are always covered when hiding is on.
- The app asks for each permission when it is first needed, and says why.
- The code is open, so these claims can be checked.

## Plan

Each stage has a test to pass before the next one starts.

| Stage | What is built | Move on when |
|---|---|---|
| **0. Prototypes** | (a) Safe view, on Windows: capture, check, cover, show. (b) Selecting things under the pointer in 10 common apps, on both systems | (a) A scrolling page of test emails and keys never shows one in the output, frame by frame, with a delay under 300 ms at 1080p. (b) A useful selection in at least 7 of 10 apps |
| **1. Windows, private test** | Marks, steps, cursors, zoom, notes, quick layer and safe view | 10 creators each record a real video. At least 6 use it again without being asked |
| **2. Windows, public** | Setup guide, Library, recording, Microsoft Store | No open problem that shows private data in the safe view |
| **3. Mac** | The same product, using what stage 1 taught us | The stage 1 test, on Mac |
| **4. Both** | Camera output, vertical frame, checking finished videos | Decided from what people ask for |

If prototype (a) fails, build the presenter without automatic hiding, and promise only manual covers. If (b) fails, rely on hand-drawn areas.

**Apps for prototype (b):** Chrome, VS Code, a terminal, Excel, Word, PowerPoint, Figma, Slack, a PDF reader and system settings.

## How we will know it works

There is no tracking, so results come from tests, interviews and public store numbers.

- A new user makes and presents three steps within five minutes, without help
- No recognised test item appears in any frame of the safe view, over a fixed set of recordings
- Drawing and presenting stay smooth at 60 frames a second on a mid-range laptop
- Creators say they skip a tool or an editing step they needed before

## Risks

| Risk | What we do |
|---|---|
| Someone trusts hiding too much and shows a real key | Safe view covers what is unchecked, clear limits in the app, a "watch before you publish" reminder |
| People record the whole screen, not the safe view | Setup guide for each recorder, and a warning on screen while hiding is on |
| Safe view is awkward with one screen | Test built-in recording early. It may need to move to Must |
| Capture and OCR drain the battery | Check only areas that changed. Measure in stage 0 |
| A system update breaks capture | Keep each part small, test on beta versions |
| Two apps are too much for one person | Finish Windows before starting Mac. Keep the extension as the main product until then |
| Protected video appears black in captures | Say so. Do not work around it |

## Decisions needed

| # | Question | Recommendation |
|---|---|---|
| 1 | Which system first? | **Windows.** It keeps the toolbar out of recordings, its store is free to join, and it can be tested on the current computer. Choose Mac first if most of your audience uses one |
| 2 | Do we have a Mac to build and test on? | Needed for prototype (b) and stage 3 |
| 3 | Free or paid? | Free and open source for stage 1. Decide later whether ready-made, signed downloads or extra features are paid. Under the MIT licence, others may sell their own version |
| 4 | Same MIT licence? | Yes, unless you plan to sell the desktop app. If so, choose the licence before publishing any code |
| 5 | One repository or several? | A new one for desktop, with the detection rules shared from here |
| 6 | What if safe view is good but slow? | Use it for recordings, where a delay does not matter, and keep live calls for later |

## Still to check

- Permission prompts and capture borders on Windows 10 and 11, and behaviour over apps run as administrator
- Arabic text recognition on both systems, for accuracy as well as availability
- Whether OBS, Zoom, Teams, Meet and Loom each respect the Windows setting that hides our toolbar
- Prices and features in the table above, by using the products
- Country and account rules for the Microsoft Store and Apple's programme
