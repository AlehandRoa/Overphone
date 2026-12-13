# Contributing to Overphone

Thanks for wanting to help! 🎉

## Ways to contribute

- **Report a bug** with the [bug report template](https://github.com/AlehandRoa/Overphone/issues/new?template=bug_report.md).
  Include your browser and version, which app you were in and the steps to reproduce.
- **Suggest a feature** with the [feature request template](https://github.com/AlehandRoa/Overphone/issues/new?template=feature_request.md).
  For bigger changes, open an issue to discuss first so no work is wasted.
- **Send code** through a pull request (see below).
- **Translate** the interface: add a language to [`i18n.js`](i18n.js) and [`_locales/`](_locales).
- **Improve the docs**: typos and missing explanations are valuable contributions too.

## Development setup

There is no build step: edit the files and reload the extension.

1. Fork and clone the repository:
   ```bash
   git clone https://github.com/<your-username>/Overphone.git
   cd Overphone
   ```
2. `chrome://extensions` (or `edge://extensions`) → **Developer mode** → **Load unpacked** → the project folder.
3. Make your change, press ↻ on the extension card and reload the tab you're testing in.
4. Debugging:
   - Phone overlay (`content/phone.js`): the page's DevTools → Console
   - Service worker (`background.js`): the **service worker** link on the extensions page
   - A site on the phone (`content/frame-mobile.js`): pick the `telefon-app` iframe in the Console's frame selector

Optional syntax checks (Node.js 18+):

```bash
for f in *.js content/*.js games/*.js; do node --check "$f"; done
node -e "JSON.parse(require('fs').readFileSync('manifest.json','utf8'))"
```

## Code guidelines

- **No dependencies:** don't add frameworks, package managers or build tools. Plain HTML / CSS / JavaScript.
- **Formatting:** 2-space indentation, UTF-8, LF line endings (see `.editorconfig`).
- **Language:** write new code comments in English. All user-facing text goes through `i18n.js`
  (`t("key")` or `data-i18n` attributes), with both `en` and `tr` entries.
- **One app list:** new apps are added only in `apps.js`.
- **Security:** never trust data coming from an iframe; validate URLs with `safeUrl`. Don't widen network
  rules beyond the phone's own iframes. Details: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
- **Smoothness:** animate `transform` and `opacity`; run drag handlers at most once per frame.
- **Copyright:** don't add Apple, Rockstar / GTA or other brands' images, icons or wallpapers.
  App logos are only used to identify the corresponding site.

## Commits and pull requests

- Keep each PR focused on a single topic.
- Write short, descriptive commit messages that say what changed:
  `Spotlight: close with Esc`
- In the PR description, explain what and why, and **how to test it**; add a screenshot or short video for UI changes.
- Add user-visible changes to `CHANGELOG.md` under **Unreleased**.

## Code of Conduct

Everyone taking part in this project agrees to follow the [Code of Conduct](CODE_OF_CONDUCT.md).
