// Overphone – app list.
// Add, remove or reorder the apps on the Home Screen here, then reload the extension
// (chrome://extensions or edge://extensions → ↻).
//
//   name  : label under the icon (also the app's id: keep it stable)
//   names (optional): translated labels, e.g. { tr: "Mayın Tarlası" }
//   url   : address opened on the phone
//   logo  : icon artwork (SVG, viewBox 0 0 24 24, fills the icon edge to edge). Falls back to icon.
//   icon  : short text or emoji shown when there is no logo
//   color : icon background (any CSS color or gradient)
//   shareCookies (optional): true sends the site's cookies inside other sites too (only while the
//           phone is on screen). Enable it for apps that only work in their own tab (e.g. X).
//   desktop (optional): true opens the site with a desktop browser identity instead of a mobile one
//           (for sites that reject mobile browsers, e.g. WhatsApp Web).
//   minWidth (optional): narrowest width (px) the site looks right at. If the screen is narrower the
//           site is drawn at this width and scaled down. Skipped when frame-mobile.js can fit the site.
//   zoom (optional): how small to draw the site once fitted (e.g. 0.78 = 78%), so desktop sites
//           don't look oversized on the phone (e.g. Spotify).
//   background (optional): true keeps the app running after you leave it (e.g. music on Spotify);
//           control it from the Dynamic Island, reopening resumes where you left off.
//   glyph (optional): single-color icon (SVG, currentColor) drawn white on Control Center glass.
//   category (optional): App Library folder: social, entertainment, games, tools
//           (translated in i18n.js → cat.*). Defaults to "other".
//   landscape (optional): true rotates the phone to landscape when the app opens and back when
//           you return Home (e.g. games played sideways).
//   local (optional): true for pages bundled with the extension (games/).
//   home (optional): false keeps the app off the Home Screen by default (App Library only);
//           the user can still add it with a long press in the App Library.
//
// The first four apps sit in the Dock, the rest on the Home Screen.

// This file runs again every time the phone is opened: no top-level const/let.
globalThis.TELEFON_APPS = (() => {
const TIKTOK_NOTE =
  "M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5 2.6 2.6 0 0 1-2.6-2.6 " +
  "2.6 2.6 0 0 1 3.37-2.48V9.66a5.7 5.7 0 0 0-.77-.05A5.68 5.68 0 0 0 4.18 15.3 5.68 5.68 0 0 0 " +
  "9.86 21a5.68 5.68 0 0 0 5.68-5.69V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3a4.27 4.27 0 0 1-3.24-1.48z";

return [
  {
    name: "Instagram",
    glyph: '<svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9"><rect x="4" y="4" width="16" height="16" rx="4.8"/><circle cx="12" cy="12" r="3.8"/><circle cx="16.9" cy="7.1" r=".6" fill="currentColor" stroke="none"/></svg>',
    category: "social",
    url: "https://www.instagram.com/",
    icon: "IG",
    color:
      "radial-gradient(circle at 30% 107%, #fdf497 0%, #fdf497 5%, #fd5949 45%, #d6249f 60%, #285aeb 90%)",
    logo:
      '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.7">' +
      '<rect x="5" y="5" width="14" height="14" rx="4.2"/><circle cx="12" cy="12" r="3.3"/>' +
      '<circle cx="16.1" cy="7.9" r=".55" fill="#fff" stroke="none"/></svg>',
  },
  {
    name: "YouTube",
    glyph: '<svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7"><rect x="3.2" y="6" width="17.6" height="12" rx="3.6"/><path d="M10.4 9.6v4.8l4-2.4z" fill="currentColor" stroke-width="1"/></svg>',
    category: "entertainment",
    url: "https://m.youtube.com/",
    icon: "▶",
    color: "#fff",
    logo:
      '<svg viewBox="0 0 24 24"><rect x="4" y="7" width="16" height="11" rx="3.4" fill="#f00"/>' +
      '<path d="M10.4 9.9v5.2l4.4-2.6z" fill="#fff"/></svg>',
  },
  {
    name: "X",
    glyph: '<svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6"><path d="M5 4.8h3.6l10.4 14.4h-3.6zM18.6 4.8l-5.7 6.4M5.4 19.2l5.7-6.4"/></svg>',
    category: "social",
    url: "https://x.com/",
    icon: "𝕏",
    color: "#000",
    shareCookies: true,
    logo:
      '<svg viewBox="0 0 24 24"><path fill="#fff" transform="translate(6.6 6.6) scale(.45)" ' +
      'd="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594' +
      'l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z"/></svg>',
  },
  {
    name: "TikTok",
    glyph: '<svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="M13.6 4.2v10.6a3.4 3.4 0 1 1-3.4-3.4M13.6 4.2c.4 2.6 2.1 4.2 4.7 4.4"/></svg>',
    category: "entertainment",
    // The home page sends a signed-out user to the Explore grid: open the feed directly
    url: "https://www.tiktok.com/foryou",
    icon: "♪",
    color: "#000",
    // The mobile site locks the feed with an "Open the app" dialog after a few videos:
    // the desktop site opens, and frame-mobile.js stretches it over the phone screen.
    desktop: true,
    logo:
      '<svg viewBox="0 0 24 24"><g transform="translate(2.4 2.4) scale(.8)">' +
      `<path d="${TIKTOK_NOTE}" fill="#25f4ee" transform="translate(-.6 -.6)"/>` +
      `<path d="${TIKTOK_NOTE}" fill="#fe2c55" transform="translate(.6 .6)"/>` +
      `<path d="${TIKTOK_NOTE}" fill="#fff"/></g></svg>`,
  },
  {
    name: "WhatsApp",
    glyph: '<svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" d="M12 3.8a8.2 8.2 0 0 0-7.05 12.4L3.8 20.2l4.1-1.08A8.2 8.2 0 1 0 12 3.8z"/><path fill="currentColor" d="M9.6 8.4c-.18-.4-.37-.4-.54-.41h-.46a.9.9 0 0 0-.64.3 2.7 2.7 0 0 0-.84 2c0 1.18.86 2.32.98 2.48.12.16 1.66 2.66 4.1 3.62 2.03.8 2.44.64 2.88.6.44-.04 1.42-.58 1.62-1.14.2-.56.2-1.04.14-1.14-.06-.1-.22-.16-.46-.28-.24-.12-1.42-.7-1.64-.78-.22-.08-.38-.12-.54.12-.16.24-.62.78-.76.94-.14.16-.28.18-.52.06-.24-.12-1.01-.37-1.93-1.19-.71-.64-1.2-1.42-1.33-1.66-.14-.24-.02-.37.1-.49.11-.11.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.53-1.3-.74-1.78z"/></svg>',
    category: "social",
    url: "https://web.whatsapp.com/",
    icon: "W",
    color: "linear-gradient(180deg, #5ff777, #12b83a)",
    // There is only a desktop site. frame-mobile.js turns it into a single column (list / chat);
    // that can't be done on the sign-in (QR) screen, so it is drawn 760px wide and scaled down.
    desktop: true,
    minWidth: 760,
    logo:
      '<svg viewBox="0 0 24 24"><path fill="#fff" d="M12 4.6a7.4 7.4 0 0 0-6.36 11.2L4.6 19.4l3.7-.97A7.4 7.4 0 1 0 12 4.6z"/>' +
      '<path fill="#1fbf47" d="M9.6 8.4c-.18-.4-.37-.4-.54-.41h-.46a.9.9 0 0 0-.64.3 2.7 2.7 0 0 0-.84 2c0 1.18.86 2.32.98 ' +
      '2.48.12.16 1.66 2.66 4.1 3.62 2.03.8 2.44.64 2.88.6.44-.04 1.42-.58 1.62-1.14.2-.56.2-1.04.14-1.14-.06-.1-.22-.16-.46-.28' +
      '-.24-.12-1.42-.7-1.64-.78-.22-.08-.38-.12-.54.12-.16.24-.62.78-.76.94-.14.16-.28.18-.52.06-.24-.12-1.01-.37-1.93-1.19' +
      '-.71-.64-1.2-1.42-1.33-1.66-.14-.24-.02-.37.1-.49.11-.11.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12' +
      '-.53-1.3-.74-1.78z"/></svg>',
  },
  {
    name: "Spotify",
    glyph: '<svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><path d="M7.2 9.4c3.3-1 7.1-.7 10 1M7.8 12.5c2.7-.8 5.8-.5 8.2.9M8.4 15.4c2.2-.6 4.4-.4 6.3.7"/></svg>',
    category: "entertainment",
    url: "https://open.spotify.com/",
    icon: "♫",
    color: "#121212",
    // The mobile site doesn't play music, it points to the app: the desktop web player opens.
    // frame-mobile.js fits its layout to the phone screen (the library is behind the top-left button).
    // Keeps playing after it is closed; controlled from the Island and Control Center.
    desktop: true,
    minWidth: 620,
    zoom: 0.78,
    background: true,
    logo:
      '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.6" fill="#1ED760"/>' +
      '<path d="M7 9.4c3.4-1 7.3-.7 10.3 1M7.6 12.5c2.8-.8 6-.5 8.4.9M8.2 15.4c2.3-.6 4.6-.4 6.6.7" ' +
      'fill="none" stroke="#121212" stroke-width="1.6" stroke-linecap="round"/></svg>',
  },
  // Games: run inside the extension (no internet needed). local: true → url is an extension page.
  {
    name: "Solitaire",
    glyph: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 3.2c-2.9 3.1-6.6 5.4-6.6 8.6 0 2 1.6 3.4 3.4 3.4 1 0 1.9-.4 2.4-1.1L10.3 19h3.4l-.9-4.9c.5.7 1.4 1.1 2.4 1.1 1.8 0 3.4-1.4 3.4-3.4 0-3.2-3.7-5.5-6.6-8.6z"/></svg>',
    category: "games",
    url: "games/solitaire.html",
    local: true,
    icon: "♠",
    color: "linear-gradient(160deg, #23855f, #0e4a35)",
    logo:
      '<svg viewBox="0 0 24 24">' +
      '<rect x="5.2" y="5.4" width="9.4" height="13" rx="1.6" fill="#fff" transform="rotate(-12 9.9 11.9)"/>' +
      '<rect x="9.6" y="5.2" width="9.4" height="13" rx="1.6" fill="#fff" stroke="#0e4a35" stroke-width=".5" transform="rotate(10 14.3 11.7)"/>' +
      '<path d="M14.6 8.6c-1.5 1.6-2.9 2.6-2.9 3.9 0 1 .8 1.6 1.6 1.6.5 0 .9-.2 1.1-.5l-.4 1.8h1.4l-.4-1.8c.2.3.6.5 1.1.5.8 0 1.6-.6 1.6-1.6 0-1.3-1.4-2.3-2.9-3.9z" ' +
      'fill="#1a1a1a" transform="rotate(10 14.3 11.7)"/>' +
      '<path d="M8.1 9.4c-.9-.9-2.4-.2-2.2 1 .2 1.2 2.2 2.6 2.2 2.6s2-1.4 2.2-2.6c.2-1.2-1.3-1.9-2.2-1z" fill="#e0303e" transform="rotate(-12 9.9 11.9)"/></svg>',
  },
  {
    name: "Minesweeper",
    names: { tr: "Mayın Tarlası", es: "Buscaminas" },
    glyph: '<svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><circle cx="12" cy="12" r="5.2" fill="currentColor" stroke="none"/><path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3M6 6l2.1 2.1M15.9 15.9 18 18M18 6l-2.1 2.1M8.1 15.9 6 18"/><circle cx="10.2" cy="10.2" r="1.1" fill="#000" fill-opacity=".45" stroke="none"/></svg>',
    category: "games",
    url: "games/minesweeper.html",
    local: true,
    icon: "✹",
    color: "linear-gradient(160deg, #4f6fe0, #2a3d94)",
    logo:
      '<svg viewBox="0 0 24 24">' +
      '<g fill="rgba(255,255,255,.2)"><rect x="4" y="4" width="4.6" height="4.6" rx="1"/><rect x="9.7" y="4" width="4.6" height="4.6" rx="1"/>' +
      '<rect x="4" y="9.7" width="4.6" height="4.6" rx="1"/><rect x="4" y="15.4" width="4.6" height="4.6" rx="1"/>' +
      '<rect x="15.4" y="15.4" width="4.6" height="4.6" rx="1"/><rect x="15.4" y="4" width="4.6" height="4.6" rx="1"/></g>' +
      '<rect x="9.7" y="9.7" width="10.3" height="4.6" rx="1" fill="rgba(255,255,255,.08)"/>' +
      '<rect x="9.7" y="15.4" width="4.6" height="4.6" rx="1" fill="rgba(255,255,255,.08)"/>' +
      '<text x="12" y="13.4" font-size="4" font-weight="800" fill="#7fe3ff" text-anchor="middle" font-family="sans-serif">1</text>' +
      '<text x="17.7" y="13.4" font-size="4" font-weight="800" fill="#7dff9a" text-anchor="middle" font-family="sans-serif">2</text>' +
      '<path d="M17.2 5v3.6M17.2 5l2.4 1-2.4 1" stroke="#ffd60a" stroke-width=".9" fill="#ffd60a" stroke-linejoin="round"/>' +
      '<circle cx="12" cy="17.7" r="1.5" fill="#fff"/></svg>',
  },
  {
    name: "2048",
    glyph: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><rect x="4" y="4" width="7" height="7" rx="1.6"/><rect x="13" y="4" width="7" height="7" rx="1.6"/><rect x="4" y="13" width="7" height="7" rx="1.6"/><rect x="13" y="13" width="7" height="7" rx="1.6" fill="currentColor"/></svg>',
    category: "games",
    url: "games/2048.html",
    local: true,
    icon: "2048",
    color: "linear-gradient(160deg, #f3c25a, #e0892f)",
    logo:
      '<svg viewBox="0 0 24 24">' +
      '<rect x="4.2" y="4.2" width="15.6" height="15.6" rx="2.4" fill="rgba(120,70,20,.35)"/>' +
      '<rect x="5.4" y="5.4" width="6.2" height="6.2" rx="1.2" fill="#fff6e6"/><rect x="12.4" y="5.4" width="6.2" height="6.2" rx="1.2" fill="#f59563"/>' +
      '<rect x="5.4" y="12.4" width="6.2" height="6.2" rx="1.2" fill="#f2b179"/><rect x="12.4" y="12.4" width="6.2" height="6.2" rx="1.2" fill="#fff"/>' +
      '<g font-family="sans-serif" font-weight="800" text-anchor="middle"><text x="8.5" y="10.1" font-size="4.2" fill="#776e65">2</text>' +
      '<text x="15.5" y="10.1" font-size="4.2" fill="#fff">4</text><text x="8.5" y="17.1" font-size="4.2" fill="#fff">8</text>' +
      '<text x="15.5" y="16.6" font-size="2.6" fill="#e0892f">2048</text></g></svg>',
  },
  {
    name: "Sudoku",
    glyph: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="4" y="4" width="16" height="16" rx="2.4"/><path d="M9.3 4v16M14.7 4v16M4 9.3h16M4 14.7h16"/></svg>',
    category: "games",
    url: "games/sudoku.html",
    local: true,
    icon: "9",
    color: "linear-gradient(160deg, #5b8cf5, #2f55c9)",
    logo:
      '<svg viewBox="0 0 24 24">' +
      '<rect x="4.5" y="4.5" width="15" height="15" rx="2" fill="#fff"/>' +
      '<path d="M9.5 4.5v15M14.5 4.5v15M4.5 9.5h15M4.5 14.5h15" stroke="#2f55c9" stroke-width=".7"/>' +
      '<rect x="9.5" y="9.5" width="5" height="5" fill="#cddcfb"/>' +
      '<g font-family="sans-serif" font-weight="700" font-size="3.6" text-anchor="middle"><text x="7" y="8.3" fill="#1d2433">5</text>' +
      '<text x="12" y="13.3" fill="#2f55c9">3</text><text x="17" y="18.3" fill="#1d2433">9</text><text x="17" y="8.3" fill="#2f55c9">1</text>' +
      '<text x="7" y="18.3" fill="#1d2433">7</text></g></svg>',
  },
  // Tools: also bundled with the extension
  {
    name: "Calculator",
    names: { tr: "Hesap Makinesi", de: "Rechner", es: "Calculadora" },
    glyph: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="5" y="3.5" width="14" height="17" rx="3"/><path d="M8.5 7.5h7M8.6 12h.01M12 12h.01M15.4 12h.01M8.6 16h.01M12 16h.01M15.4 16h.01" stroke-width="2.2"/></svg>',
    category: "tools",
    url: "games/calculator.html",
    local: true,
    icon: "=",
    color: "linear-gradient(160deg, #3a3a3c, #1c1c1e)",
    logo:
      '<svg viewBox="0 0 24 24">' +
      '<circle cx="7.6" cy="7.6" r="2.3" fill="#a5a5a5"/><circle cx="12" cy="7.6" r="2.3" fill="#a5a5a5"/><circle cx="16.4" cy="7.6" r="2.3" fill="#ff9f0a"/>' +
      '<circle cx="7.6" cy="12" r="2.3" fill="#5a5a5e"/><circle cx="12" cy="12" r="2.3" fill="#5a5a5e"/><circle cx="16.4" cy="12" r="2.3" fill="#ff9f0a"/>' +
      '<rect x="5.3" y="14.1" width="8.9" height="4.6" rx="2.3" fill="#5a5a5e"/><circle cx="16.4" cy="16.4" r="2.3" fill="#ff9f0a"/>' +
      '<path d="M15.5 7.6h1.8M15.5 12h1.8M15.5 15.9h1.8M15.5 16.9h1.8" stroke="#fff" stroke-width=".55" stroke-linecap="round"/></svg>',
  },
  {
    name: "Notes",
    names: { tr: "Notlar", de: "Notizen", es: "Notas" },
    glyph: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3.5" width="14" height="17" rx="3"/><path d="M8.5 9h7M8.5 12.5h7M8.5 16h4"/></svg>',
    category: "tools",
    url: "games/notes.html",
    local: true,
    icon: "✎",
    color: "#fff",
    logo:
      '<svg viewBox="0 0 24 24">' +
      '<rect x="0" y="0" width="24" height="7.4" fill="#ffd60a"/><rect x="0" y="7.4" width="24" height="16.6" fill="#fdfdfb"/>' +
      '<path d="M4.5 7.4h15" stroke="#e5be00" stroke-width=".5"/>' +
      '<path d="M4.5 11.4h15M4.5 14.6h15M4.5 17.8h15" stroke="#d8d8d4" stroke-width=".55"/></svg>',
  },
  {
    name: "Clock",
    names: { tr: "Saat", de: "Uhr", es: "Reloj" },
    glyph: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.2 2"/></svg>',
    category: "tools",
    url: "games/clock.html",
    local: true,
    icon: "◷",
    color: "#000",
    logo:
      '<svg viewBox="0 0 24 24">' +
      '<circle cx="12" cy="12" r="8.6" fill="#fff"/>' +
      '<g stroke="#1c1c1e" stroke-width=".7" stroke-linecap="round"><path d="M12 4.6v1.3M12 18.1v1.3M4.6 12h1.3M18.1 12h1.3"/>' +
      '<path d="M15.7 5.6l-.6 1.1M18.4 8.3l-1.1.6M18.4 15.7l-1.1-.6M15.7 18.4l-.6-1.1M8.3 18.4l.6-1.1M5.6 15.7l1.1-.6M5.6 8.3l1.1.6M8.3 5.6l.6 1.1" stroke-width=".4"/></g>' +
      '<path d="M12 12 8.6 9.4M12 12l3.4-4.6" stroke="#1c1c1e" stroke-width="1.1" stroke-linecap="round"/>' +
      '<path d="M12 12l-1.7 5.6" stroke="#ff9f0a" stroke-width=".55" stroke-linecap="round"/><circle cx="12" cy="12" r=".9" fill="#ff9f0a"/></svg>',
  },
  {
    name: "Google",
    glyph: '<svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.4"><path d="M19.2 10.8H12.4M19.6 12a7.6 7.6 0 1 1-2.3-5.4"/></svg>',
    category: "tools",
    url: "https://www.google.com/",
    icon: "G",
    color: "#fff",
    logo:
      '<svg viewBox="-12 -12 72 72">' +
      '<path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>' +
      '<path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>' +
      '<path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>' +
      '<path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>',
  },
];
})();

// --- Apps the user manages in Settings → Apps ----------------------------------
// Added sites and hidden built-in apps live in chrome.storage.local, so nobody has to edit this
// file. Shared by background.js (network rules), phone.js (Home Screen) and home.js (Settings).
// This file runs again every time the phone is injected: no top-level const/let.
globalThis.OverphoneUserApps ??= (() => {
  const CUSTOM_KEY = "telefonCustomApps"; // [{ name, url, desktop }]
  const HIDDEN_KEY = "telefonHiddenApps"; // [name] of built-in apps the user removed
  const MAX_NAME = 24;
  const COLORS = [
    "linear-gradient(160deg, #5e8bff, #2b4fd8)",
    "linear-gradient(160deg, #ff8a5c, #e0482b)",
    "linear-gradient(160deg, #3ddc97, #13965f)",
    "linear-gradient(160deg, #c77dff, #7b2cbf)",
    "linear-gradient(160deg, #ffd166, #f4a261)",
    "linear-gradient(160deg, #4cc9f0, #3a86c8)",
    "linear-gradient(160deg, #ff70a6, #d63a7a)",
    "linear-gradient(160deg, #8d99ae, #4a5568)",
  ];

  // The exact site the user added, without www./m. (never its whole parent domain:
  // "news.bbc.co.uk" must not turn into "co.uk")
  const host = (url) => new URL(url).hostname.replace(/^(www|m)\./i, "").toLowerCase();

  // "example.com" → "https://example.com/"; only http(s) addresses with a real host name
  function parseUrl(raw) {
    let s = String(raw ?? "").trim();
    if (!s) return null;
    if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = "https://" + s;
    try {
      const u = new URL(s);
      if (!/^https?:$/.test(u.protocol) || !u.hostname.includes(".") || u.username || u.password) return null;
      return u.href;
    } catch {
      return null;
    }
  }

  const cleanName = (raw) => String(raw ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_NAME);

  // Stored entry → app object (same shape as the entries in TELEFON_APPS)
  function make(entry) {
    const name = cleanName(entry?.name);
    const url = parseUrl(entry?.url);
    if (!name || !url) return null;
    let h = 0;
    for (const ch of name) h = (h * 31 + ch.codePointAt(0)) >>> 0;
    return {
      name,
      url,
      icon: Array.from(name)[0].toUpperCase(),
      color: COLORS[h % COLORS.length],
      category: "other",
      desktop: !!entry.desktop,
      custom: true,
    };
  }

  async function load() {
    const r = await chrome.storage.local.get([CUSTOM_KEY, HIDDEN_KEY]);
    const custom = (Array.isArray(r[CUSTOM_KEY]) ? r[CUSTOM_KEY] : []).map(make).filter(Boolean);
    const hidden = (Array.isArray(r[HIDDEN_KEY]) ? r[HIDDEN_KEY] : []).filter((n) => typeof n === "string");
    return { custom, hidden };
  }

  return { CUSTOM_KEY, HIDDEN_KEY, MAX_NAME, host, parseUrl, cleanName, make, load };
})();
