# Overphone Privacy Policy

_Last updated: 14 December 2026_

Overphone is a browser extension that shows a virtual phone on top of web pages. This page explains what
data it handles. In short: **Overphone does not collect, send or sell any data. Everything stays in your
browser.**

## What Overphone does not do

- It has no server, no account and no analytics, ads or trackers.
- It doesn't send anything about you, your browsing or your settings to the developer or to third parties.
- It doesn't read or change the pages you visit, except to show the phone on top of them.

## What is stored, and where

Overphone saves the following with the browser's own extension storage (`chrome.storage`), **on your
computer only**:

| Data | Why |
|---|---|
| Settings (wallpaper, widgets, theme, language, size, sounds, glass mode, gestures) | So the phone looks the way you left it |
| A wallpaper image you pick from your computer | Shown as the wallpaper; it never leaves your browser |
| Home Screen layout, added websites and hidden apps | Your app list and order |
| The Note widget's text and the notes in the Notes app | So your notes are still there next time |
| Games in progress, best scores, timers and the stopwatch | So they continue where you left off |
| The phone's position, the minimized bubble's position | So it opens where you left it |
| The last page and edge color of each app | So apps reopen where you were, without flashes |
| The original settings of shared cookies (names and attributes, not shown to anyone) | So they can be put back when the phone closes, even after a browser crash |
| Short-lived state (which tab has the phone, the app being moved to another tab) | Kept in session storage and cleared when the browser closes |

You can remove all of it by uninstalling the extension. **Settings → Backup** writes your settings to a
JSON file on your computer only when you ask it to.

## The websites you open in the phone

Apps in the phone are the real websites (Instagram, YouTube, WhatsApp Web…) loaded in a frame. When you
use them, you talk to those websites directly, under their own privacy policies, exactly as in a normal
tab. Overphone doesn't see your passwords or messages.

To make this work, Overphone uses these permissions:

- **declarativeNetRequest** and **host access to all sites**: removes the headers that stop sites from
  loading in a frame, and sends a mobile browser identity so sites show their phone layout. These rules
  apply only to the phone's own frames, only in tabs where the phone is open.
- **cookies**: while the phone is on screen, lets you stay signed in to the app websites inside the
  frame (their cookies are marked as usable in frames). The original settings are restored when the phone
  closes. Cookies are never read for any other purpose or sent anywhere.
- **scripting** and **activeTab**: adds the phone to the page when you press the shortcut or the
  toolbar button.
- **storage**: saves the settings listed above.

The bundled games and tools (Solitaire, Minesweeper, 2048, Sudoku, Calculator, Notes, Clock) run entirely
inside the extension and don't load anything from the internet.

## Changes

If this policy changes, the new version will be published in this file, with its history visible on
[GitHub](https://github.com/AlehandRoa/Overphone/commits/main/PRIVACY.md).

## Contact

Questions? Open an issue at [github.com/AlehandRoa/Overphone/issues](https://github.com/AlehandRoa/Overphone/issues)
or write to info@sylvia.digital.
