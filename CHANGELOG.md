# Changelog

All notable changes to this project are documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.0.0] - 2026-12-14

### Added
- Press and hold a playing video (Reels, Shorts, X, TikTok) to watch it at 2x; let go to return to
  normal speed. A "2x" badge shows while holding, and letting go doesn't pause the video. A short
  tap still pauses / plays. Right click on a video pauses / plays it (on Instagram a tap
  mutes, so this is how to stop a Reel)
- Calculator: phone-style keys with operator precedence, digit grouping and keyboard input; turn the
  phone to landscape for scientific keys (sin, cos, tan in degrees, ln, log, powers, roots, x!)
- Notes: a list of notes with search and highlighted matches, slide-in editor, checklist lines (☐ / ☑,
  tap to tick, Enter continues the list). The Home Screen's Note widget is the pinned note. Notes are
  included in backups
- Clock: stopwatch with laps (best green, worst red), timer with steppers and quick presets (ring,
  end time, chime and alert), and Focus (pomodoro: 25 min work, 5 min breaks, 15 min after every 4th).
  Times keep running when the app is closed
- 2048: swipe or arrow keys, sliding and merging animations, score and best score, one step of undo,
  "keep going" after 2048; the game in progress is saved
- Sudoku: puzzles generated on the spot with a single solution (easy, medium, hard), notes mode,
  highlighted row / column / box and matching numbers, mistakes counter, hints, undo, keyboard play,
  side-by-side layout in landscape; the game in progress is saved
- Privacy policy (`PRIVACY.md`): what is stored locally and why each permission is needed
- Store listing kit (`store/`): screenshots, promo tiles, descriptions in four languages and the
  answers for the store's privacy tab
- Dynamic Island countdown: a running timer or focus session shows on the Island (orange, green during
  a break) while another app is open or the Clock app is closed; tap it to open Clock. When time runs
  out and Clock isn't open, the phone finishes the step itself, chimes and shows a short note

### Changed
- Code comments are now in English throughout
- Pushing a version tag builds the installable zip and attaches it to the GitHub release
  (`.github/workflows/release.yml`), plus a `-store.zip` with `manifest.json` at its root for the
  extension stores

## [0.5.0] - 2026-12-14

### Added
- German (Deutsch) and Spanish (Español) interface, store description and date / time formats
- Settings → Appearance: dark, light or automatic theme (follows the computer) for Settings, and an
  accent color (7 choices) used across the phone
- Settings → Backup: export settings, Home Screen layout, added websites, note and wallpaper to a JSON
  file, and import them again (each value is checked; unknown keys are ignored)
- Optional interface sounds (Settings → Sounds, off by default): a tap when an app opens, a lock sound
  for the power button / lock, a soft tone on unlock. Synthesized with Web Audio, no sound files
- Settings redesigned like a phone: a short main list (with the current value on each row) and a page
  per section that slides in from the right; "‹ Settings" or the back gesture returns
- Settings → Apps: add any website as an app (name, address, optional desktop site) and turn built-in apps
  off, without editing `apps.js`. Added sites get the same per-tab network rules as built-in apps, limited
  to their exact host name

### Changed
- Dates on the Home Screen and lock screen capitalize only the first letter ("Lunes, 14 de diciembre")
- The default accent color is now blue (was green); the charging battery stays green
- Glass mode (transparency 60%+): the open site no longer disappears in one frame; it fades into its
  own background color first, then the screen fades into glass

### Fixed
- Home Screen icons that don't fit (for example with every widget on) no longer slide under the Search
  pill and Dock: they move to a second (third, …) Home Screen page. Swipe between pages, with page dots
  under the Search pill; the App Library stays after the last page. In edit mode, hold a dragged icon at
  the left or right edge to move it to another page

## [0.4.1] - 2026-12-14

### Fixed
- When a page video goes full screen, the phone moves into it without reloading: the app open in the
  phone (video, music, game) keeps running instead of starting over (uses `Element.moveBefore`,
  falls back to the old behavior in older browsers)

## [0.4.0] - 2026-12-14

### Added
- New name: **Overphone**
- Interface languages: English (default) and Türkçe, switchable live in Settings → Language (`i18n.js`)
- Translated store name and description (`_locales/`)
- New original wallpapers bundled as images (`wallpapers/`)
- Playing video continues from the same second when the phone moves to another tab
- Open-source docs: README, LICENSE (MIT), ROADMAP, CONTRIBUTING, SECURITY, Code of Conduct
- Architecture doc (`docs/ARCHITECTURE.md`), GitHub issue / PR templates and CI checks
- Cover image (`docs/cover.jpg`) shown at the top of the README
- Extension icon (`icons/`, 16–128 px; simplified phone shape at toolbar sizes)
- `home: false` option in `apps.js`: the app starts in the App Library only

### Changed
- App categories in `apps.js` are now keys (`social`, `entertainment`, `games`, `tools`); app names can be
  translated with `names`
- The clock shows no AM/PM, like a phone's status bar
- Old wallpaper choices move to the closest new wallpaper automatically
- Landscape works like a real phone: the Dynamic Island moves to the side the top edge turned to
  (also while a video plays) and the side and power buttons follow the rotation

### Removed
- 101 Okey app

### Fixed
- Full-screen video inside the phone (YouTube, X) fills the landscape screen
- Separate window (PiP) button: the phone no longer ends up outside the window
- Full screen on X: the video no longer stays in the middle of the feed, and the phone doesn't rotate

## [0.3.0]

### Added
- App Library, Spotlight search and lock screen
- Edit mode: drag icons to reorder and move them between the Dock and the grid
- Bundled games: Solitaire and Minesweeper
- "Liquid glass" panels and curved-glass mode
- Shell page: app messages are isolated through a private `MessageChannel`
- One wheel tick = one video in Reels / Shorts / TikTok

### Changed
- TikTok opens straight into the video feed
- No more white flashes during transitions; recent-app cards grow and shrink without jumping
- Scrolling on X's home feed no longer snaps to posts

## [0.2.0]

### Added
- Gesture navigation, rotation, Settings, widgets, Dock
- Control Center, Dynamic Island, "Now Playing" card
- Recent apps and quick switching
- The phone follows you from tab to tab
- Desktop identity and fitting for WhatsApp Web, Spotify and TikTok

## [0.1.0]

### Added
- First version: shortcut-toggled, draggable phone; Home Screen and iframe apps
- Frame headers removed and mobile User-Agent
