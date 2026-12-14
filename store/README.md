# Store listing kit

Everything needed to publish Overphone on the Chrome Web Store (and Microsoft Edge Add-ons, which asks
for the same things). Not part of the extension package.

| Dashboard field | Use |
|---|---|
| Package | `Overphone-vX.Y.Z-store.zip` from the [latest release](https://github.com/AlehandRoa/Overphone/releases/latest) (`manifest.json` at the zip's root, as the stores require) |
| Summary under the name | Taken from the extension itself (`extDescription` in `_locales/*/messages.json`), one per language |
| Description | [`listing/en.md`](listing/en.md) (default), plus [`tr`](listing/tr.md), [`de`](listing/de.md), [`es`](listing/es.md) as localized listings |
| Category | Make Chrome Yours → Functionality & UI |
| Language | English (the extension also ships Türkçe, Deutsch, Español) |
| Store icon (128×128) | `images/store-icon-128.png` (96×96 artwork with 16 px transparent padding, as the store guidelines ask) |
| Screenshots (1280×800) | `images/screenshot-1-home.png` … `screenshot-5-library.png`, in this order |
| Small promo tile (440×280) | `images/promo-small-440x280.png` |
| Marquee promo tile (1400×560) | `images/promo-marquee-1400x560.png` (optional) |
| Homepage URL | https://github.com/AlehandRoa/Overphone |
| Support URL | https://github.com/AlehandRoa/Overphone/issues |
| Privacy practices tab | [`privacy-practices.md`](privacy-practices.md) |
| Privacy policy URL | https://github.com/AlehandRoa/Overphone/blob/main/PRIVACY.md |
| Distribution | Public, all regions |

Screenshots are taken from the real extension in Edge (1280×800 page with the caption on the left).
The promo tiles show only Overphone's own apps, no third-party logos.
