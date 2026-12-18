# Roadmap

Where Overphone came from and where it's going. Have an idea? Open an
[issue](https://github.com/AlehandRoa/Overphone/issues/new/choose).

Status: ✅ done · 🚧 in progress · 📋 planned · 💡 idea

## v0.1 – Foundations ✅
- ✅ Manifest V3 skeleton, open / close with `Alt+Shift+P`
- ✅ Draggable phone that remembers its position
- ✅ Home Screen app grid, apps open in an iframe
- ✅ Frame headers removed and mobile User-Agent set with `declarativeNetRequest`
- ✅ Instagram and YouTube sign-in working inside the iframe

## v0.2 – Phone experience ✅
- ✅ Gesture navigation (home bar, edge back), portrait / landscape rotation
- ✅ Settings: wallpaper, widgets (clock, calendar, battery, note), phone size
- ✅ Dock, squircle icons, power button and mini bubble
- ✅ The phone follows you from tab to tab
- ✅ Desktop sites fitted to the phone (WhatsApp Web, Spotify, TikTok)
- ✅ Control Center, Dynamic Island and "Now Playing" card
- ✅ Recent apps and quick app switching

## v0.3 – Polish ✅
- ✅ App Library, Spotlight search, lock screen
- ✅ Edit mode: drag to reorder, move icons between Dock and grid
- ✅ Bundled games: Solitaire, Minesweeper
- ✅ "Liquid glass" panels and curved-glass mode
- ✅ Shell page (`shell.html`) isolating app messages from the host page
- ✅ Smoothness: one event per frame, transform-based animations
- ✅ One wheel tick = one video in Reels / Shorts / TikTok

## v0.4 – Overphone ✅
- ✅ New name: **Overphone**
- ✅ Interface languages: English (default) and Türkçe, switchable in Settings
- ✅ New original wallpapers
- ✅ Playing video continues from the same second after switching tabs
- ✅ Document Picture-in-Picture: separate always-on-top window that stays over **full-screen** YouTube
- ✅ Full-screen fallback: the phone moves into `document.fullscreenElement` and the open app keeps running
- ✅ Glass mode: the site fades into its own color instead of disappearing in one frame

## v0.5 – Personalization ✅
- ✅ Settings redesigned: main list + sliding pages per section
- ✅ Manage the app list from Settings: add any website, turn built-in apps off (reorder on the Home Screen)
- ✅ Optional interface sounds (tap, lock, unlock), synthesized, off by default
- ✅ Export / import settings (Settings → Backup)
- ✅ Light / dark / automatic theme and accent color (Settings → Appearance)
- ✅ More interface languages: German and Spanish (more welcome as community translations)

## v1.0 – Release ✅
- ✅ Extension icons and store screenshots ([store/](store/))
- ✅ English code comments throughout
- ✅ Privacy policy page ([PRIVACY.md](PRIVACY.md))
- ✅ Chrome Web Store release
- ✅ Automated packaging (release `.zip` from GitHub Actions)
- ✅ New bundled games: 2048, Sudoku
- ✅ New bundled tools: Calculator, Notes, Clock (stopwatch, timer, focus)
- ✅ Timer and focus countdown on the Dynamic Island while it runs (also while using another app)
- ✅ Check Notes, Clock, 2048 and Sudoku inside the phone, including the back gesture in Notes

## v1.1 – Everyday phone 📋
- 📋 Notification center: swipe down from the top-left; unread counts from open tabs (e.g. a "(3)" in
  the tab title) and the Clock app's finished timers
- 📋 Clock: alarms that ring at a set time, even while the phone is closed (`chrome.alarms`)
- 📋 Keyboard control for videos inside the phone: Space = pause / play, ↑ / ↓ = previous / next
  video, M = mute
- 📋 Screenshot button in the Control Center (saves the phone screen as a PNG)
- 📋 Per-app zoom (Settings → Apps), for sites that look too big or too small on the phone
- 📋 Multiple phone "profiles" (work / personal app sets), switchable from the Control Center

## Ideas 💡
- 💡 Investigate Firefox support
- 💡 Weather widget
- 💡 Sync settings between computers (`chrome.storage.sync`)
