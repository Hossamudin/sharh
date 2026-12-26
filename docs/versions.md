# Versions, and how to go back

[بالعربية](versions.ar.md)

Every version is on the [Releases page](https://github.com/Hossamudin/sharh/releases). You can move to an older one and come forward again. Your projects, pages and marks stay.

## Go back to an older version

1. In the Library, press **Back up everything**. The file includes your guides too.
2. Download the older `sharh-….zip` from [Releases](https://github.com/Hossamudin/sharh/releases) and unzip it.
3. Open the folder Chrome loads Sharh from. Not sure which one? In `chrome://extensions`, press **Details** on the Sharh card and look for **Loaded from**.
4. Delete everything inside that folder, then put the older files in it. Keep the folder itself, in the same place.
5. In `chrome://extensions`, press the reload arrow on the Sharh card. The card shows the older number.
6. Reload any page that was already open.

**Do not press Remove on the Sharh card.** That deletes your Library, marks and settings from Chrome.

To come forward again, do the same with the newer zip.

### What changes when you go back

| You had in 3.0.0 | In 2.2.0 or 2.1.0 |
|---|---|
| Projects, pages, pictures, clips and marks | All there |
| Guides and their videos | Not shown, but kept. They are back when you return to 3.0.0 |
| **Hide on every site** | **Not there. New tabs open uncovered**, so press X on each page. 2.2.0 can still hide always on a site you choose. 2.1.0 cannot |
| Names beside an email ("From: …") | Not covered. Use Shift + X |
| Freeze, second-screen tools, a movable toolbar | Not there |
| The AI that finds names | In 2.2.0, not in 2.1.0 |

Older versions do not get fixes.

### If something is missing afterwards

- **Alt + S does nothing:** open `chrome://extensions/shortcuts` and set it again.
- **The Library stays empty or does not open:** put the newer version back and make a backup if you have none. Then press **Remove** on the card, load the older version with **Load unpacked**, and choose **Import a Sharh file** in its Library. Projects and marks come back. Guides stay in the backup file until you use 3.0.0 again.
- **You installed Sharh from the Chrome Web Store:** the store always gives the newest version. Load the older one from a folder instead, as in [Install](../README.md#install-or-update), and turn the store copy off. It is a separate copy, so move your work with a backup.

## What is new

### 3.0.0, 26 December 2026

**While you explain**
- Most page menus stay open while you choose a tool and draw. **J** freezes the page for the ones that close anyway.
- The cursor is your real one, with no delay. The smooth one is still there.
- Move the toolbar to any side, or shrink it to a small button with **O**.
- All tools in a window on your second screen, so the recorded page stays clean.
- It is clear which mark is selected before you move, change or delete it, and the keyboard works too.
- Pen pressure: press harder for a thicker line. Tested with simulated input only.
- A menu on the Sharh icon.

**Privacy**
- Hide on every site, including new tabs and tab names.
- Check before recording: which open tabs are not covered.
- Names written before an email are covered.

**After you explain**
- Guides: your steps, or your clicks, as a folder, PDF, web page, ZIP or article, or copied for an AI.
- Send a guide to your own webhook, with a ready n8n workflow.
- Turn a guide into an MP4, WebM or GIF.

**Learning it**
- A practice page with ten short lessons, and a page about limits and what to try.

### 2.2.0, 25 December 2026

- Optional AI that finds names and addresses inside sentences, on your computer.
- Better automatic hiding, and "Always hide on this site".

This version was finished but first published together with 3.0.0, so that there is a step in between to go back to.

### 2.1.0, 25 December 2026

- The first public version.
