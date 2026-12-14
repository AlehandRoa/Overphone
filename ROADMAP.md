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

## v1.0 – Release 📋
- 📋 Extension icons and store screenshots
- ✅ English code comments throughout
- ✅ Privacy policy page ([PRIVACY.md](PRIVACY.md))
- 📋 Chrome Web Store and Microsoft Edge Add-ons release
- ✅ Automated packaging (release `.zip` from GitHub Actions)
- ✅ New bundled games: 2048, Sudoku
- ✅ New bundled tools: Calculator, Notes, Clock (stopwatch, timer, focus)

## v1.1 – More apps 📋
Tie the bundled apps into the phone, and add a few more (all offline, inside the extension).
- 📋 Timer and focus countdown on the Dynamic Island, like a Live Activity (also while using another app)
- 📋 Spotlight math: type `12*7` to see the result without opening Calculator
- 📋 World Clock tab in Clock (pick cities), plus a world clock widget
- 📋 Unit converter (length, weight, temperature, …; currencies with a rate you enter)
- 📋 Screen light in Control Center (turns the screen white, like a flashlight)
- 📋 Quick clip: save selected text from the page as a note, open links in a phone app
- 📋 Snake: swipe to turn, wider field in landscape
- 📋 Word game (original name): a daily puzzle with English and Turkish word lists
- 📋 Memory: match pairs of app icons
- 📋 One-tap arcade game with original artwork, played in landscape

## Ideas 💡
- 💡 Notification center (unread counts from open tabs)
- 💡 Investigate Firefox support
- 💡 Multiple phone "profiles" (work / personal app sets)
