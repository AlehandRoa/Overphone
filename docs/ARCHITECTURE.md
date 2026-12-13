# Architecture

Overphone is a Manifest V3 extension with no build step. This document explains how the pieces fit together
and why they are designed this way.

## Overview

```
 Shortcut / toolbar icon
       │
       ▼
 background.js (service worker)
   ├─ loads apps.js and derives the domain lists (+ websites added in Settings → Apps)
   ├─ injects i18n.js + apps.js + home.js + phone.js into the active tab
   ├─ manages declarativeNetRequest session rules
   └─ moves the phone between tabs (release / receive)
       │
       ▼
 Page ── content/phone.js (the phone overlay, inside a closed Shadow DOM; phone.css loads there)
              │
              ▼
          <iframe name="telefon-app…" src="content/shell.html#t=<random>">
              │   MessageChannel (private channel)
              ▼
          shell.js ── <iframe src="https://site…">
                           │
                           ▼
                     content/frame-mobile.js (MAIN world, document_start)
```

## Files

| File | Role |
| --- | --- |
| `manifest.json` | Permissions, shortcut, `frame-mobile.js` loaded into every frame |
| `apps.js` | App list; read by both the service worker and the phone overlay |
| `i18n.js` | Interface strings (`en`, `tr`), `t()`, `data-i18n*` attribute filling, locale helpers |
| `_locales/` | Translated extension name / description / shortcut label |
| `background.js` | Injection, network rules, cookie sharing, tab-to-tab handoff |
| `content/phone.js` | The whole phone UI: gestures, app lifecycle, Control Center, Dynamic Island, recents, Spotlight |
| `content/home.js` | Home Screen parts: wallpapers, widgets, the Settings app |
| `content/phone.css` | Styling; glass effects via `--lg-*`, icon mask via `--squircle` |
| `content/shell.html/.js` | Shell page that isolates the site |
| `content/frame-mobile.js` | Inside sites on the phone: mobile identity, touch emulation, media reporting, fitting |
| `games/` | Offline games bundled with the extension (`apps.js` → `local: true`) |
| `wallpapers/` | Bundled wallpapers (WebP); their average brightness is listed in `home.js` |

## Showing sites on the phone

Most sites block framing with `X-Frame-Options` or CSP `frame-ancestors`. `background.js` removes these headers
with `declarativeNetRequest` **session rules** and swaps the User-Agent for a mobile browser. Apps with
`desktop: true` (WhatsApp Web, Spotify, TikTok) keep a desktop identity and `frame-mobile.js` fits their layout
to the phone; `minWidth` and `zoom` tune the fit.

`frame-mobile.js` is loaded into every frame but only acts in frames whose name starts with `telefon-app`.
It:

1. Makes `navigator.userAgent` and friends look like a mobile browser
2. Hides scrollbars
3. Turns mouse drags into touch gestures (Reels / Shorts scrolling) and wheel ticks into single-video steps
4. Reports loads, in-page navigation and media state to the phone
5. Keeps full-screen requests inside the phone's screen
6. Fits desktop sites to a narrow screen and measures the page's top / bottom edge colors

## Languages

`i18n.js` defines `globalThis.OverphoneI18n`. The phone's static markup carries `data-i18n`,
`data-i18n-title`, `data-i18n-placeholder` and `data-i18n-aria` attributes; dynamic text calls `t("key")`.
The chosen language is stored in the settings (`lang`, default `en`). Changing it calls `setLang()`, which
re-applies the attributes and re-renders the Home Screen, Island, widgets, Settings and Control Center in place.
The bundled games load `i18n.js` too and read the saved language on start.

## Security model

The extension uses powerful permissions, so every rule is kept as narrow as possible:

- **Tab scope:** network rules apply only in tabs where the phone is open; `phone.js` reports its state to
  `background.js`.
- **Domain scope:** rules apply only to **sub-frame** requests for the domains in `apps.js`, the websites the
  user added in Settings → Apps (stored in `chrome.storage.local`; only http(s), exact host name, never a whole
  parent domain such as `co.uk`) and the sign-in sites (`LOGIN_DOMAINS`). Iframes embedded by the page itself
  are never touched.
- **Shell isolation:** an app iframe first opens the extension's `shell.html`. The phone and the shell talk over
  a `MessageChannel` set up with a random `#t=` key in the URL, so the host page can neither read the site's
  messages nor send it commands. (`USE_SHELL = false` at the top of `phone.js` switches back to the old direct
  iframe, for debugging.)
- **Untrusted input:** URLs coming from an iframe are accepted only if they are http(s) or an extension page
  (`safeUrl`); color and cover-art values are validated too.
- **Cookies:** cookies of `shareCookies: true` apps are set to `SameSite=None` only while the phone is on screen
  and restored when it closes.

## State and storage

All state lives in `chrome.storage.local` (keys keep their historical `telefon*` prefix so existing installs
keep their data):

| Key | Contents |
| --- | --- |
| `telefonPosition` | Position of the phone and the mini bubble |
| `telefonHome` | Home Screen / Dock layout |
| `telefonAppBg` | Per-app edge color (for the opening animation) |
| `telefonSettings` | Language, wallpaper, widgets, size, lock screen, glass mode |

## Performance principles

- Drag events are handled at most once per frame (`perFrame`).
- Progress bars are drawn with `transform` instead of `width`.
- Multi-item entrance animations avoid `filter: blur`; only `opacity` and `transform`.
