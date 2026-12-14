<div align="center">

![Overphone – the phone that lives in your browser](docs/cover.jpg)

# 📱 Overphone

**A draggable virtual phone that lives on top of your browser.**

Scroll Instagram, YouTube, TikTok, X, WhatsApp Web, Spotify and more in their mobile layout,
without leaving the page you're on.

[![Manifest V3](https://img.shields.io/badge/Manifest-V3-4285F4?logo=googlechrome&logoColor=white)](https://developer.chrome.com/docs/extensions/develop/migrate/what-is-mv3)
[![Chrome](https://img.shields.io/badge/Chrome-supported-34A853?logo=googlechrome&logoColor=white)](#installation)
[![Edge](https://img.shields.io/badge/Edge-supported-0078D7?logo=microsoftedge&logoColor=white)](#installation)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![CI](https://github.com/AlehandRoa/Overphone/actions/workflows/ci.yml/badge.svg)](https://github.com/AlehandRoa/Overphone/actions/workflows/ci.yml)

</div>

---

Overphone is a **Chrome / Edge extension** inspired by the in-game phones of open-world games. Press a
shortcut and a realistic phone slides onto the page; apps open on its screen using each site's mobile version.
No build step, no framework, no `npm` dependencies: plain HTML, CSS and JavaScript.

## Contents

- [Features](#features)
- [Installation](#installation)
- [Usage](#usage)
- [Adding or editing apps](#adding-or-editing-apps)
- [Languages](#languages)
- [Project structure](#project-structure)
- [Permissions and privacy](#permissions-and-privacy)
- [Known limitations](#known-limitations)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)

## Features

**The phone**
- Open / close with `Alt+Shift+P`; drag it anywhere, its position is remembered
- Follows you from tab to tab and resumes the app you were using (a playing video continues from the same second)
- Portrait / landscape rotation (landscape apps rotate it automatically)
- Power button: the phone slides away and leaves a small bubble in the corner

**Interface**
- Home Screen, Dock, squircle icons and a lock screen
- App Library (category folders, search) and Spotlight search (`Ctrl+K`)
- Control Center: media controls, brightness, volume, quick toggles
- Dynamic Island with a "Now Playing" card
- Recent apps (up to 4 apps stay alive in the background)
- Gesture navigation: home bar, edge swipe to go back
- "Liquid glass" panels and an optional **glass mode** (the phone turns to frosted glass when the mouse leaves)
- Edit mode: drag icons to reorder them and move them between the Dock and the grid

**Apps**
- Sites open with a mobile identity (User-Agent); in Reels / Shorts / TikTok one wheel tick = one video
- Desktop sites such as WhatsApp Web and Spotify are fitted to the phone
- Spotify keeps playing in the background
- Offline games bundled with the extension: **Solitaire**, **Minesweeper**, **2048** and **Sudoku**
- Offline tools: **Calculator** (scientific in landscape), **Notes** (checklists, search; the Note widget is
  the pinned note) and **Clock** (stopwatch with laps, timer, focus / pomodoro)

**Settings**
- Original wallpapers (or your own image), widgets (clock, calendar, battery, note)
- Phone size, lock screen, glass mode delay and transparency
- Interface language: **English** (default), **Türkçe**, **Deutsch** or **Español**

## Installation

Overphone isn't on the extension stores yet; load it in developer mode.

1. Get the code: download `Overphone-vX.Y.Z.zip` from the
   [latest release](https://github.com/AlehandRoa/Overphone/releases/latest) and extract it, or clone:
   ```bash
   git clone https://github.com/AlehandRoa/Overphone.git
   ```
   or use **Code → Download ZIP** and extract it.
2. Open the extensions page:
   - Chrome: `chrome://extensions`
   - Edge: `edge://extensions`
3. Turn on **Developer mode**.
4. Click **Load unpacked** and select the project folder (the one that contains `manifest.json`).
5. On any web page press `Alt+Shift+P`, or click the extension's toolbar icon.

> **Updating:** after `git pull`, press ↻ (reload) on the Overphone card on the extensions page and reload
> your open tabs.

**Requirements:** a recent Chromium-based browser (Chrome 116+ / Edge 116+).

## Usage

| Action | How |
| --- | --- |
| Open / close the phone | `Alt+Shift+P` or the toolbar icon |
| Go Home | Swipe the bottom bar up |
| Recent apps | Swipe the bottom bar up and hold |
| Switch between apps | Swipe the bottom bar sideways |
| Back | Swipe right from the left edge |
| Control Center | Pull down from the top edge |
| Spotlight | Pull down on the Home Screen, or `Ctrl+K` |
| App Library | Swipe left on the Home Screen |
| Edit mode | Press and hold an icon on the Home Screen |
| Move the phone | Drag it by its frame |

To change the shortcut, open `chrome://extensions/shortcuts` (`edge://extensions/shortcuts` in Edge).

## Adding or editing apps

**From the phone:** open **Settings → Apps**. Turn an app off to take it off the phone, or add any website
under **Add a website** (name + address, optionally as a desktop site). To reorder, touch and hold the Home
Screen and drag the icons.

**In code:** the built-in app list lives in a single file: [`apps.js`](apps.js). Add an object to the list
and reload the extension:

```js
{
  name: "Wikipedia",
  url: "https://en.m.wikipedia.org/",
  icon: "W",               // text / emoji shown when there is no logo
  color: "#fff",           // icon background (any CSS color or gradient)
  category: "tools",       // App Library folder: social, entertainment, games, tools
  names: { tr: "Vikipedi" } // optional translated labels
},
```

Optional fields: `logo`, `glyph`, `desktop`, `minWidth`, `zoom`, `background`, `shareCookies`,
`landscape`, `local`. Each one is documented at the top of `apps.js`. The first four apps go in the Dock.

## Languages

The interface ships in **English**, **Türkçe**, **Deutsch** and **Español**; switch in **Settings → Language** (the change is instant).
All strings live in [`i18n.js`](i18n.js): to add a language, copy the `en` block, translate the values and add
it to `LANGS` and `LOCALES` (date and time format). The extension's store name and description are in [`_locales/`](_locales).

## Project structure

```
Overphone/
├── manifest.json          # Extension manifest (Manifest V3)
├── apps.js                # App list (the single config file)
├── i18n.js                # Interface translations
├── background.js          # Service worker: injection, network rules, tab-to-tab handoff
├── _locales/              # Store name / description translations
├── content/
│   ├── phone.js           # The phone overlay (UI, gestures, app lifecycle)
│   ├── phone.css          # All of the phone's styling
│   ├── home.js            # Home Screen parts: wallpapers, widgets, Settings
│   ├── frame-mobile.js    # Runs inside sites on the phone (mobile fit, touch, media)
│   └── shell.html/.js     # Shell page that isolates apps from the host page
├── games/                 # Bundled games and tools (Solitaire, Minesweeper, 2048, Sudoku, Calculator, Notes, Clock)
└── wallpapers/            # Bundled wallpapers
```

Architecture details: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Permissions and privacy

Overphone **collects no data and sends nothing to any server.** Settings are stored only in your browser
(`chrome.storage.local`).

| Permission | Why |
| --- | --- |
| `scripting`, `activeTab` | Insert the phone into the active tab |
| `declarativeNetRequest` | Let sites open on the phone's screen by removing `X-Frame-Options` / `frame-ancestors` and setting a mobile User-Agent, **only on the phone's own iframe requests** |
| `cookies` | Keep you signed in inside the phone (only while the phone is on screen) |
| `storage` | Remember position, Home Screen layout and settings |
| `<all_urls>` | Allow the phone to open on any page |

Network rules apply only in tabs where the phone is open, and only to iframe requests for the domains in
`apps.js` and the websites you add in Settings → Apps (their exact host name, never a whole parent domain);
iframes embedded by the page itself are never touched. See the security model in
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#security-model) and [SECURITY.md](SECURITY.md).

## Known limitations

- Some sites may refuse to sign in inside an iframe; signing in on the site's own tab first usually fixes it.
- Showing on top of a **full-screen** YouTube video (Document Picture-in-Picture) is still in progress.
- As sites change their layouts, the mobile fixes in `frame-mobile.js` may need updates.
- Firefox is not supported (Manifest V3 `world: "MAIN"` and DNR differences).

## Roadmap

What's done and what's next: [ROADMAP.md](ROADMAP.md). Release notes: [CHANGELOG.md](CHANGELOG.md).

## Contributing

Bug reports, ideas and pull requests are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) first.
Community guidelines: [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).

## Privacy

Overphone collects nothing and has no server: settings stay in your browser. Details:
[PRIVACY.md](PRIVACY.md).

## License

[MIT](LICENSE)

---

<sub>Overphone is an independent open-source project. It is not affiliated with, endorsed by or sponsored by
Apple, Rockstar Games, Instagram, YouTube, X, TikTok, WhatsApp, Spotify, Google or any other company. App logos
and trademarks belong to their respective owners and are used only to identify the corresponding sites.</sub>
