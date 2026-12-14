// Overphone – the phone layer added to the page.
// This file is injected again on every shortcut press; the first time it builds the phone,
// after that it only opens and closes it.
// Home Screen parts (wallpaper, widgets, Settings) are in content/home.js.

(() => {
  if (window.__telefon) {
    window.__telefon.toggle();
    return;
  }

  // Apps open inside the extension's shell page (content/shell.html): the page the phone is open on
  // can't see the messages the site sends to the phone (which page it is on, what is playing).
  // If an app won't open because of this, set it to false: the iframe opens directly in the page (the old way).
  const USE_SHELL = true;

  const Home = globalThis.TelefonHome;
  const I18n = globalThis.OverphoneI18n;
  const t = I18n.t;
  const appName = I18n.appName;
  const STORAGE_KEY = "telefonPosition";
  const EDGE_GAP = 8; // how close the phone may get to the edge of the screen (px)

  const ICONS = {
    reload: '<svg viewBox="0 0 24 24"><path d="M19 12a7 7 0 1 1-2.05-4.95M19 5v4h-4"/></svg>',
    rotate:
      '<svg viewBox="0 0 24 24"><rect x="7" y="3" width="10" height="18" rx="2"/><path d="M3 14a8 8 0 0 0 5 6M21 10a8 8 0 0 0-5-6"/></svg>',
    pip: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><rect x="12" y="11" width="6" height="5" rx="1"/></svg>',
    settings:
      '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1 7 17M17 7l2.1-2.1"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" class="fill"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><path d="M7 5h3v14H7zM14 5h3v14h-3z" class="fill"/></svg>',
    back10:
      '<svg viewBox="0 0 24 24"><path d="M11 5 7 8l4 3"/><path d="M7.5 8H13a6 6 0 1 1-6 6"/></svg>',
    fwd10:
      '<svg viewBox="0 0 24 24"><path d="m13 5 4 3-4 3"/><path d="M16.5 8H11a6 6 0 1 0 6 6"/></svg>',
    speaker:
      '<svg viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" class="fill"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
    mute:
      '<svg viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" class="fill"/><path d="m15.5 9.5 5 5M20.5 9.5l-5 5"/></svg>',
    sun:
      '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.6" class="fill"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/></svg>',
    prevTrack: '<svg viewBox="0 0 24 24"><path d="M18 6v12L9.5 12zM10 6v12L1.5 12z" class="fill" transform="translate(2 0)"/></svg>',
    nextTrack: '<svg viewBox="0 0 24 24"><path d="M6 6v12l8.5-6zM14 6v12l8.5-6z" class="fill" transform="translate(-2 0)"/></svg>',
    power: '<svg viewBox="0 0 24 24"><path d="M12 4v8"/><path d="M7.5 7a7 7 0 1 0 9 0"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><rect x="6" y="10.5" width="12" height="9" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/></svg>',
    bell: '<svg viewBox="0 0 24 24"><path d="M6.5 16.5h11l-1.3-2V10a4.2 4.2 0 0 0-8.4 0v4.5zM10.5 19a1.6 1.6 0 0 0 3 0"/></svg>',
    bellOff:
      '<svg viewBox="0 0 24 24"><path d="M6.5 16.5h11l-1.3-2V10a4.2 4.2 0 0 0-8.4 0v4.5zM10.5 19a1.6 1.6 0 0 0 3 0M4.5 4.5l15 15"/></svg>',
    close: '<svg viewBox="0 0 24 24"><path d="m7 7 10 10M17 7 7 17"/></svg>',
    phoneVol:
      '<svg viewBox="0 0 24 24"><rect x="5" y="3" width="9" height="18" rx="2.2"/><path d="M17.5 9.5a3.5 3.5 0 0 1 0 5M20 7a7 7 0 0 1 0 10"/></svg>',
  };

  // --- Setup -------------------------------------------------------------------
  // Everything lives in a Shadow DOM so the page's CSS can't break the phone.
  const host = document.createElement("telefon-root");
  host.style.cssText =
    "all: initial; position: fixed; inset: 0; z-index: 2147483647; pointer-events: none;";
  const shadow = host.attachShadow({ mode: "closed" });

  const styleLink = document.createElement("link");
  styleLink.rel = "stylesheet";
  styleLink.href = chrome.runtime.getURL("content/phone.css");

  const phone = document.createElement("div");
  phone.className = "phone";
  phone.innerHTML = `
    <button class="power-btn" data-i18n-title="phone.off"></button>
    <div class="side-btn side-btn--action"></div>
    <div class="side-btn side-btn--vol-up"></div>
    <div class="side-btn side-btn--vol-down"></div>
    <div class="screen">
      <div class="statusbar">
        <span class="clock">--:--</span>
        <span class="status-icons">
          <span class="signal"><i></i><i></i><i></i><i></i></span>
          <svg class="wifi" viewBox="0 0 16 12"><path d="M8 11.2 5.6 8.6a3.4 3.4 0 0 1 4.8 0zM3.5 6.5a6.4 6.4 0 0 1 9 0l-1.4 1.5a4.4 4.4 0 0 0-6.2 0zM1.3 4.2a9.5 9.5 0 0 1 13.4 0L13.3 5.7a7.5 7.5 0 0 0-10.6 0z"/></svg>
          <span class="battery"><i></i></span>
        </span>
      </div>

      <div class="island">
        <div class="island-pill">
          <span class="island-icon"></span>
          <span class="island-text"></span>
          <span class="island-spin"></span>
          <span class="island-eq"><i></i><i></i><i></i><i></i></span>
          <button class="island-play" data-i18n-title="media.playPause"></button>
          <button class="island-kill" data-i18n-title="media.killBg">${ICONS.close}</button>
        </div>
        <div class="island-now">
          <div class="now-top">
            <span class="now-art"></span>
            <span class="now-meta"><b class="now-title"></b><span class="now-artist"></span></span>
          </div>
          <div class="now-bar" data-i18n-title="media.seek"><i></i></div>
          <div class="now-times"><span class="now-cur"></span><span class="now-dur"></span></div>
          <div class="now-ctrl">
            <button data-now="prev" data-i18n-title="media.prev">${ICONS.prevTrack}</button>
            <button data-now="play" class="now-play" data-i18n-title="media.playPause"></button>
            <button data-now="next" data-i18n-title="media.next">${ICONS.nextTrack}</button>
          </div>
        </div>
      </div>

      <div class="content">
        <div class="home">
          <button class="edit-done" data-i18n="home.done"></button>
          <div class="pages">
            <div class="home-page">
              <div class="widgets"></div>
              <div class="app-grid"></div>
            </div>
            <div class="library-page">
              <label class="lib-search">
                <svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>
                <input type="text" data-i18n-placeholder="lib.placeholder" spellcheck="false" autocomplete="off">
                <button class="lib-cancel" type="button" data-i18n="lib.cancel"></button>
              </label>
              <div class="lib-folders"></div>
              <div class="lib-list"></div>
            </div>
          </div>
          <div class="lib-open">
            <div class="lib-open-box">
              <div class="lib-open-title"></div>
              <div class="app-grid lib-open-grid"></div>
            </div>
          </div>
          <div class="page-dots"><button class="search-pill" type="button" title="Spotlight (Ctrl+K)"><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg><span data-i18n="home.search"></span></button></div>
          <div class="dock"></div>
          <section class="spotlight" aria-label="Spotlight" hidden>
            <div class="spotlight-bar">
              <label class="lib-search">
                <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>
                <input type="search" data-i18n-aria="spot.search" data-i18n-placeholder="home.search" autocomplete="off" spellcheck="false"
                  role="combobox" aria-autocomplete="list" aria-controls="spotlight-results" aria-expanded="false">
              </label>
              <button class="spotlight-cancel" type="button" data-i18n="lib.cancel"></button>
            </div>
            <div class="spotlight-results" id="spotlight-results" role="listbox" data-i18n-aria="spot.apps"></div>
            <div class="spotlight-empty lib-none" role="status" hidden data-i18n="lib.noResults"></div>
          </section>
        </div>
        <div class="app-view">
          <div class="app-loading"><span class="splash-icon"></span></div>
          <div class="switcher-layer"></div>
        </div>
        <div class="settings-view"></div>
        <div class="edge-back" data-i18n-title="nav.back"><span class="edge-arrow"></span></div>
        <button class="fs-exit" data-i18n-title="nav.exitFs">
          <svg viewBox="0 0 24 24"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>
        </button>
      </div>

      <div class="lock" data-i18n-aria="lock.label">
        <div class="lock-date"></div>
        <div class="lock-time"></div>
        <div class="lock-bottom">
          <button class="lock-hint" type="button" data-i18n="lock.hint"></button>
        </div>
      </div>
      <div class="cc">
        <div class="cc-grid">
          <div class="cc-glass cc-media">
            <div class="cc-head">
              <span class="cc-art"></span>
              <div class="cc-meta"><div class="cc-title"></div><div class="cc-src"></div></div>
            </div>
            <div class="cc-ctrl">
              <button data-cc="back" data-i18n-title="media.back10">${ICONS.back10}</button>
              <button data-cc="play" class="cc-play" data-i18n-title="media.playPause"></button>
              <button data-cc="fwd" data-i18n-title="media.fwd10">${ICONS.fwd10}</button>
            </div>
          </div>
          <div class="cc-glass cc-quick">
            <button data-cc="settings" data-i18n-title="cc.settings">${ICONS.settings}</button>
            <button data-cc="reload" data-i18n-title="cc.reload">${ICONS.reload}</button>
            <button data-cc="lock" data-i18n-title="cc.lock">${ICONS.lock}</button>
            <button data-cc="power" data-i18n-title="phone.off">${ICONS.power}</button>
          </div>
          <button class="cc-glass cc-tile cc-rotate" data-cc="rotate" data-i18n-title="cc.rotate">${ICONS.rotate}</button>
          <button class="cc-glass cc-tile cc-pip" data-cc="pip" data-i18n-title="cc.pip">${ICONS.pip}</button>
          <div class="cc-glass cc-slider" data-s="bright" data-i18n-title="cc.brightness"><i></i><span class="cc-ico">${ICONS.sun}</span></div>
          <div class="cc-glass cc-slider" data-s="vol" data-i18n-title="cc.volume"><i></i><span class="cc-ico">${ICONS.speaker}</span></div>
          <button class="cc-glass cc-pill" data-cc="mute" data-i18n-title="cc.mute">
            <span class="cc-pill-ico">${ICONS.bell}</span>
            <span class="cc-pill-text"><b data-i18n="cc.silent"></b><small class="cc-vol-label"></small></span>
          </button>
          <div class="cc-apps" data-i18n-aria="cc.dockApps" inert></div>
        </div>
      </div>

      <div class="home-indicator" data-i18n-title="nav.indicator"><span></span></div>
    </div>
  `;
  // The small bubble left at the bottom of the page after the power button: a click opens the phone again
  const bubble = document.createElement("button");
  bubble.className = "mini-bubble";
  bubble.innerHTML =
    '<span class="mini-icon"><svg viewBox="0 0 24 24"><rect x="7" y="2.5" width="10" height="19" rx="2.6"/>' +
    '<path d="M10.5 5h3"/></svg></span>';
  shadow.append(styleLink, phone, bubble);

  const $ = (sel) => phone.querySelector(sel);
  const screenEl = $(".screen");
  const clockEl = $(".clock");
  const batteryFillEl = $(".battery i");
  const widgetsEl = $(".widgets");
  const gridEl = $(".home-page .app-grid");
  const appViewEl = $(".app-view");
  const splashEl = $(".splash-icon");
  const settingsEl = $(".settings-view");
  const islandEl = $(".island");
  const islandPillEl = $(".island-pill");
  const islandIconEl = $(".island-icon");
  const islandTextEl = $(".island-text");
  const islandPlayBtn = $(".island-play");
  const fsExitBtn = $(".fs-exit");
  const edgeEl = $(".edge-back");
  const edgeArrowEl = $(".edge-arrow");
  const indicatorEl = $(".home-indicator");
  const indicatorPillEl = $(".home-indicator span");

  // While typing in the phone's text fields (e.g. the Note widget), keys must not reach the page below
  // (they shouldn't trigger shortcuts like "k" or space on YouTube).
  for (const type of ["keydown", "keyup", "keypress"]) {
    shadow.addEventListener(type, (e) => {
      if (e.target.matches?.("input, textarea")) e.stopPropagation();
    });
  }

  let pipWin = null; // if the phone is in the separate window (Document Picture-in-Picture), that window

  // Tell the background about the phone's state: site rules and cookie sharing stay on only while
  // the phone is in this tab / on screen (see background.js).
  function report(extra = {}) {
    try {
      chrome.runtime
        .sendMessage({
          __telefon: "state",
          visible: open,
          pip: !!pipWin,
          minimized,
          ...extra,
        })
        .catch(() => {});
    } catch {} // after an extension reload, the old phone on this page loses its connection
  }

  // Icon: the logo from apps.js (SVG) if there is one, otherwise short text / an emoji
  function paintIcon(el, app) {
    el.style.background = app.color || "#333";
    if (app.logo) el.innerHTML = app.logo;
    else el.textContent = app.icon || appName(app).slice(0, 1);
    el.classList.toggle("has-logo", !!app.logo);
  }

  // --- Settings, wallpaper, widgets -----------------------------------------
  const state = { settings: null, image: null }; // shared with home.js
  const widgets = Home.createWidgets(widgetsEl);
  let settingsBuilt = false;
  let settingsNav = null; // home.js: { back(), reset(), page } of the Settings pages

  function applySettings(_state, hint) {
    const s = state.settings;
    if (hint === "sound-preview") return playSound("tap");
    if (hint === "imported") homeReady = loadHome(); // a backup brought its own Home Screen layout
    phone.style.setProperty("--g", String(s.glass.level / 100));
    phone.classList.toggle("glass-full", s.glass.level >= 60);
    if (hint === "glass-preview") return previewGlass();
    screenEl.style.background = "var(--shade), " + Home.wallpaperCss(s, state.image);
    lockEl.style.background = screenEl.style.background;
    if (s.lock === false) setLocked(false);
    phone.classList.toggle("wall-dim", s.wallDim !== false);
    checkWallLight(s);
    phone.classList.toggle("size-s", s.size === "s");
    phone.classList.toggle("size-l", s.size === "l");
    applyTheme();
    widgets.render(s);
    requestAnimationFrame(() => {
      applyPos();
      fitFrame();
    });
    scheduleGlass();
  }

  // --- Theme and accent color (Settings → Appearance) ----------------------------
  // "auto" follows the computer's light/dark mode and switches live when it changes.
  const darkQuery = matchMedia("(prefers-color-scheme: dark)");
  function applyTheme() {
    const s = state.settings;
    if (!s) return;
    const light = s.theme === "light" || (s.theme === "auto" && !darkQuery.matches);
    phone.classList.toggle("theme-light", light);
    const pair = Home.ACCENTS[s.accent] || Home.ACCENTS.blue;
    phone.style.setProperty("--accent", pair[light ? 1 : 0]);
  }
  darkQuery.addEventListener("change", applyTheme);

  // --- Interface sounds (Settings → Sounds, off by default) --------------------
  // Synthesized with Web Audio: no sound files, nothing copied from a real phone. Played only for
  // things the user does (open an app, lock, unlock), so the page's autoplay rules allow them.
  let audioCtx = null;
  function playSound(kind) {
    if (!state.settings?.sounds) return;
    try {
      audioCtx ??= new AudioContext();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const ac = audioCtx;
      const t0 = ac.currentTime + 0.005;
      const out = ac.createGain();
      out.gain.value = 0.18;
      out.connect(ac.destination);
      const tone = (freq, to, start, dur, type, vol) => {
        const o = ac.createOscillator();
        const g = ac.createGain();
        o.type = type;
        o.frequency.setValueAtTime(freq, t0 + start);
        if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + start + dur);
        g.gain.setValueAtTime(0.0001, t0 + start);
        g.gain.exponentialRampToValueAtTime(vol, t0 + start + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + start + dur);
        o.connect(g).connect(out);
        o.start(t0 + start);
        o.stop(t0 + start + dur + 0.02);
      };
      if (kind === "tap") tone(1800, 1200, 0, 0.035, "triangle", 0.5);
      else if (kind === "lock") {
        tone(220, 110, 0, 0.09, "sine", 1);
        tone(2600, 1800, 0, 0.012, "square", 0.08);
      } else if (kind === "unlock") {
        tone(660, 0, 0, 0.07, "sine", 0.6);
        tone(990, 0, 0.06, 0.1, "sine", 0.6);
      }
    } catch {}
  }

  // Like iPhone, darken light wallpapers on its own so text stays readable. The wallpaper is
  // scaled down to 16x16 and its average brightness measured (the bundled ones are SVG images too).
  // If it is bright, the "wall-light" class darkens it slightly even with the setting off.
  let wallCheck = 0;
  function checkWallLight(s) {
    const id = ++wallCheck;
    const set = (luma) => id === wallCheck && phone.classList.toggle("wall-light", luma > 0.6);
    const known = Home.wallpaperLight(s);
    if (known != null) return set(known);
    const src =
      s.wallpaper === "custom" && state.image ? state.image : /url\("([^"]+)"\)/.exec(Home.wallpaperCss(s, state.image))?.[1];
    if (!src) return set(0);
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement("canvas");
        c.width = c.height = 16;
        const x = c.getContext("2d", { willReadFrequently: true });
        x.fillStyle = "#000";
        x.fillRect(0, 0, 16, 16);
        x.drawImage(img, 0, 0, 16, 16);
        const d = x.getImageData(0, 0, 16, 16).data;
        let t = 0;
        for (let k = 0; k < d.length; k += 4) t += 0.2126 * d[k] + 0.7152 * d[k + 1] + 0.0722 * d[k + 2];
        set(t / (d.length / 4) / 255);
      } catch {
        set(0);
      }
    };
    img.onerror = () => set(0);
    img.src = src;
  }

  // --- Glass mode -----------------------------------------------------------
  // When the mouse leaves the phone, the phone gets the "glass" class after the set delay.
  // When the mouse returns, CSS (:hover) brings it back right away, and the class is removed here too.
  let glassTimer = null;
  let previewTimer = null;

  function scheduleGlass() {
    clearTimeout(glassTimer);
    const g = state.settings?.glass;
    if (!g?.on || pipWin || !open) return phone.classList.remove("glass");
    if (phone.classList.contains("glass")) return;
    glassTimer = setTimeout(() => {
      // If the mouse is in the site inside the phone (iframe), the page may think it "left": wait again
      if (phone.matches(":hover") || drag) return scheduleGlass();
      phone.classList.add("glass");
    }, g.delay * 1000);
  }

  // Curved glass: closer to the edges, the image behind bends inward (like a lens).
  // The displacement map is drawn once (R = horizontal, G = vertical shift; 0.5 in the middle = no shift),
  // and the SVG filter is wired to the phone's backdrop-filter (CSS: --lens).
  (function buildLens() {
    const W = 64, H = 128, EDGE = 0.16;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const x = c.getContext("2d");
    const img = x.createImageData(W, H);
    const bend = (u) => {
      // u: 0..1; close to 1 at the edge, 0 inside. Sign: which edge
      if (u < EDGE) return (1 - u / EDGE) ** 2;
      if (u > 1 - EDGE) return -(((u - (1 - EDGE)) / EDGE) ** 2);
      return 0;
    };
    for (let j = 0; j < H; j++) {
      for (let i = 0; i < W; i++) {
        const k = (j * W + i) * 4;
        img.data[k] = 128 + 127 * bend((i + 0.5) / W);
        img.data[k + 1] = 128 + 127 * bend((j + 0.5) / H);
        img.data[k + 2] = 128;
        img.data[k + 3] = 255;
      }
    }
    x.putImageData(img, 0, 0);
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("width", "0");
    svg.setAttribute("height", "0");
    svg.style.cssText = "position:absolute;width:0;height:0";
    svg.innerHTML =
      `<filter id="telefon-lens" x="0" y="0" width="1" height="1" primitiveUnits="objectBoundingBox" color-interpolation-filters="sRGB">` +
      `<feImage href="${c.toDataURL()}" x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="map"/>` +
      `<feDisplacementMap in="SourceGraphic" in2="map" scale="0.09" xChannelSelector="R" yChannelSelector="G"/>` +
      `</filter>`;
    shadow.appendChild(svg);
    phone.style.setProperty("--lens", "url(#telefon-lens)");
  })();

  function previewGlass() {
    phone.classList.add("glass-preview");
    clearTimeout(previewTimer);
    previewTimer = setTimeout(() => phone.classList.remove("glass-preview"), 1200);
  }

  phone.addEventListener("pointerenter", () => {
    clearTimeout(glassTimer);
    phone.classList.remove("glass");
  });
  phone.addEventListener("pointerleave", scheduleGlass);

  async function ensureSettings() {
    if (state.settings) return;
    Object.assign(state, await Home.load());
    applySettings();
  }

  Home.watchBattery((b) => {
    batteryFillEl.style.width = Math.round(b.level * 100) + "%";
    batteryFillEl.parentElement.classList.toggle("charging", b.charging);
    batteryFillEl.parentElement.classList.toggle("low", b.level <= 0.2 && !b.charging);
  });

  // --- Home Screen: app grid -------------------------------------------------
  function settingsLogo() {
    const teeth = (n, r1, r2, w) => {
      let d = "";
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const c = Math.cos(a), s = Math.sin(a);
        d += `M${(50 + c * r1).toFixed(2)} ${(50 + s * r1).toFixed(2)}L${(50 + c * r2).toFixed(2)} ${(50 + s * r2).toFixed(2)}`;
      }
      return `<path d="${d}" stroke-width="${w}" stroke-linecap="butt"/>`;
    };
    return (
      '<svg viewBox="0 0 100 100"><defs>' +
      '<linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2f2f5"/><stop offset="1" stop-color="#9c9ca2"/></linearGradient>' +
      '<linearGradient id="sd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5d5d63"/><stop offset="1" stop-color="#2f2f33"/></linearGradient></defs>' +
      '<rect width="100" height="100" fill="url(#sg)"/>' +
      `<g stroke="url(#sd)" fill="none">${teeth(36, 30, 38, 3.2)}<circle cx="50" cy="50" r="31" stroke-width="3"/></g>` +
      '<circle cx="50" cy="50" r="28" fill="#cfcfd4"/>' +
      `<g stroke="#4a4a50" fill="none">${teeth(3, 4, 22, 3)}${teeth(18, 17, 22, 2.6)}<circle cx="50" cy="50" r="17" stroke-width="2.6"/></g>` +
      '<circle cx="50" cy="50" r="6" fill="#4a4a50"/><circle cx="50" cy="50" r="3" fill="#cfcfd4"/></svg>'
    );
  }

  const SETTINGS_APP = {
    name: "Settings",
    names: { tr: "Ayarlar", de: "Einstellungen", es: "Ajustes" },
    icon: "⚙",
    color: "linear-gradient(180deg, #e3e3e8, #8e8e93)",
    // In the spirit of the iPhone Settings icon: light gray background, a gear inside a gear
    logo: settingsLogo(),
  };
  const dockEl = $(".dock");
  const homeEl = $(".home");
  const pagesEl = $(".pages");
  const libEl = $(".library-page");
  const libFoldersEl = $(".lib-folders");
  const libListEl = $(".lib-list");
  const libOpenEl = $(".lib-open");
  const libSearchEl = $(".lib-search input");
  const spotlightEl = $(".spotlight");
  const spotlightInput = spotlightEl.querySelector("input");
  const spotlightResults = $(".spotlight-results");
  const spotlightEmpty = $(".spotlight-empty");
  const iconOf = new Map(); // app → its icon on the Home Screen (the opening animation starts there)
  const builtinApps = Array.isArray(globalThis.TELEFON_APPS) ? globalThis.TELEFON_APPS : [];
  // apps.js minus the apps the user hid, plus the sites they added (Settings → Apps)
  let apps = builtinApps;
  const DOCK_SIZE = 4; // the first four apps go in the Dock (like on iPhone, without names)

  // --- Home Screen layout, App Library, edit mode --------------------------------
  // Which apps stay on the Home Screen is the user's choice (chrome.storage.local):
  // { dock: [name], grid: [name], known: [name] }. Swiping left past the Home Screen opens the App
  // Library; touching and holding there adds the app to Home. Touching and holding on Home
  // jiggles the icons, and the × on them removes the app from Home (it stays in the Library).
  // Apps added to apps.js later come to the Home Screen by themselves.
  const HOME_KEY = "telefonHome";
  let allApps = [...apps, SETTINGS_APP];
  let byName = new Map(allApps.map((a) => [a.name, a]));

  async function loadAppList() {
    let custom = [];
    let hidden = [];
    try {
      ({ custom, hidden } = await globalThis.OverphoneUserApps.load());
    } catch {}
    const taken = new Set([...builtinApps.map((a) => a.name), SETTINGS_APP.name]);
    apps = [...builtinApps.filter((a) => !hidden.includes(a.name)), ...custom.filter((a) => !taken.has(a.name))];
    allApps = [...apps, SETTINGS_APP];
    byName = new Map(allApps.map((a) => [a.name, a]));
  }
  let homeLayout = defaultLayout();
  let editing = false;
  // Pages: 0 … homePages-1 are Home Screen pages (icons that don't fit flow onto the next one),
  // page homePages is the App Library (always the last, like on iPhone)
  let page = 0;
  let homePages = 1;
  let suppressClickUntil = 0;

  function defaultLayout() {
    const dock = apps.slice(0, DOCK_SIZE).map((a) => a.name);
    return {
      dock,
      grid: allApps.filter((a) => !dock.includes(a.name) && a.home !== false).map((a) => a.name),
      known: allApps.map((a) => a.name),
      hidden: allApps.filter((a) => a.home === false).map((a) => a.name),
    };
  }

  async function loadHome() {
    await loadAppList();
    let saved = null;
    try {
      saved = (await chrome.storage.local.get(HOME_KEY))[HOME_KEY];
    } catch {}
    const L = saved && Array.isArray(saved.grid) && Array.isArray(saved.dock) ? saved : defaultLayout();
    L.dock = L.dock.filter((n) => byName.has(n));
    L.grid = L.grid.filter((n) => byName.has(n) && !L.dock.includes(n));
    const known = new Set(L.known || []);
    for (const a of allApps)
      if (!known.has(a.name) && a.home !== false && !L.dock.includes(a.name) && !L.grid.includes(a.name)) L.grid.push(a.name);
    // home: false apps (apps.js) start in the App Library only; applied once per app so the
    // user can still add them to the Home Screen later
    const hidden = new Set(L.hidden || []);
    for (const a of allApps)
      if (a.home === false && !hidden.has(a.name)) {
        L.grid = L.grid.filter((n) => n !== a.name);
        hidden.add(a.name);
      }
    L.hidden = [...hidden];
    L.known = allApps.map((a) => a.name);
    homeLayout = L;
    renderHome();
  }

  function saveHome() {
    chrome.storage.local.set({ [HOME_KEY]: homeLayout }).catch(() => {});
  }

  function launch(app) {
    playSound("tap");
    // Suggestions folder: the most recently opened apps
    homeLayout.recent = [app.name, ...(homeLayout.recent || []).filter((n) => n !== app.name)].slice(0, 8);
    saveHome();
    if (spotOpen) closeSpotlight();
    if (app === SETTINGS_APP) openSettings();
    else openApp(app);
  }

  // Touch and hold (about 0.5 s with the mouse): cancelled if it moves
  function longPress(el, cb) {
    let t = null;
    let start = null;
    const cancel = () => {
      clearTimeout(t);
      t = null;
    };
    el.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      start = { x: e.clientX, y: e.clientY };
      cancel();
      t = setTimeout(() => {
        t = null;
        suppressClickUntil = Date.now() + 400;
        cb(e);
      }, 480);
    });
    el.addEventListener("pointermove", (e) => {
      if (t && start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6) cancel();
    });
    for (const type of ["pointerup", "pointercancel", "pointerleave"]) el.addEventListener(type, cancel);
    el.cancelLongPress = cancel;
  }

  // where: "home" (grid / Dock; removed with ×) or "lib" (Library; touch and hold: add)
  function appButton(app, where) {
    const btn = document.createElement("button");
    btn.className = "app";
    btn.title = appName(app);
    const wrap = document.createElement("span");
    wrap.className = "icon-wrap";
    const icon = document.createElement("span");
    icon.className = "app-icon";
    paintIcon(icon, app);
    wrap.appendChild(icon);
    if (where === "home") {
      const del = document.createElement("span");
      del.className = "del";
      del.title = t("home.remove");
      del.textContent = "×";
      del.addEventListener("click", (e) => {
        e.stopPropagation();
        removeFromHome(app, btn);
      });
      wrap.appendChild(del);
    }
    const label = document.createElement("span");
    label.className = "app-label";
    label.textContent = appName(app);
    btn.append(wrap, label);
    btn.addEventListener("click", () => {
      if (Date.now() < suppressClickUntil) return;
      if (editing) return;
      if (where === "lib") iconOf.set(app, icon); // when opened from the Library, grow from here
      launch(app);
    });
    if (where === "home") {
      btn.dataset.appName = app.name;
      longPress(btn, (e) => {
        if (e.target.closest(".del")) return;
        setEditing(true);
        startIconDrag(e, btn);
      });
      btn.addEventListener("pointerdown", (e) => {
        if (e.button !== 0 || e.target.closest(".del")) return;
        e.preventDefault();
        if (editing) {
          btn.cancelLongPress();
          startIconDrag(e, btn);
        }
      });
    } else longPress(btn, () => addToHome(app, btn));
    return { btn, icon };
  }

  function renderHome() {
    gridEl.textContent = "";
    dockEl.textContent = "";
    iconOf.clear();
    for (const [list, el] of [
      [homeLayout.dock, dockEl],
      [homeLayout.grid, gridEl],
    ])
      for (const name of list) {
        const app = byName.get(name);
        const { btn, icon } = appButton(app, "home");
        el.appendChild(btn);
        iconOf.set(app, icon);
      }
    paginateHome();
    renderLibrary();
    renderDockShortcuts();
    if (spotOpen) renderSpotlight();
  }

  // Splits the Home Screen icons into pages: everything goes on page 0 (under the widgets), and
  // icons that would end below the page (behind the Search pill / Dock) move to the next page.
  // Measured from the real layout, so it follows widgets, phone size and landscape. Runs again
  // whenever the page or the widgets change size.
  function homePageEls() {
    return [...pagesEl.querySelectorAll(":scope > .home-page")];
  }
  function paginateHome() {
    const first = homePageEls()[0];
    const onLibrary = page === homePages;
    const icons = homePageEls().flatMap((p) => [...p.querySelectorAll(".app")]);
    for (const p of homePageEls().slice(1)) p.remove();
    gridEl.append(...icons);
    let count = 1;
    if (first.clientHeight > 0) {
      let current = first;
      for (let guard = 0; guard < 40; guard++) {
        const box = current.getBoundingClientRect();
        const limit = box.bottom - parseFloat(getComputedStyle(current).paddingBottom || "0") + 1;
        const grid = current.querySelector(".app-grid");
        // Measured by the icon itself: its name may hang a few pixels below a landscape row
        const over = [...grid.children].filter((b) => (b.querySelector(".app-icon") || b).getBoundingClientRect().bottom > limit);
        if (!over.length || (over.length === grid.children.length && current !== first)) break;
        const next = document.createElement("div");
        next.className = "home-page home-extra";
        const nextGrid = document.createElement("div");
        nextGrid.className = "app-grid";
        next.append(nextGrid);
        next.style.setProperty("--i", String(count));
        pagesEl.insertBefore(next, libEl);
        nextGrid.append(...over);
        current = next;
        count++;
      }
    }
    homePages = count;
    libEl.style.setProperty("--i", String(homePages));
    homeEl.classList.toggle("multi-page", homePages > 1);
    // Page dots: one per Home Screen page, then the App Library
    const dots = $(".page-dots");
    let dotRow = dots.querySelector(".dot-row");
    if (!dotRow) {
      dotRow = document.createElement("div");
      dotRow.className = "dot-row";
      dots.append(dotRow);
    }
    dotRow.replaceChildren();
    for (let i = 0; i <= homePages; i++) {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.p = String(i);
      if (i === homePages) b.className = "lib-dot";
      b.title = t(i === homePages ? "home.allApps" : "home.homeScreen");
      dotRow.append(b);
    }
    page = onLibrary ? homePages : Math.min(page, homePages - 1);
    pagesEl.style.setProperty("--page", String(page));
    for (const b of dots.querySelectorAll("button[data-p]")) b.classList.toggle("on", Number(b.dataset.p) === page);
  }
  // Re-split when the space changes (phone size, rotation, widgets turned on / off)
  let paginateQueued = false;
  const queuePaginate = () => {
    if (paginateQueued || iconDrag) return;
    paginateQueued = true;
    requestAnimationFrame(() => {
      paginateQueued = false;
      paginateHome();
    });
  };
  new ResizeObserver(queuePaginate).observe(pagesEl);
  new ResizeObserver(queuePaginate).observe($(".home-page .widgets"));

  function renderDockShortcuts() {
    const shortcuts = $(".cc-apps");
    shortcuts.replaceChildren();
    shortcuts.hidden = !homeLayout.dock.length;
    for (const name of homeLayout.dock) {
      const app = byName.get(name);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "cc-app";
      button.title = name;
      button.setAttribute("aria-label", name);
      // Like the flashlight / camera buttons on iPhone: a white single-color icon on clear glass
      const glyph = document.createElement("span");
      glyph.className = "cc-glyph";
      const svg = app === SETTINGS_APP ? ICONS.settings : app.glyph;
      if (svg) glyph.innerHTML = svg;
      else glyph.textContent = app.icon || appName(app)[0];
      button.appendChild(glyph);
      button.addEventListener("click", () => {
        setCc(false);
        launch(app);
      });
      shortcuts.appendChild(button);
    }
  }

  // --- App Library (like on iPhone) ----------------------------------------------
  // Search at the top; category folders below (apps.js → category). Each folder has 4 spots:
  // with more than 4 apps the last spot becomes a cluster of small icons, and tapping it
  // opens the folder. Tap a large icon = open, touch and hold = add to Home.
  const CATEGORY_ORDER = ["social", "entertainment", "games", "tools"];
  const categoryOf = (app) => (app === SETTINGS_APP ? "tools" : app.category || "other");

  function libFolders() {
    const folders = [];
    const recent = (homeLayout.recent || []).map((n) => byName.get(n)).filter(Boolean);
    const suggest = [...recent, ...homeLayout.dock.map((n) => byName.get(n))].filter(
      (a, i, arr) => a && arr.indexOf(a) === i
    );
    folders.push({ name: t("lib.suggestions"), apps: suggest.slice(0, 4) });
    const groups = new Map();
    for (const app of allApps) {
      const c = categoryOf(app);
      if (!groups.has(c)) groups.set(c, []);
      groups.get(c).push(app);
    }
    const names = [...groups.keys()].sort((a, b) => {
      const ia = CATEGORY_ORDER.indexOf(a);
      const ib = CATEGORY_ORDER.indexOf(b);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || I18n.category(a).localeCompare(I18n.category(b), I18n.locale());
    });
    for (const n of names) folders.push({ name: I18n.category(n), apps: groups.get(n) });
    return folders;
  }

  // A large icon in the Library (no name): tap = open, touch and hold = add to Home
  function libIcon(app) {
    const btn = document.createElement("button");
    btn.className = "lib-icon";
    btn.title = appName(app);
    const icon = document.createElement("span");
    icon.className = "app-icon";
    paintIcon(icon, app);
    btn.appendChild(icon);
    btn.addEventListener("click", () => {
      if (Date.now() < suppressClickUntil) return;
      iconOf.set(app, icon);
      launch(app);
    });
    longPress(btn, () => addToHome(app, btn));
    if (!iconOf.has(app)) iconOf.set(app, icon);
    return btn;
  }

  function renderLibrary() {
    libFoldersEl.textContent = "";
    for (const f of libFolders()) {
      if (!f.apps.length) continue;
      const box = document.createElement("div");
      box.className = "lib-folder";
      const grid = document.createElement("div");
      grid.className = "lib-folder-grid";
      const many = f.apps.length > 4;
      for (const app of f.apps.slice(0, many ? 3 : 4)) grid.appendChild(libIcon(app));
      if (many) {
        // The rest as small icons: tapping opens the folder
        const more = document.createElement("button");
        more.className = "lib-more";
        more.title = t("lib.all", { folder: f.name });
        for (const app of f.apps.slice(3, 7)) {
          const mini = document.createElement("span");
          mini.className = "app-icon";
          paintIcon(mini, app);
          more.appendChild(mini);
        }
        more.addEventListener("click", () => {
          if (Date.now() >= suppressClickUntil) openFolder(f);
        });
        grid.appendChild(more);
      }
      const label = document.createElement("div");
      label.className = "lib-folder-name";
      label.textContent = f.name;
      box.append(grid, label);
      libFoldersEl.appendChild(box);
    }
    renderSearch();
  }

  function openFolder(f) {
    libOpenEl.querySelector(".lib-open-title").textContent = f.name;
    const grid = libOpenEl.querySelector(".lib-open-grid");
    grid.textContent = "";
    for (const app of f.apps) grid.appendChild(appButton(app, "lib").btn);
    homeEl.classList.add("folder-open");
  }
  function closeFolder() {
    homeEl.classList.remove("folder-open");
  }
  libOpenEl.addEventListener("click", (e) => {
    if (!e.target.closest(".app")) closeFolder();
  });

  function matchingApps(query) {
    const q = query.trim().toLocaleLowerCase(I18n.locale());
    return allApps
      .filter((app) => appName(app).toLocaleLowerCase(I18n.locale()).includes(q))
      .sort((a, b) => appName(a).localeCompare(appName(b), I18n.locale()));
  }

  // Search: an alphabetical list while typing (or after clicking the box)
  function renderSearch() {
    const q = libSearchEl.value.trim().toLocaleLowerCase(I18n.locale());
    libListEl.textContent = "";
    const sorted = matchingApps(q);
    let letter = "";
    for (const app of sorted) {
      const first = appName(app)[0].toLocaleUpperCase(I18n.locale());
      if (!q && first !== letter) {
        letter = first;
        const h = document.createElement("div");
        h.className = "lib-letter";
        h.textContent = /[A-ZÇĞİÖŞÜ]/.test(first) ? first : "#";
        libListEl.appendChild(h);
      }
      const row = document.createElement("button");
      row.className = "lib-row";
      const icon = document.createElement("span");
      icon.className = "app-icon";
      paintIcon(icon, app);
      const name = document.createElement("span");
      name.textContent = appName(app);
      row.append(icon, name);
      if (onHome(app)) row.classList.add("on-home");
      row.addEventListener("click", () => {
        if (Date.now() < suppressClickUntil) return;
        iconOf.set(app, icon);
        setSearching(false);
        launch(app);
      });
      longPress(row, () => addToHome(app, row));
      libListEl.appendChild(row);
    }
    if (!sorted.length) {
      const none = document.createElement("div");
      none.className = "lib-none";
      none.textContent = t("lib.noResults");
      libListEl.appendChild(none);
    }
  }
  function setSearching(on) {
    libEl.classList.toggle("searching", on);
    if (!on) {
      libSearchEl.value = "";
      libSearchEl.blur();
      renderSearch();
    }
  }
  libSearchEl.addEventListener("focus", () => setSearching(true));
  libSearchEl.addEventListener("input", renderSearch);
  libSearchEl.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setSearching(false);
    if (e.key === "Enter") libListEl.querySelector(".lib-row")?.click();
  });
  $(".lib-cancel").addEventListener("click", (e) => {
    e.preventDefault();
    setSearching(false);
  });

  let spotlightIndex = -1;
  let spotlightPreviousFocus = null;

  function selectSpotlight(index, scroll = false) {
    const rows = spotlightResults.children;
    spotlightIndex = rows.length ? (index + rows.length) % rows.length : -1;
    for (let i = 0; i < rows.length; i++) rows[i].setAttribute("aria-selected", String(i === spotlightIndex));
    const active = rows[spotlightIndex];
    if (active) {
      spotlightInput.setAttribute("aria-activedescendant", active.id);
      if (scroll) active.scrollIntoView({ block: "nearest" });
    } else spotlightInput.removeAttribute("aria-activedescendant");
  }

  function renderSpotlight() {
    const recent = (homeLayout.recent || []).map((name) => byName.get(name)).filter(Boolean);
    const results = !spotlightInput.value.trim() && recent.length ? recent : matchingApps(spotlightInput.value);
    spotlightResults.replaceChildren();
    spotlightEmpty.hidden = !!results.length;
    results.forEach((app, index) => {
      const row = document.createElement("button");
      row.type = "button";
      row.className = "lib-row";
      row.id = `spotlight-result-${index}`;
      row.tabIndex = -1;
      row.setAttribute("role", "option");
      const icon = document.createElement("span");
      icon.className = "app-icon";
      paintIcon(icon, app);
      const name = document.createElement("span");
      name.textContent = appName(app);
      row.append(icon, name);
      row.style.setProperty("--i", String(Math.min(index, 10))); // appear one after another
      row.addEventListener("click", () => launch(app));
      spotlightResults.appendChild(row);
    });
    spotlightResults.scrollTop = 0;
    selectSpotlight(0);
  }

  // Animation: --spot 0 (closed) → 1 (open). Home slides back and blurs, search comes down
  // from the top. While pulling down --spot follows the finger (spot-drag: no transition); on release
  // the CSS transition finishes the rest of the way.
  var spotOpen = false; // var: renderHome can be called before this line
  var spotHideTimer = null;
  function setSpot(v, drag = false) {
    clearTimeout(spotHideTimer);
    homeEl.classList.add("spot-active");
    spotlightEl.hidden = false;
    homeEl.classList.toggle("spot-drag", drag);
    homeEl.style.setProperty("--spot", String(v));
  }
  // While pulling: progress 0..1 (eased for a little resistance)
  function pullSpotlight(dy) {
    const p = Math.max(0, Math.min(1, dy / 150));
    setSpot(1 - (1 - p) * (1 - p), true);
  }
  function hideSpotlightLayer() {
    homeEl.classList.remove("spot-drag");
    homeEl.style.setProperty("--spot", "0");
    clearTimeout(spotHideTimer);
    spotHideTimer = setTimeout(() => {
      if (spotOpen) return;
      spotlightEl.hidden = true;
      homeEl.classList.remove("spot-active");
    }, 380);
  }

  function openSpotlight() {
    if (spotOpen || editing || page >= homePages || frame || inSettings || switcher || ccOpen) return hideSpotlightLayer();
    spotOpen = true;
    spotlightPreviousFocus = shadow.activeElement;
    if (spotlightEl.hidden) {
      setSpot(0); // opening from the shortcut: start at 0, go to 1 on the next frame
      void spotlightEl.offsetWidth;
    }
    setSpot(1);
    pagesEl.inert = dockEl.inert = $(".page-dots").inert = true;
    spotlightInput.setAttribute("aria-expanded", "true");
    renderSpotlight();
    spotlightInput.focus({ preventScroll: true });
  }

  function closeSpotlight(restoreFocus = false) {
    if (!spotOpen) return;
    spotOpen = false;
    spotlightInput.setAttribute("aria-expanded", "false");
    spotlightInput.removeAttribute("aria-activedescendant");
    spotlightInput.blur();
    hideSpotlightLayer();
    setTimeout(() => {
      if (!spotOpen) spotlightInput.value = "";
    }, 380);
    pagesEl.inert = dockEl.inert = $(".page-dots").inert = false;
    if (restoreFocus) spotlightPreviousFocus?.focus({ preventScroll: true });
    spotlightPreviousFocus = null;
  }

  spotlightInput.addEventListener("input", renderSpotlight);
  spotlightEl.addEventListener("keydown", (e) => {
    if (e.isComposing) return;
    if (e.key === "Escape") closeSpotlight(true);
    else if (e.target !== spotlightInput) return;
    else if (e.key === "ArrowDown") selectSpotlight(spotlightIndex + 1, true);
    else if (e.key === "ArrowUp") selectSpotlight(spotlightIndex - 1, true);
    else if (e.key === "Enter") spotlightResults.children[spotlightIndex]?.click();
    else return;
    e.preventDefault();
    e.stopPropagation();
  });
  $(".spotlight-cancel").addEventListener("click", () => closeSpotlight(true));
  // Swiping up closes it (follows the finger like on iPhone); tapping empty space and
  // scrolling up with the wheel / touchpad close it too.
  spotlightEl.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || !spotOpen || e.target.closest("input")) return;
    const id = e.pointerId;
    const x0 = e.clientX;
    const y0 = e.clientY;
    let active = false;
    let dy = 0;
    const move = perFrame((ev) => {
      dy = ev.clientY - y0;
      const dx = ev.clientX - x0;
      if (!active) {
        if (Math.hypot(dx, dy) < 8) return;
        if (dy > 0 || Math.abs(dx) > Math.abs(dy)) return finish(); // down / sideways: not a drag
        active = true;
        try {
          spotlightEl.setPointerCapture(id);
        } catch {}
        spotlightInput.blur();
      }
      setSpot(Math.max(0, Math.min(1, 1 + dy / 220)), true);
    });
    const onMove = (ev) => ev.pointerId === id && move(ev);
    const onUp = (ev) => {
      if (ev.pointerId !== id) return;
      move.flush();
      finish();
      if (!active) return;
      suppressClickUntil = Date.now() + 300;
      if (dy < -50 && ev.type === "pointerup") closeSpotlight(true);
      else setSpot(1);
    };
    function finish() {
      spotlightEl.removeEventListener("pointermove", onMove);
      spotlightEl.removeEventListener("pointerup", onUp);
      spotlightEl.removeEventListener("pointercancel", onUp);
    }
    spotlightEl.addEventListener("pointermove", onMove);
    spotlightEl.addEventListener("pointerup", onUp);
    spotlightEl.addEventListener("pointercancel", onUp);
  });
  // Closing by dragging doesn't count as a click on the row below; tapping empty space closes
  spotlightEl.addEventListener(
    "click",
    (e) => {
      if (Date.now() < suppressClickUntil) {
        e.stopPropagation();
        e.preventDefault();
        return;
      }
      if (e.target === spotlightEl) closeSpotlight(true);
    },
    true
  );
  spotlightEl.addEventListener(
    "wheel",
    (e) => {
      if (!spotOpen || e.deltaY < 25 || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      const list = e.target.closest(".spotlight-results");
      if (list && list.scrollTop + list.clientHeight < list.scrollHeight - 1) return; // scroll the list first
      e.preventDefault();
      closeSpotlight(true);
    },
    { passive: false }
  );
  homeEl.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && page < homePages && !editing) {
      e.preventDefault();
      e.stopPropagation();
      openSpotlight();
    }
  });

  const onHome = (app) => homeLayout.dock.includes(app.name) || homeLayout.grid.includes(app.name);

  function removeFromHome(app, btn) {
    btn.classList.add("removing");
    setTimeout(() => {
      homeLayout.dock = homeLayout.dock.filter((n) => n !== app.name);
      homeLayout.grid = homeLayout.grid.filter((n) => n !== app.name);
      saveHome();
      renderHome();
    }, 200);
  }

  function addToHome(app, btn) {
    if (onHome(app)) {
      btn.animate([{ transform: "scale(1)" }, { transform: "scale(1.12)" }, { transform: "scale(1)" }], { duration: 260 });
      return islandNote(t("home.already"), app);
    }
    homeLayout.grid.push(app.name);
    saveHome();
    renderHome();
    islandNote(t("home.added"), app);
  }

  // A short note on the Island (the Island code is below; ready by the time it's called)
  function islandNote(text, app) {
    islandToast(2000, { text, app });
  }

  function setEditing(on) {
    if (editing === on) return;
    if (!on && iconDrag) finishIconDrag();
    editing = on;
    phone.classList.toggle("editing", on);
    if (on && page === homePages) setPage(0);
  }
  $(".edit-done").addEventListener("click", () => setEditing(false));
  // Tapping empty space ends editing
  homeEl.addEventListener("click", (e) => {
    if (editing && !e.target.closest(".app, .edit-done")) setEditing(false);
  });

  // --- Pages -------------------------------------------------------------------
  // The App Library reaches the bottom of the screen: the height of the Dock and the page dots
  // is measured (--below) and the Library page extends that much further (they are hidden there).
  function measureBelow() {
    const below = homeEl.clientHeight - (pagesEl.offsetTop + pagesEl.offsetHeight);
    if (below >= 0) pagesEl.style.setProperty("--below", below + "px");
  }
  new ResizeObserver(measureBelow).observe(homeEl);

  function setPage(p, { instant = false } = {}) {
    page = Math.max(0, Math.min(homePages, p));
    if (page === homePages) {
      closeSpotlight();
      setEditing(false);
    }
    pagesEl.classList.toggle("dragging", instant);
    pagesEl.style.setProperty("--page", String(page));
    pagesEl.style.setProperty("--drag", "0px");
    homeEl.classList.toggle("on-library", page === homePages);
    if (page !== homePages) {
      closeFolder();
      if (libEl.classList.contains("searching")) setSearching(false);
    }
    for (const b of homeEl.querySelectorAll(".page-dots button")) b.classList.toggle("on", Number(b.dataset.p) === page);
  }
  homeEl.querySelector(".search-pill").addEventListener("click", (e) => {
    e.stopPropagation();
    if (Date.now() >= suppressClickUntil) openSpotlight();
  });
  homeEl.querySelector(".page-dots").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-p]");
    if (b) setPage(Number(b.dataset.p));
  });

  // Horizontal drag: change pages (the phone-dragging code hands over to this)
  let pageDrag = null;
  function startPageSwipe(e, x0) {
    pageDrag = { id: e.pointerId, x0, w: pagesEl.offsetWidth || 300 };
    pagesEl.classList.add("dragging");
    suppressClickUntil = Date.now() + 100000;
    for (const b of homeEl.querySelectorAll(".app")) b.cancelLongPress?.();
    try {
      phone.setPointerCapture(e.pointerId);
    } catch {}
  }
  function movePageSwipe(e) {
    let dx = e.clientX - pageDrag.x0;
    if ((page === 0 && dx > 0) || (page === homePages && dx < 0)) dx *= 0.3; // stretch at the edge
    pageDrag.dx = dx;
    pagesEl.style.setProperty("--drag", dx + "px");
  }
  function endPageSwipe() {
    const { dx = 0, w } = pageDrag;
    pageDrag = null;
    pagesEl.classList.remove("dragging");
    suppressClickUntil = Date.now() + 250;
    if (dx < -w * 0.18) setPage(page + 1);
    else if (dx > w * 0.18) setPage(page - 1);
    else setPage(page);
  }
  // Horizontal scrolling with a touchpad / wheel
  let wheelLock = 0;
  pagesEl.addEventListener(
    "wheel",
    (e) => {
      if (editing || Math.abs(e.deltaX) < Math.abs(e.deltaY) || Math.abs(e.deltaX) < 12) return;
      e.preventDefault();
      if (Date.now() < wheelLock) return;
      wheelLock = Date.now() + 450;
      setPage(page + (e.deltaX > 0 ? 1 : -1));
    },
    { passive: false }
  );

  // The icon itself keeps its spot in the grid; a copy follows the pointer.
  let iconDrag = null;
  const homePage = $(".home-page"); // first Home Screen page (with the widgets)
  const iconDragPreview = document.createElement("div");
  iconDragPreview.className = "icon-drag-preview";
  iconDragPreview.hidden = true;
  iconDragPreview.setAttribute("aria-hidden", "true");
  homeEl.appendChild(iconDragPreview);

  function startIconDrag(e, button) {
    if (iconDrag || !button.isConnected || rotation || ccOpen) return;
    try {
      button.setPointerCapture(e.pointerId);
    } catch {
      return;
    }
    drag = null;
    const listeners = new AbortController();
    iconDrag = {
      id: e.pointerId, x: e.clientX, y: e.clientY, button,
      name: button.dataset.appName,
      source: button.parentElement === dockEl ? "dock" : "grid",
      target: null, listeners,
    };
    const doc = button.ownerDocument;
    const options = { capture: true, signal: listeners.signal };
    doc.addEventListener("pointermove", (event) => {
      if (event.pointerId === e.pointerId) moveIconDrag(event);
    }, options);
    for (const type of ["pointerup", "pointercancel"]) {
      doc.addEventListener(type, (event) => {
        if (event.pointerId === e.pointerId) finishIconDrag(event);
      }, options);
    }
    doc.defaultView.addEventListener("blur", () => finishIconDrag(), options);
  }

  function inside(rect, x, y) {
    return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
  }

  function iconDropTarget(x, y) {
    const inDock = inside(dockEl.getBoundingClientRect(), x, y);
    const pageEl = page < homePages ? homePageEls()[page] : null;
    if (!inDock && !(pageEl && inside(pageEl.getBoundingClientRect(), x, y))) return null;
    const container = inDock ? dockEl : pageEl.querySelector(".app-grid");
    let target = null;
    let distance = Infinity;
    for (const button of container.children) {
      const bounds = button.getBoundingClientRect();
      const dx = Math.max(bounds.left - x, 0, x - bounds.right);
      const dy = Math.max(bounds.top - y, 0, y - bounds.bottom);
      const nextDistance = Math.hypot(dx, dy);
      if (nextDistance < distance) {
        target = button;
        distance = nextDistance;
      }
    }
    const list = inDock ? "dock" : "grid";
    const swap = inDock && iconDrag.source === "grid" && homeLayout.dock.length === DOCK_SIZE;
    const bounds = target?.getBoundingClientRect();
    const after = bounds && (y > bounds.bottom || x > bounds.left + bounds.width / 2);
    return { list, target, after, swap, marker: target || container };
  }

  function moveIconDrag(e) {
    const { clientX: x, clientY: y } = e;
    if (iconDragPreview.hidden) {
      if (Math.hypot(x - iconDrag.x, y - iconDrag.y) < 6) return;
      iconDragPreview.replaceChildren(iconDrag.button.querySelector(".app-icon").cloneNode(true));
      iconDragPreview.hidden = false;
      iconDrag.button.classList.add("icon-drag-source");
    }
    const bounds = homeEl.getBoundingClientRect();
    iconDragPreview.style.left = `${x - bounds.left}px`;
    iconDragPreview.style.top = `${y - bounds.top}px`;
    flipWhileDragging(x, y);
    iconDrag.target?.marker.classList.remove("icon-drop-target");
    iconDrag.target = iconDropTarget(x, y);
    iconDrag.target?.marker.classList.add("icon-drop-target");
  }

  // Holding a dragged icon at the left / right edge turns to the previous / next Home Screen page
  let flipTimer = 0;
  let flipDir = 0;
  function flipWhileDragging(x, y) {
    const r = pagesEl.getBoundingClientRect();
    const edge = Math.min(28, r.width * 0.1);
    const dir = y < r.top || y > r.bottom ? 0 : x < r.left + edge ? -1 : x > r.right - edge ? 1 : 0;
    const to = page + dir;
    if (dir === flipDir && flipTimer) return;
    clearTimeout(flipTimer);
    flipTimer = 0;
    flipDir = dir;
    if (!dir || to < 0 || to >= homePages) return;
    flipTimer = setTimeout(() => {
      flipTimer = 0;
      flipDir = 0;
      if (iconDrag) setPage(to);
    }, 600);
  }

  function finishIconDrag(e) {
    clearTimeout(flipTimer);
    flipTimer = 0;
    flipDir = 0;
    const { source, name, button, target: previousTarget } = iconDrag;
    const target = e?.type === "pointerup" && !iconDragPreview.hidden
      ? iconDropTarget(e.clientX, e.clientY) : null;
    iconDrag.listeners.abort();
    iconDrag = null;
    button.classList.remove("icon-drag-source");
    previousTarget?.marker.classList.remove("icon-drop-target");
    iconDragPreview.hidden = true;
    if (e) suppressClickUntil = Date.now() + 250;
    if (!target || target.target === button) return;
    const from = homeLayout[source];
    const to = homeLayout[target.list];
    const oldIndex = from.indexOf(name);
    const targetName = target.target?.dataset.appName;
    if (oldIndex === -1) return;
    from.splice(oldIndex, 1);
    const nextIndex = targetName ? to.indexOf(targetName) : to.length;
    if (target.swap) {
      const [displaced] = to.splice(nextIndex, 1, name);
      from.splice(oldIndex, 0, displaced);
    } else {
      to.splice(nextIndex + (targetName && target.after ? 1 : 0), 0, name);
    }
    saveHome();
    renderHome();
  }

  renderHome();
  setPage(0, { instant: true });
  let homeReady = loadHome();
  // Settings → Apps (here or in another tab) changed the list: rebuild the Home Screen and Library.
  // Apps that are gone drop out of the saved layout; un-hidden and new ones land on the Home Screen.
  chrome.storage.onChanged.addListener((changes, area) => {
    const U = globalThis.OverphoneUserApps;
    if (area === "local" && U && (U.CUSTOM_KEY in changes || U.HIDDEN_KEY in changes)) homeReady = loadHome();
  });

  // --- Island -------------------------------------------------------------------
  // Normally a small black pill. While an app opens it shows its name and loading; while media plays,
  // sound bars. A click opens the menu: reload, rotate, window, settings
  // (and play/pause when there is media).
  // media: the open app's media (reported by frame-mobile.js); background apps keep theirs in their recents entries
  const island = { loading: false, media: { active: false }, toastTimer: null, menu: false };
  let menuCloseTimer = null;

  function renderIsland() {
    const c = islandEl.classList;
    const src = islandSrc(); // the app playing in the background (Spotify) first, otherwise the open app's media
    const med = src?.media;
    const fromBg = !!src && src.frame !== frame;
    if (island.menu && !med) island.menu = false; // the Island opens only when there is media
    const toast = !!island.toastTimer && !island.menu;
    // A running timer / focus session (Clock app) takes the small Island: icon + countdown
    const cd = clockState ? countdown() : null;
    const showCount = !!cd && !island.loading && !island.menu && !toast;
    c.toggle("count", showCount);
    c.toggle("count-break", showCount && cd.kind === "pm" && cd.phase !== "focus");
    if (showCount) islandCountEl.textContent = countText(cd.end);
    c.toggle("loading", island.loading);
    c.toggle("media", !!med);
    c.toggle("paused", !!med && !med.playing);
    c.toggle("bgsrc", fromBg);
    c.toggle("has-now", !!med && island.menu);
    c.toggle("toast", toast);
    c.toggle("menu-open", island.menu);
    phone.classList.toggle("island-big", toast || island.menu); // fade the clock / icons
    // Icon: the app being opened; with media, the media's app
    const note = toast ? island.note : null;
    const iconApp = showCount
      ? clockApp()
      : note
      ? note.app
      : toast || island.loading || !src
      ? currentApp
      : src.app;
    if (iconApp) paintIcon(islandIconEl, iconApp);
    else paintIcon(islandIconEl, inSettings ? SETTINGS_APP : { name: "T", icon: "◉", color: "#2a2c33" });
    islandTextEl.textContent = island.menu
      ? appName(src?.app) || appName(currentApp) || (inSettings ? t("set.title") : t("phone.name"))
      : toast
      ? note?.text || appName(currentApp) || ""
      : med
      ? med.playing
        ? med.title || t("media.playing")
        : t("media.paused")
      : "";
    islandIconEl.title = fromBg ? t("media.openApp", { app: appName(src.app) }) : "";
    islandPlayBtn.innerHTML = med?.playing ? ICONS.pause : ICONS.play;
    if (med && island.menu) renderNow();
    // keep the progress bar moving while the card is open
    const wantTimer = !!med && island.menu;
    if (wantTimer && !nowTimer) nowTimer = setInterval(() => renderNow(), 500);
    if (!wantTimer && nowTimer) {
      clearInterval(nowTimer);
      nowTimer = null;
    }
  }

  // note: { text, app } — a short note instead of the app name (e.g. "added to Home Screen")
  function islandToast(ms = 1800, note = null) {
    island.note = note;
    clearTimeout(island.toastTimer);
    island.toastTimer = setTimeout(() => {
      island.toastTimer = null;
      renderIsland();
    }, ms);
    renderIsland();
  }

  function setMenu(open) {
    island.menu = open;
    clearTimeout(menuCloseTimer);
    if (open) sendToIsland("media-state"); // fetch the current position / artwork
    renderIsland();
  }

  islandPillEl.addEventListener("click", (e) => {
    if (e.target.closest("button")) return;
    // With the menu open, click the icon of the app playing in the background: return to that app
    const src = islandSrc();
    if (island.menu && src && src.frame !== frame && e.target.closest(".island-icon, .island-text")) {
      setMenu(false);
      return openApp(src.app);
    }
    // A countdown with nothing playing: the Island opens the Clock app
    if (!island.menu && !src && islandEl.classList.contains("count")) {
      if (phone.classList.contains("locked")) return; // not past the lock screen
      const app = clockApp();
      return app && openApp(app);
    }
    if (!island.menu && !src) return; // with nothing playing the Island doesn't open (quick actions are in Control Center)
    setMenu(!island.menu);
  });
  islandPlayBtn.addEventListener("click", () => sendToIsland("media-toggle"));
  $(".island-kill").addEventListener("click", () => {
    killBg();
    setMenu(false);
  });

  // --- Island countdown (Clock app's timer and focus sessions) -----------------------------
  // The Clock app keeps its state as timestamps in chrome.storage.local, so the phone can show the
  // countdown while another app is open (or the Clock app is closed). When time runs out and the Clock
  // app isn't open to ring itself, the phone finishes the step the same way the app would and chimes.
  const CLOCK_KEY = "telefonClock";
  const POMO = { focus: 25 * 60e3, short: 5 * 60e3, long: 15 * 60e3 };
  // var: renderIsland can run before this point while the phone is being set up
  var clockState = null;
  var countTimer = null;
  var expiryTimer = null;
  var islandCountEl = document.createElement("span");
  islandCountEl.className = "island-count";
  islandIconEl.after(islandCountEl);
  const clockApp = () => apps.find((a) => a.name === "Clock" && a.local) || null;

  // The countdown that ends first; none while the Clock app itself is on screen
  function countdown() {
    const s = clockState;
    if (!s || (!open && !minimized)) return null;
    const app = clockApp();
    if (!app || (currentApp === app && phone.classList.contains("in-app") && !switcher)) return null;
    const list = [];
    if (s.tm?.running && Number.isFinite(s.tm.end)) list.push({ kind: "tm", end: s.tm.end });
    if (s.pm?.running && Number.isFinite(s.pm.end)) list.push({ kind: "pm", end: s.pm.end, phase: s.pm.phase });
    list.sort((a, b) => a.end - b.end);
    return list[0] || null;
  }
  function countText(end) {
    const sec = Math.max(0, Math.ceil((end - Date.now()) / 1000));
    const h = Math.floor(sec / 3600);
    const mm = Math.floor(sec / 60) % 60;
    const ss = String(sec % 60).padStart(2, "0");
    return h ? `${h}:${String(mm).padStart(2, "0")}:${ss}` : `${mm}:${ss}`;
  }
  function chime() {
    try {
      audioCtx ??= new AudioContext();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const t0 = audioCtx.currentTime + 0.01;
      for (const [f, at, len] of [[880, 0, 0.35], [1109, 0.15, 0.35], [1319, 0.3, 0.6], [880, 1, 0.35], [1109, 1.15, 0.35], [1319, 1.3, 0.6]]) {
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.frequency.value = f;
        g.gain.setValueAtTime(0, t0 + at);
        g.gain.linearRampToValueAtTime(0.18, t0 + at + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + at + len);
        o.connect(g).connect(audioCtx.destination);
        o.start(t0 + at);
        o.stop(t0 + at + len + 0.05);
      }
    } catch {}
  }
  // Time ran out: give the Clock app (if open, it ticks every 50 ms) a moment to ring itself first
  function onExpired() {
    if (expiryTimer) return;
    expiryTimer = setTimeout(async () => {
      expiryTimer = null;
      const s = (await chrome.storage.local.get(CLOCK_KEY))[CLOCK_KEY];
      if (!s || (!open && !minimized)) return;
      const now = Date.now();
      let text = null;
      if (s.tm?.running && s.tm.end <= now) {
        Object.assign(s.tm, { running: false, left: 0, total: 0 });
        text = t("clock.timerDone");
      }
      if (s.pm?.running && s.pm.end <= now && POMO[s.pm.phase]) {
        const was = s.pm.phase;
        if (was === "focus") {
          s.pm.done = (s.pm.done || 0) + 1;
          s.pm.phase = s.pm.done % 4 === 0 ? "long" : "short";
        } else s.pm.phase = "focus";
        Object.assign(s.pm, { running: false, left: POMO[s.pm.phase] });
        text ??= t(was === "focus" ? "clock.focusDone" : "clock.breakDone");
      }
      if (!text) return; // the Clock app already handled it
      await chrome.storage.local.set({ [CLOCK_KEY]: s });
      chime();
      islandToast(4000, { text, app: clockApp() });
    }, 1500);
  }
  function syncCount() {
    const cd = countdown();
    if (cd && cd.end <= Date.now()) onExpired();
    const want = !!cd;
    if (want && !countTimer) countTimer = setInterval(syncCount, 1000);
    if (!want && countTimer) {
      clearInterval(countTimer);
      countTimer = null;
    }
    renderIsland();
  }
  chrome.storage.local.get(CLOCK_KEY).then((r) => {
    clockState = r[CLOCK_KEY] || null;
    syncCount();
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local" || !(CLOCK_KEY in changes)) return;
    clockState = changes[CLOCK_KEY].newValue || null;
    syncCount();
  });

  // "Now playing" card (when the Island opens with media): artwork, track, progress, large buttons.
  // If an app is playing in the background (Spotify), that one is always controlled.
  const nowEl = $(".island-now");
  const nowBarEl = $(".now-bar");
  let nowTimer = null;

  const fmtTime = (s) => {
    if (!Number.isFinite(s) || s < 0) return "";
    s = Math.floor(s);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  };

  // Estimate the current position from the last reported one (reports come once a second)
  function livePos(med) {
    if (!Number.isFinite(med.pos)) return null;
    const p = med.playing ? med.pos + (Date.now() - med.at) / 1000 : med.pos;
    return Number.isFinite(med.dur) ? Math.min(med.dur, p) : p;
  }

  function renderNow() {
    const src = islandSrc();
    const med = src?.media;
    if (!med) return;
    $(".now-title").textContent = med.title || appName(src.app);
    $(".now-artist").textContent = med.artist || appName(src.app);
    const artEl = $(".now-art");
    if (med.art) {
      artEl.style.background = `url("${med.art.replace(/"/g, "%22")}") center / cover no-repeat, #222`;
      artEl.innerHTML = "";
      artEl.classList.remove("has-logo");
    } else paintIcon(artEl, src.app);
    const pos = livePos(med);
    const hasBar = pos !== null && Number.isFinite(med.dur) && med.dur > 0;
    nowEl.classList.toggle("no-bar", !hasBar);
    nowBarEl.style.setProperty("--p", hasBar ? String(pos / med.dur) : "0");
    $(".now-cur").textContent = hasBar ? fmtTime(pos) : "";
    $(".now-dur").textContent = hasBar ? fmtTime(med.dur) : "";
    nowEl.classList.toggle("playing", !!med.playing);
    const playIcon = med.playing ? "pause" : "play";
    const playBtn = nowEl.querySelector(".now-play");
    if (playBtn.dataset.icon !== playIcon) {
      playBtn.dataset.icon = playIcon;
      playBtn.innerHTML = ICONS[playIcon];
    }
    for (const b of nowEl.querySelectorAll('[data-now="prev"], [data-now="next"]')) b.disabled = !med.tracks;
  }

  nowEl.addEventListener("click", (e) => {
    const act = e.target.closest("[data-now]")?.dataset.now;
    if (act === "play") sendToIsland("media-toggle");
    if (act === "prev") sendToIsland("media-prev");
    if (act === "next") sendToIsland("media-next");
  });
  nowBarEl.addEventListener("pointerdown", (e) => {
    const med = islandSrc()?.media;
    if (!med || !Number.isFinite(med.dur)) return;
    const r = nowBarEl.getBoundingClientRect();
    const t = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * med.dur;
    med.pos = t;
    med.at = Date.now();
    sendToIsland("media-seekto", t);
    renderNow();
  });
  // Close the menu shortly after the mouse leaves the Island
  islandEl.addEventListener("pointerleave", () => {
    if (island.menu) menuCloseTimer = setTimeout(() => setMenu(false), 2500);
  });
  islandEl.addEventListener("pointerenter", () => clearTimeout(menuCloseTimer));
  // Close the menu when another part of the phone is clicked
  phone.addEventListener("pointerdown", (e) => {
    if (island.menu && !e.target.closest(".island")) setMenu(false);
  });

  // Quick actions (from Control Center)
  function quickAction(act) {
    if (act === "reload" && currentApp) openApp(currentApp, null, { fresh: true });
    if (act === "rotate") {
      autoLandscape = false; // the user rotated it themselves; leave it alone when returning to Home
      setLandscape(!landscape);
    }
    if (act === "pip") togglePip();
    if (act === "settings") openSettings();
    setMenu(false);
  }

  // --- App screen (iframe) ------------------------------------------------------
  // Back: the iframe is from another site, so we can't reach its history directly.
  // But the top window's history.back() also undoes navigation inside the iframe.
  // frame-mobile.js reports every page load and in-site navigation, so we know how many
  // steps back are possible. At 0 the back gesture does nothing, and the actual page below
  // never goes back. Leaving the app is what "swipe up" is for.
  let frame = null;
  let currentUrl = null; // address of the page open in the iframe (reported by frame-mobile.js)
  let currentApp = null;
  let inSettings = false;
  let steps = 0; // number of steps back possible inside the iframe
  let goingBack = false;
  let scriptAlive = false; // whether frame-mobile.js is running in this iframe
  let pageLoads = 0;
  let appCanBack = false; // the site has its own "back" (an open chat in WhatsApp etc.)
  // when frame-mobile.js fits a desktop site to the phone, the iframe gets data-narrow: no scaling

  // Apps open in the background (see "Apps open in the background" below), newest first:
  // { app, frame, url, steps, pageLoads, scriptAlive, bars, canBack, media }
  const MAX_ALIVE = 4; // including the open one
  const recents = [];

  // An app that plays in the background (background: true in apps.js, e.g. Spotify): it isn't muted
  // when it moves to the background and keeps playing; controlled from the Island. Even if the site sends
  // no media info (e.g. it hasn't played yet) it stays on the Island: the play button can start it.
  const bgSess = () => recents.find((x) => x.app.background) || null;

  function killBg() {
    const s = bgSess();
    if (s) dropSession(s);
    renderIsland();
  }

  // --- The app iframe and talking to it --------------------------------------------
  // USE_SHELL (top of the file): the iframe opens the extension's shell page and the site opens inside it;
  // messages travel only over a private channel (MessageChannel) that only the two of them know.
  // When off, the iframe opens the site directly; messages arrive through this window's "message" event.
  const frameInfo = new WeakMap(); // iframe → { url, desktop, token, port, bg }
  const SHELL_URL = chrome.runtime.getURL("content/shell.html");

  // The last known edge color of each app. While an app opens, the background starts in this color,
  // not white: once the loading screen fades and until the site reports its color, no white line shows
  // on the rounded edge of the growing app (it was visible on dark sites like X).
  const APP_BG_KEY = "telefonAppBg";
  let appBg = {};
  chrome.storage.local.get(APP_BG_KEY).then((r) => (appBg = r[APP_BG_KEY] || {}), () => {});
  let appBgTimer = 0;
  function rememberBg(app, color) {
    if (!app || appBg[app.name] === color) return;
    appBg[app.name] = color;
    clearTimeout(appBgTimer);
    appBgTimer = setTimeout(() => chrome.storage.local.set({ [APP_BG_KEY]: appBg }).catch(() => {}), 1000);
  }

  function makeAppFrame(app, url) {
    const el = document.createElement("iframe");
    el.className = "app-frame";
    el.allow = "autoplay; fullscreen; encrypted-media; picture-in-picture; clipboard-write";
    const bg = safeColor(appBg[app.name]) || "";
    if (bg) el.style.backgroundColor = bg;
    if (USE_SHELL) {
      const token = crypto.randomUUID();
      frameInfo.set(el, { url, desktop: !!app.desktop, token, port: null, bg });
      el.src = `${SHELL_URL}#t=${token}`; // Before adding it to the DOM: doesn't add a history entry
      // The channel is set up again every time the shell loads (first open, moving to the separate window)
      el.addEventListener("load", () => connectShell(el));
      return el;
    }
    // frame-mobile.js recognizes our own iframe by this name. Apps opened with a desktop
    // identity (e.g. WhatsApp Web) get "-desktop" added so it doesn't imitate a mobile browser.
    el.name = app.desktop ? "telefon-app-desktop" : "telefon-app";
    // Some sites redirect the whole tab to themselves when they notice they are in an iframe.
    // We don't grant "allow-top-navigation", so the page below stays where it is.
    el.sandbox =
      "allow-scripts allow-same-origin allow-forms allow-popups " +
      "allow-popups-to-escape-sandbox allow-modals allow-presentation " +
      "allow-storage-access-by-user-activation";
    el.src = url; // Before adding it to the DOM: the first load doesn't add a history entry
    el.addEventListener("load", () => onAppLoad(el));
    return el;
  }

  function connectShell(el) {
    const info = frameInfo.get(el);
    if (!info || !el.contentWindow) return;
    info.port?.close();
    const ch = new MessageChannel();
    info.port = ch.port1;
    ch.port1.onmessage = (ev) => handleFrameMsg(el, ev.data);
    // A reloaded shell opens the app on the page it was on
    const url = el === frame ? currentUrl : recents.find((x) => x.frame === el)?.url;
    try {
      el.contentWindow.postMessage(
        { __telefonShell: info.token, url: url || info.url, desktop: info.desktop, bg: el.style.backgroundColor || info.bg },
        new URL(SHELL_URL, location.href).origin,
        [ch.port2]
      );
    } catch {}
  }

  // The site's page loaded (a "frameload" message from the shell, or the iframe's load event directly)
  function onAppLoad(el) {
    if (el !== frame) return; // an app moved to the background
    setLoading(false);
    if (!scriptAlive) countPageLoad();
  }

  function postTo(f, cmd, value) {
    try {
      if (USE_SHELL) frameInfo.get(f)?.port?.postMessage({ cmd, value });
      else f?.contentWindow?.postMessage({ __telefonCmd: cmd, value }, "*");
    } catch {}
  }

  function sendToFrame(cmd, value) {
    postTo(frame, cmd, value);
  }

  // Media of the open app and of the background app. island.media: the open app's.
  const fgMedia = () =>
    frame && (island.media.active || currentApp?.background) ? { media: island.media, app: currentApp, frame } : null;
  const bgMedia = () => {
    const b = bgSess();
    if (b && !b.media) b.media = { ...NO_MEDIA };
    return b ? { media: b.media, app: b.app, frame: b.frame } : null;
  };

  // Control Center: whichever is playing (the open app if both are)
  function mediaSrc() {
    const f = fgMedia();
    if (f?.media.playing) return f;
    return bgMedia() || f;
  }

  // Island: the app playing in the background (Spotify) if any, always; controllable while another app is open
  function islandSrc() {
    return bgMedia() || fgMedia();
  }

  function sendToMedia(cmd, value) {
    postTo(mediaSrc()?.frame || frame, cmd, value);
  }

  function sendToIsland(cmd, value) {
    postTo(islandSrc()?.frame || frame, cmd, value);
  }

  const NO_MEDIA = { active: false, playing: false, title: "", artist: "", art: "", tracks: false };

  function updateViews() {
    if (frame || inSettings) closeSpotlight();
    phone.classList.toggle("in-app", !!frame);
    phone.classList.toggle("in-settings", inSettings);
    renderIsland();
  }

  // Page load (when frame-mobile.js isn't running, e.g. in the separate window)
  function countPageLoad() {
    pageLoads++;
    if (pageLoads === 1) return; // first open
    if (goingBack) wentBack();
    else steps++;
  }

  // Navigation reports from frame-mobile.js:
  //  "push"     → new history entry: one step forward
  //  "replace"  / "reload" → no entry added: don't count
  //  "traverse" → went back (or, rarely, forward)
  function wentBack() {
    goingBack = false;
    steps = Math.max(0, steps - 1);
  }

  function onNavigate(kind) {
    if (kind === "traverse" || goingBack) return wentBack();
    if (kind === "push") steps++;
  }

  function setLoading(on) {
    appViewEl.classList.toggle("loading", on);
    island.loading = on;
    renderIsland();
  }

  // --- Apps open in the background ---------------------------------------------
  // Going Home or switching to another app doesn't close the app: its iframe is hidden and
  // waits in the background (MAX_ALIVE apps at most). Coming back continues where it was.
  // A backgrounded app's video / audio is paused (except apps with background: true).
  // (MAX_ALIVE and recents are above, next to the app screen variables.)

  const stash = () => ({
    app: currentApp,
    frame,
    url: currentUrl,
    steps,
    pageLoads,
    scriptAlive,
    bars,
    canBack: appCanBack,
    media: island.media,
  });
  const allSessions = () => (frame ? [stash(), ...recents] : [...recents]);

  function restore(sess) {
    clearTimeout(sess.parkTimer);
    sess.frame.classList.remove("parked", "closing", "card", "no-anim");
    sess.frame.style.borderRadius = "";
    currentApp = sess.app;
    frame = sess.frame;
    currentUrl = sess.url;
    steps = sess.steps;
    pageLoads = sess.pageLoads;
    scriptAlive = sess.scriptAlive;
    appCanBack = !!sess.canBack;
    island.media = sess.media || { ...NO_MEDIA };
    goingBack = false;
    setBars(sess.bars?.top, sess.bars?.bottom);
    sendToFrame("media-resume");
  }

  // Move the open app to the background (animate: stay visible for a while as it shrinks to its icon)
  function park(animate) {
    const sess = stash();
    // Apps playing in the background (Spotify) aren't muted; they are controlled from the Island
    if (!sess.app.background) sendToFrame("media-suspend");
    const el = frame;
    if (animate) {
      el.classList.add("closing");
      sess.parkTimer = setTimeout(() => {
        el.classList.remove("closing", "card", "no-anim");
        el.style.borderRadius = "";
        fitEl(el, sess.app);
        el.classList.add("parked");
      }, APP_ZOOM_MS);
    } else el.classList.add("parked");
    recents.unshift(sess);
    // Out of room: the oldest closes; the app playing in the background (Spotify) last
    while (recents.length > MAX_ALIVE - 1) {
      const playing = bgSess();
      const victim = [...recents].reverse().find((x) => x !== playing) || recents[recents.length - 1];
      dropSession(victim);
    }
  }

  function dropSession(sess) {
    const i = recents.indexOf(sess);
    if (i >= 0) recents.splice(i, 1);
    clearTimeout(sess.parkTimer);
    sess.frame.remove();
    renderIsland(); // if it was the app playing in the background, clear the Island
  }

  function dropRecents() {
    for (const sess of [...recents]) dropSession(sess);
  }

  // url: a specific page of the app (e.g. where it was when carried over from another tab)
  // fresh: open from the start even if it is open in the background (Reload)
  function openApp(app, url = null, { fresh = false } = {}) {
    if (frame && currentApp === app && !url && !fresh) return closeSettings();
    const waiting = recents.find((x) => x.app === app);
    closeApp(app);
    closeSettings();
    if (waiting && (fresh || url)) dropSession(waiting);
    else if (waiting) return resume(waiting);
    currentApp = app;
    // An address from outside (when carried over from another tab) is checked again
    currentUrl = safeUrl(url) || app.url;
    // Games are pages inside the extension (local: true in apps.js)
    if (app.local && !/^[a-z-]+:/.test(currentUrl)) currentUrl = chrome.runtime.getURL(currentUrl);
    // The shell needs an absolute address (the shell is on another origin)
    currentUrl = new URL(currentUrl, location.href).href;
    frame = makeAppFrame(app, currentUrl);
    setBars(null);
    steps = 0;
    pageLoads = 0;
    goingBack = false;
    scriptAlive = false;
    appCanBack = false;
    paintIcon(splashEl, app);
    zoomFromIcon(app);
    appViewEl.appendChild(frame);
    fitFrame();
    setLoading(true);
    appShown(app);
  }

  // The app came on screen (just opened or back from the background)
  function appShown(app) {
    updateViews();
    islandToast();
    // Apps played in landscape (landscape: true in apps.js) rotate the phone by themselves.
    if (app.landscape && !landscape) {
      autoLandscape = true;
      setLandscape(true);
    } else {
      updateWide();
    }
  }

  // Return to the background app: the iframe as it was, on the page it was on
  function resume(sess) {
    const i = recents.indexOf(sess);
    if (i >= 0) recents.splice(i, 1);
    restore(sess);
    const app = sess.app;
    zoomFromIcon(app);
    fitFrame();
    setLoading(false);
    updateViews();
    if (app.landscape && !landscape) {
      autoLandscape = true;
      setLandscape(true);
    } else {
      updateWide();
    }
    return frame;
  }

  // next: the app that opens right after; if it is landscape too, the phone doesn't turn back to portrait.
  // destroy: close without moving to the background (the iframe is removed)
  function closeApp(next = null, { destroy = false } = {}) {
    // When going Home the iframe stays on screen until the closing animation ends
    // (otherwise the shrinking window turns all white), then it hides and waits in the background.
    const old = frame;
    if (old && (destroy || pipWin)) old.remove();
    else if (old) {
      if (!next && currentApp) zoomFromIcon(currentApp);
      park(!next && open);
    }
    frame = null;
    currentApp = null;
    steps = 0;
    setBars(null);
    island.media = { ...NO_MEDIA };
    clearTimeout(island.toastTimer);
    island.toastTimer = null;
    if (immersive) exitImmersive();
    if (autoLandscape && !next?.landscape) {
      autoLandscape = false;
      setLandscape(false);
    } else if (!next) {
      updateWide();
    }
    setLoading(false);
    updateViews();
  }

  // Sites that fall apart on a narrow screen (minWidth in apps.js) are drawn at that width and scaled down.
  // If frame-mobile.js fitted the site to the phone (data-narrow on the iframe) it isn't scaled, only
  // drawn as small as the zoom in apps.js (e.g. Spotify).
  // extra: a transform to put before it (recent apps card, swiping), k: extra scaling
  function fitScale(app, el) {
    if (el?.dataset.narrow) return Math.min(1, app?.zoom || 1);
    const min = app?.minWidth;
    const w = appViewEl.offsetWidth;
    return min && w && w < min ? w / min : 1;
  }
  function fitEl(el, app, extra = "", k = 1) {
    const s = fitScale(app, el);
    el.style.width = s < 1 ? `${100 / s}%` : "";
    el.style.height = s < 1 ? `${100 / s}%` : "";
    el.style.transformOrigin = "0 0";
    const sc = s * k;
    el.style.transform = extra || sc !== 1 ? `${extra} scale(${sc})` : "";
  }
  function fitFrame() {
    if (frame) fitEl(frame, currentApp);
  }
  window.addEventListener("resize", () => requestAnimationFrame(fitFrame));

  // The app screen opens by growing from its icon and shrinks back into it when closing.
  const APP_ZOOM_MS = 460;
  function zoomFromIcon(app, el = appViewEl) {
    const icon = iconOf.get(app);
    const box = el.parentElement.getBoundingClientRect();
    const r = icon?.getBoundingClientRect();
    if (!r || !r.width || !box.width) {
      el.style.transformOrigin = "";
      return;
    }
    // The screen card may be rotated / scaled; compute with the ratio
    const sx = el.parentElement.offsetWidth / box.width;
    const sy = el.parentElement.offsetHeight / box.height;
    const x = (r.left + r.width / 2 - box.left) * sx;
    const y = (r.top + r.height / 2 - box.top) * sy;
    el.style.transformOrigin = `${x}px ${y}px`;
  }

  function openSettings() {
    if (!settingsBuilt) {
      settingsNav = Home.createSettingsView(settingsEl, state, applySettings);
      settingsBuilt = true;
    } else if (!inSettings) settingsNav?.reset(); // reopening starts on the root list
    if (!inSettings) zoomFromIcon(SETTINGS_APP, settingsEl);
    inSettings = true;
    updateViews();
  }

  function closeSettings() {
    if (inSettings) zoomFromIcon(SETTINGS_APP, settingsEl); // shrink into its icon
    inSettings = false;
    updateViews();
  }

  function goHome() {
    closeSpotlight();
    closeApp();
    closeSettings();
  }

  // Back: Settings closes first; in an app, one step back in the iframe's history.
  // With nowhere to go back to, nothing happens (swipe up to leave the app).
  function goBack() {
    // In Settings, back leaves a page first (like "‹ Settings"), then closes Settings
    if (inSettings) return settingsNav?.back() || closeSettings();
    // The site's own back first (close the chat in WhatsApp, the library in Spotify)
    if (frame && appCanBack) return sendToFrame("app-back");
    if (!frame || steps <= 0 || goingBack) return nudge();
    goingBack = true;
    // In the separate window the iframe's history belongs to that window.
    (pipWin || window).history.back();
    setTimeout(() => (goingBack = false), 3000); // don't get stuck if no report comes
  }

  // A small "can't" shake when there is nowhere to go back to
  function nudge() {
    indicatorEl.classList.remove("nudge");
    void indicatorEl.offsetWidth;
    indicatorEl.classList.add("nudge");
  }

  // --- Checking incoming data -------------------------------------------------------------------
  // The site in the iframe (could be any page opened in the phone) can write the message contents
  // however it likes: none of them is trusted blindly.
  // Address: only http(s) and the extension's own pages (games). Otherwise a site could report a
  // "javascript:" address and run code in another tab when the phone is carried there.
  const EXT_ORIGIN = new URL(chrome.runtime.getURL(""), location.href).origin;
  function safeUrl(raw) {
    if (!raw) return null;
    try {
      const u = new URL(String(raw), location.href);
      if (u.protocol === "https:" || u.protocol === "http:" || u.origin === EXT_ORIGIN) return u.href;
    } catch {}
    return null;
  }
  // Artwork: only http(s) or an embedded image
  function safeArt(raw) {
    const s = String(raw || "");
    if (/^data:image\/(png|jpe?g|gif|webp|avif);/i.test(s)) return s;
    const u = safeUrl(s);
    return u && /^https?:/i.test(u) ? u : "";
  }
  // Color: only rgb()/rgba() or #hex (it is written into CSS)
  const safeColor = (c) =>
    typeof c === "string" && /^(rgba?\(\s*[\d.]+%?\s*(,\s*[\d.]+%?\s*){2,3}\)|#[0-9a-f]{3,8})$/i.test(c.trim())
      ? c.trim()
      : null;
  const text = (s, max = 300) => String(s ?? "").slice(0, max);

  // Messages from the iframe (frame-mobile.js)
  function readMedia(msg) {
    return {
      active: !!msg.active,
      playing: !!msg.playing,
      title: text(msg.title),
      artist: text(msg.artist),
      art: safeArt(msg.art),
      pos: typeof msg.pos === "number" ? msg.pos : null,
      dur: typeof msg.dur === "number" ? msg.dur : null,
      at: Date.now(), // when the position was measured (the progress bar continues from here)
      tracks: !!msg.tracks,
      volume: typeof msg.volume === "number" ? msg.volume : undefined,
    };
  }

  // whether frame-mobile.js fitted the site to the phone (a mark on the iframe; used for cards too)
  function setNarrow(el, ok) {
    if (ok) el.dataset.narrow = "1";
    else delete el.dataset.narrow;
  }

  // --- Top and bottom bar color ----------------------------------------------------
  // The status bar and the strip of the bar at the bottom take the color of the site's top / bottom edge
  // (measured by frame-mobile.js). Text and bar color are light or dark to match the background.
  let bars = null; // { top, bottom }
  const isLight = (rgb) => {
    const [r, g, b] = (rgb.match(/\d+/g) || [0, 0, 0]).map(Number);
    return 0.299 * r + 0.587 * g + 0.114 * b > 150;
  };
  function setBars(top, bottom) {
    top = safeColor(top);
    bottom = safeColor(bottom);
    bars = top && bottom ? { top, bottom } : null;
    if (!bars) {
      phone.style.removeProperty("--bar-top");
      phone.style.removeProperty("--bar-bottom");
      phone.classList.remove("bar-top-light", "bar-bottom-light");
      return;
    }
    phone.style.setProperty("--bar-top", top);
    phone.style.setProperty("--bar-bottom", bottom);
    phone.classList.toggle("bar-top-light", isLight(top));
    phone.classList.toggle("bar-bottom-light", isLight(bottom));
    // The iframe's white background showed as a thin line on the rounded edge of a shrinking card
    // (the site is drawn in a separate layer and the edges shift by half a pixel): the background takes the site's color
    if (frame) {
      frame.style.backgroundColor = top;
      appViewEl.style.setProperty("--app-bg", top); // in place of the site hidden in glass mode
      postTo(frame, "shell-bg", top);
      rememberBg(currentApp, top);
    }
  }

  // The old way (USE_SHELL off): messages come to this window, and we check which iframe sent them
  function onFrameMessage(e) {
    if (USE_SHELL || !e.source) return;
    const el = [frame, ...recents.map((x) => x.frame)].find((f) => f && f.contentWindow === e.source);
    if (el) handleFrameMsg(el, e.data);
  }

  // el: the app iframe the message came from (the open one or a background one)
  function handleFrameMsg(el, data) {
    if (!el.isConnected) return;
    if (data?.__telefon === "frameload") return onAppLoad(el);
    if (el !== frame) {
      // A background app can change pages and play too (Spotify): keep its entry up to date
      const sess = recents.find((x) => x.frame === el);
      const m = data;
      const t = m?.__telefon;
      if (!sess || !t) return;
      if (safeUrl(m.url) && ["url", "load", "push"].includes(t)) sess.url = safeUrl(m.url);
      if (t === "colors") sess.bars = { top: m.top, bottom: m.bottom };
      if (t === "narrow-ok") setNarrow(sess.frame, !!m.value);
      if (t === "appback") sess.canBack = !!m.can;
      if (t === "media") {
        const vol = sess.media?.volume;
        sess.media = readMedia(m);
        if (sess.media.volume === undefined) sess.media.volume = vol;
        renderIsland();
      }
      return;
    }
    const msg = data;
    const type = msg && msg.__telefon;
    if (!type) return;
    const msgUrl = safeUrl(msg.url);
    switch (type) {
      case "narrow-ok":
        setNarrow(frame, !!msg.value);
        fitFrame();
        break;
      case "appback":
        appCanBack = !!msg.can;
        break;
      case "url":
        if (msgUrl) currentUrl = msgUrl;
        break;
      case "load":
        if (msgUrl) currentUrl = msgUrl;
        if (!scriptAlive) {
          scriptAlive = true; // the app's first page
          if (pendingMedia) {
            postTo(frame, "media-restore", pendingMedia);
            pendingMedia = null;
          }
          break;
        }
        // If the kind is unknown (older browser), assume a new entry
        onNavigate(msg.kind || "push");
        break;
      case "push":
        if (msgUrl) currentUrl = msgUrl;
        onNavigate("push");
        break;
      case "pop":
        wentBack(); // back (our gesture or the site itself)
        break;
      case "media": {
        const m = readMedia(msg);
        if (m.volume === undefined) m.volume = island.media.volume;
        island.media = m;
        renderIsland();
        break;
      }
      case "colors":
        setBars(msg.top, msg.bottom);
        break;
      case "fullscreen":
        if (msg.on) enterImmersive(msg.landscape);
        else exitImmersive();
        break;
      case "orientation":
        if (immersive && msg.landscape !== null) setLandscape(!!msg.landscape);
        break;
    }
  }
  window.addEventListener("message", onFrameMessage);

  // At most one call per frame: with high-rate mice (500-1000 Hz), instead of writing styles and
  // measuring on every event, the last position is handled on the next frame. flush(): run the
  // pending one right away (so the last position isn't lost before release).
  function perFrame(fn) {
    let args = null;
    let raf = 0;
    const run = () => {
      raf = 0;
      const a = args;
      args = null;
      if (a) fn(...a);
    };
    const f = (...a) => {
      args = a;
      if (!raf) raf = requestAnimationFrame(run);
    };
    f.flush = () => {
      if (raf) cancelAnimationFrame(raf);
      run();
    };
    return f;
  }

  // --- Gestures -------------------------------------------------------------------
  // Mouse drag gestures. So that pointerdown doesn't start dragging the phone
  // the event is stopped here.
  function gesture(el, { move, end }) {
    const start = (e) => {
      if (e.button !== 0 || locked) return; // while locked the gesture unlocks (startUnlock)
      e.preventDefault();
      e.stopPropagation();
      el.setPointerCapture(e.pointerId);
      const id = e.pointerId;
      const x0 = e.clientX;
      const y0 = e.clientY;
      const step = perFrame(move);
      const onMove = (ev) => ev.pointerId === id && step(ev.clientX - x0, ev.clientY - y0);
      const onUp = (ev) => {
        if (ev.pointerId !== id) return;
        step.flush();
        el.removeEventListener("pointermove", onMove);
        el.removeEventListener("pointerup", onUp);
        el.removeEventListener("pointercancel", onUp);
        end(ev.clientX - x0, ev.clientY - y0, ev.type === "pointercancel");
      };
      el.addEventListener("pointermove", onMove);
      el.addEventListener("pointerup", onUp);
      el.addEventListener("pointercancel", onUp);
    };
    el.addEventListener("pointerdown", start);
    return start;
  }

  const HOME_SWIPE = 28; // px up
  const BACK_SWIPE = 45; // px right (left edge) / sideways on the bar: switch apps

  function swipeIntent(dx, dy) {
    if (-dy >= HOME_SWIPE && -dy > Math.abs(dx)) return "home";
    if (Math.abs(dx) >= BACK_SWIPE && Math.abs(dx) > Math.abs(dy)) return dx > 0 ? "prev" : "next";
    return null;
  }

  // While pulling up the open screen follows the finger and shrinks; on release it either goes Home
  // or settles back (like on iPhone). In an app what shrinks is the iframe itself:
  // holding continues into the recent apps card from the same place, without a jump.
  const liveView = () => (frame ? appViewEl : inSettings ? settingsEl : null);
  let swipe = null; // { el, app }: the app following the finger

  function followSwipe(view, dx, dy) {
    const up = Math.max(0, -dy);
    const p = Math.min(1, up / 300);
    if (view === appViewEl && frame) {
      if (!swipe) swipe = { el: frame, app: currentApp };
      const W = appViewEl.offsetWidth;
      const H = appViewEl.offsetHeight;
      const k = 1 - p * (1 - CARD_K);
      const x = (W - W * k) / 2 + dx * 0.6;
      const y = H - up * 0.5 - H * k;
      frame.classList.add("card", "no-anim");
      phone.classList.add("swiping"); // show Home behind (not white)
      fitEl(frame, currentApp, `translate(${x}px, ${y}px)`, k);
      Object.assign(swipe, { x, y, k });
      frame.style.borderRadius = `${Math.round((p * 34) / (k * fitScale(currentApp, frame)))}px`;
      return;
    }
    view.style.transition = "none";
    view.style.transform =
      `translate(${dx * 0.35}px, ${-up * 0.55}px) scale(${1 - p * 0.32})`;
    view.style.borderRadius = `${Math.round(p * 36)}px`;
  }

  // toHome: the app is going Home; it continues from where it shrank into its icon
  function releaseSwipe(view, { toHome = false } = {}) {
    if (swipe) {
      const { el, app } = swipe;
      swipe = null;
      el.classList.remove("no-anim");
      if (toHome) return phone.classList.remove("swiping");
      fitEl(el, app);
      el.style.borderRadius = "";
      setTimeout(() => {
        if (switcher || swipe) return;
        el.classList.remove("card");
        phone.classList.remove("swiping");
      }, 440);
      return;
    }
    if (!view) return;
    view.style.transition = "";
    view.style.transform = "";
    view.style.borderRadius = "";
  }

  // --- Recent apps -------------------------------------------------------------------
  // Pulling the bar up and pausing lays the open apps out as cards side by side
  // (the cards are the apps themselves, scaled down; live). Swipe sideways, tap one: it opens.
  // Flick a card up: the app closes. Tap empty space: Home.
  const switcherEl = $(".switcher-layer");
  let switcher = null; // { list, scroll, base }
  const CARD_K = 0.64; // card size (the screen's ratio)

  function cardBox(i) {
    const W = appViewEl.offsetWidth;
    const H = appViewEl.offsetHeight;
    const step = W * (landscape ? 0.46 : 0.6);
    const w = W * CARD_K;
    const h = H * CARD_K;
    const x = (W - w) / 2 - i * step + switcher.scroll;
    const y = (H - h) / 2 + 8;
    return { x, y, w, h, step };
  }

  function layoutSwitcher(animate = true) {
    if (!switcher) return;
    switcherEl.textContent = "";
    switcher.list.forEach((sess, i) => {
      const { x, y, w, h } = cardBox(i);
      const el = sess.frame;
      el.style.zIndex = String(100 - i);
      el.style.opacity = sess.gone || sess.pre ? "0" : "";
      // The card following the finger stays where it is on the first frame, then slides into place
      if (!(sess.keep && !animate)) {
        el.classList.add("card");
        el.classList.toggle("no-anim", !animate);
        const k = sess.pre ? CARD_K * 0.92 : CARD_K;
        fitEl(el, sess.app, `translate(${x}px, ${y + (sess.lift || 0) + (sess.pre ? 40 : 0)}px)`, k);
        el.style.borderRadius = `${Math.round(30 / (k * fitScale(sess.app, el)))}px`;
      }
      // Icon + name above the card
      const label = document.createElement("div");
      label.className = "card-label";
      label.style.transform = `translate(${x}px, ${y - 34 + (sess.lift || 0)}px)`;
      label.style.zIndex = String(100 - i);
      label.style.opacity = sess.gone || sess.pre ? "0" : "";
      const icon = document.createElement("span");
      icon.className = "app-icon";
      paintIcon(icon, sess.app);
      const name = document.createElement("b");
      name.textContent = appName(sess.app);
      label.append(icon, name);
      switcherEl.appendChild(label);
      void w, h;
    });
  }

  function enterSwitcher() {
    const list = allSessions();
    if (!list.length || switcher || pipWin) return false;
    closeSpotlight();
    setCc(false);
    setMenu(false);
    // The app following the finger moves from where it is into its card; the others fade in slightly
    const followed = swipe?.el;
    const last = swipe;
    swipe = null;
    phone.classList.remove("swiping");
    for (const sess of list) {
      sess.keep = sess.frame === followed;
      sess.pre = !sess.keep;
    }
    switcher = { list, scroll: 0, base: 0 };
    const top0 = appViewEl.offsetTop;
    phone.classList.add("switcher");
    // On the cards screen the app area reaches under the clock strip: the followed card doesn't jump
    const shift = top0 - appViewEl.offsetTop;
    if (last?.k && shift) fitEl(followed, last.app, `translate(${last.x}px, ${last.y + shift}px)`, last.k);
    layoutSwitcher(false);
    void appViewEl.offsetWidth;
    requestAnimationFrame(() => {
      for (const sess of list) sess.keep = sess.pre = false;
      layoutSwitcher(true);
    });
    return true;
  }

  // chosen: the session to open; otherwise Home
  // Cards continue from where they are (no jump to full screen): the chosen card grows from
  // its place and the others fade; going Home shrinks the cards into their icons as they are.
  function exitSwitcher(chosen = null) {
    if (!switcher) return;
    const list = switcher.list;
    const boxes = list.map((_, i) => cardBox(i));
    switcher = null;
    switcherEl.textContent = "";
    const top0 = appViewEl.offsetTop;
    phone.classList.remove("switcher");
    const shift = top0 - appViewEl.offsetTop; // the app area went back under the clock strip
    if (chosen && chosen.frame !== frame) {
      const sess = recents.find((x) => x.frame === chosen.frame);
      if (frame) closeApp(sess.app);
      closeSettings();
      if (sess) resume(sess);
      appViewEl.style.transformOrigin = ""; // grow from the card
    } else if (!chosen) goHome();
    list.forEach((sess, i) => {
      const el = sess.frame;
      el.classList.add("card", "no-anim");
      el.style.zIndex = String(100 - i);
      const b = boxes[i];
      fitEl(el, sess.app, `translate(${b.x}px, ${b.y + (sess.lift || 0) + shift}px)`, CARD_K);
      el.style.borderRadius = `${Math.round(30 / (CARD_K * fitScale(sess.app, el)))}px`;
    });
    void appViewEl.offsetWidth;
    if (chosen) {
      for (const sess of list) {
        const el = sess.frame;
        el.classList.remove("no-anim");
        if (sess.frame !== chosen.frame) {
          el.style.opacity = "0";
          continue;
        }
        el.style.zIndex = "101";
        fitEl(el, sess.app);
        el.style.borderRadius = "";
      }
    }
    setTimeout(() => {
      if (switcher) return;
      for (const sess of list) {
        const el = sess.frame;
        el.classList.remove("card", "no-anim");
        el.style.zIndex = el.style.opacity = el.style.borderRadius = "";
        fitEl(el, sess.app);
      }
    }, chosen ? 440 : APP_ZOOM_MS);
  }

  // Close the card (the app closes completely)
  function killCard(sess) {
    sess.gone = true;
    sess.lift = -appViewEl.offsetHeight;
    layoutSwitcher(true);
    setTimeout(() => {
      if (!switcher) return;
      switcher.list = switcher.list.filter((x) => x !== sess);
      if (sess.frame === frame) closeApp(null, { destroy: true });
      else dropSession(sess);
      if (!switcher.list.length) return exitSwitcher(null);
      const max = (switcher.list.length - 1) * cardBox(0).step;
      switcher.scroll = Math.min(switcher.scroll, max);
      layoutSwitcher(true);
    }, 260);
  }

  function cardAt(clientX, clientY) {
    const r = appViewEl.getBoundingClientRect();
    const sx = appViewEl.offsetWidth / r.width;
    const sy = appViewEl.offsetHeight / r.height;
    const px = (clientX - r.left) * sx;
    const py = (clientY - r.top) * sy;
    // The top (newest) card first
    for (let i = 0; i < switcher.list.length; i++) {
      const b = cardBox(i);
      if (px >= b.x && px <= b.x + b.w && py >= b.y - 34 && py <= b.y + b.h) return switcher.list[i];
    }
    return null;
  }

  switcherEl.addEventListener("pointerdown", (e) => {
    if (!switcher || e.button !== 0) return;
    const sess = cardAt(e.clientX, e.clientY);
    const base = switcher.scroll;
    const max = (switcher.list.length - 1) * cardBox(0).step;
    let mode = null; // "scroll" | "lift"
    track(
      e,
      switcherEl,
      (dx, dy) => {
        if (!switcher) return;
        if (!mode && Math.hypot(dx, dy) > 6) mode = sess && -dy > Math.abs(dx) ? "lift" : "scroll";
        if (mode === "scroll") {
          let v = base + dx;
          if (v < 0) v *= 0.35; // stretch at the edge
          if (v > max) v = max + (v - max) * 0.35;
          switcher.scroll = v;
          layoutSwitcher(false);
        } else if (mode === "lift") {
          sess.lift = Math.min(0, dy);
          layoutSwitcher(false);
        }
      },
      (dx, dy) => {
        if (!switcher) return;
        if (!mode) return exitSwitcher(sess); // tap: open (empty space: Home)
        if (mode === "lift") {
          if (dy < -80) return killCard(sess);
          sess.lift = 0;
          return layoutSwitcher(true);
        }
        // Settle on the nearest card
        const step = cardBox(0).step;
        switcher.scroll = Math.max(0, Math.min(max, Math.round(switcher.scroll / step) * step));
        layoutSwitcher(true);
      }
    );
  });

  // --- Quick switching: swipe the bar sideways -------------------------------------
  // Right: the previous app, left: back. While swiping repeatedly the order stays fixed
  // (like on iPhone); after a short pause the open app moves to the front.
  let quick = null; // { order: [app], idx, timer }

  function quickSwitch(dir) {
    if (!quick) {
      const order = allSessions().map((x) => x.app);
      if (!frame) order.unshift(null); // from Home: right = the last app
      quick = { order, idx: 0 };
    }
    const idx = quick.idx + (dir === "prev" ? 1 : -1);
    const target = quick.order[idx];
    if (idx < 0 || idx >= quick.order.length || !target) return nudge();
    quick.idx = idx;
    clearTimeout(quick.timer);
    quick.timer = setTimeout(() => (quick = null), 1600);

    const W = appViewEl.offsetWidth;
    const out = frame;
    const outApp = currentApp;
    const from = dir === "prev" ? -W : W; // the new app comes in from this side
    openApp(target);
    const inEl = frame;
    if (!inEl || landscapeChanging()) return;
    // The outgoing card slides to the other side, the incoming one settles in place
    inEl.classList.add("no-anim");
    fitEl(inEl, target, `translateX(${from}px)`);
    if (out && out !== inEl) {
      out.classList.add("sliding", "no-anim");
      fitEl(out, outApp);
    }
    void inEl.offsetWidth;
    inEl.classList.remove("no-anim");
    inEl.classList.add("sliding");
    fitEl(inEl, target);
    if (out && out !== inEl) {
      out.classList.remove("no-anim");
      fitEl(out, outApp, `translateX(${-from}px)`);
    }
    setTimeout(() => {
      inEl.classList.remove("sliding");
      if (out && out !== inEl) {
        out.classList.remove("sliding");
        fitEl(out, outApp);
      }
    }, 380);
  }
  const landscapeChanging = () => !!rotation;

  // The bar at the bottom: up = Home, pull up and hold = recent apps,
  // sideways = switch between apps
  let holdTimer = null;
  let holdY = 0;
  let fromSwitcherGesture = false;

  const startIndicator = gesture(indicatorEl, {
    move(dx, dy) {
      if (switcher) return; // the cards are open; stay that way on release
      // Holding halfway: recent apps
      if (-dy > 50 && -dy > Math.abs(dx) && allSessions().length) {
        if (Math.abs(dy - holdY) > 8 || !holdTimer) {
          holdY = dy;
          clearTimeout(holdTimer);
          holdTimer = setTimeout(() => {
            holdTimer = null;
            if (enterSwitcher()) {
              fromSwitcherGesture = true;
              indicatorPillEl.style.transform = "";
            }
          }, 240);
        }
      } else {
        clearTimeout(holdTimer);
        holdTimer = null;
      }
      // Pulling up from Home: straight to recent apps
      if (!frame && !inSettings && -dy > 40 && -dy > Math.abs(dx) && recents.length) {
        clearTimeout(holdTimer);
        holdTimer = null;
        if (enterSwitcher()) {
          fromSwitcherGesture = true;
          indicatorPillEl.style.transform = "";
          return;
        }
      }
      const tx = Math.max(-60, Math.min(60, dx * 0.5));
      const ty = Math.max(-24, Math.min(0, dy * 0.5));
      indicatorPillEl.style.transform = `translate(${tx}px, ${ty}px)`;
      indicatorEl.classList.add("held");
      indicatorEl.dataset.intent = swipeIntent(dx, dy) || "";
      const view = liveView();
      if (view && -dy > Math.abs(dx)) followSwipe(view, dx, dy);
      else if (view) releaseSwipe(view);
    },
    end(dx, dy, cancelled) {
      clearTimeout(holdTimer);
      holdTimer = null;
      indicatorPillEl.style.transform = "";
      indicatorEl.classList.remove("held");
      indicatorEl.dataset.intent = "";
      if (fromSwitcherGesture) {
        fromSwitcherGesture = false; // the cards stay open
        return;
      }
      const intent = cancelled ? null : swipeIntent(dx, dy);
      if (switcher) {
        if (intent === "home") exitSwitcher(null);
        return;
      }
      const view = liveView();
      if (intent === "home") {
        if (view) view.style.transition = ""; // shrink into its icon from where it is
        releaseSwipe(view, { toHome: true });
        goHome();
        if (view && view !== appViewEl) releaseSwipe(view);
      } else releaseSwipe(view);
      if (intent === "prev" || intent === "next") quickSwitch(intent);
    },
  });

  // Left edge: drag right = back (the arrow bubble grows as you drag)
  gesture(edgeEl, {
    move(dx) {
      const p = Math.max(0, Math.min(1, dx / 70));
      edgeArrowEl.style.transform = `translate(${p * 26}px, -50%) scale(${0.4 + p * 0.6})`;
      edgeArrowEl.style.opacity = String(p);
      edgeEl.classList.toggle("armed", dx >= BACK_SWIPE);
    },
    end(dx, dy, cancelled) {
      edgeArrowEl.style.transform = "";
      edgeArrowEl.style.opacity = "";
      edgeEl.classList.remove("armed");
      if (!cancelled && dx >= BACK_SWIPE) goBack();
    },
  });

  // --- Landscape / portrait and full screen inside the phone ----------------------
  // Rotation happens in two steps, like a real phone:
  //  1) The phone turns 90° together with its screen (the content is sideways for a moment).
  //  2) When the turn ends, the screen is laid out again for the new orientation (with a short transition).
  // Direction: if the phone is in the left half of the screen it turns right (clockwise), in the right half
  // it turns left, so it opens toward the middle. Going back to portrait it turns the opposite way.
  const ROTATE_MS = 450;
  let landscape = false;
  let autoLandscape = false; // a landscape app (apps.js → landscape: true) rotated the phone itself
  let immersive = false; // an element is in full screen inside the phone
  let landscapeBeforeFs = false;
  let posBeforeRotate = null;
  let rotDir = 1; // the direction turned when going landscape: 1 = right (clockwise), -1 = left
  let rotation = null; // rotation in progress: { timer, finish }
  let relayoutTimer = null;

  function finishRotation() {
    if (!rotation) return;
    clearTimeout(rotation.timer);
    rotation.finish();
  }

  // For apps played in landscape (apps.js → landscape: true) the phone gets wider
  // in landscape, so the game table isn't squeezed into a small screen.
  const wideFor = (isLandscape) => isLandscape && !!currentApp?.landscape;

  // The phone's size in the given view (switches the classes for a moment and measures; nothing shows on screen)
  function sizeFor(isLandscape, isWide) {
    const c = phone.classList;
    const had = [c.contains("landscape"), c.contains("wide")];
    c.toggle("landscape", isLandscape);
    c.toggle("wide", isWide);
    const size = { w: phone.offsetWidth, h: phone.offsetHeight };
    c.toggle("landscape", had[0]);
    c.toggle("wide", had[1]);
    return size;
  }

  // Switch to the new size keeping the center in place, and fit it on the screen
  const centeredAt = (p, from, to) =>
    clampTo({ x: p.x + from.w / 2 - to.w / 2, y: p.y + from.h / 2 - to.h / 2 }, to.w, to.h);

  function setLandscape(on) {
    finishRotation();
    if (landscape === on) return;

    const from = { w: phone.offsetWidth, h: phone.offsetHeight };
    const to = sizeFor(on, wideFor(on));
    let dir;
    if (on) {
      const centerX = pos ? pos.x + from.w / 2 : window.innerWidth;
      dir = centerX < window.innerWidth / 2 ? 1 : -1;
      rotDir = dir;
    } else {
      dir = -rotDir;
    }
    let target = null; // the top-left corner after rotating
    if (pos && !pipWin && open) {
      if (on) {
        posBeforeRotate = { ...pos };
        target = centeredAt(pos, from, to);
      } else {
        // Going back to portrait, the phone returns to where it was before it rotated
        target = posBeforeRotate ? clampTo(posBeforeRotate, to.w, to.h) : centeredAt(pos, from, to);
      }
    } else if (!on && posBeforeRotate && !pipWin) {
      target = posBeforeRotate;
    }

    // Step 2: apply the new orientation
    const relayout = () => {
      rotation = null;
      landscape = on;
      phone.classList.toggle("landscape", on);
      phone.classList.toggle("landscape-cw", on && rotDir === 1);
      phone.classList.toggle("wide", wideFor(on));
      phone.style.transition = "none";
      phone.style.transform = "";
      if (target) pos = target;
      applyPos();
      fitFrame();
      void phone.offsetWidth; // apply without transition
      phone.style.transition = "";
      phone.classList.remove("relayout");
      void phone.offsetWidth;
      phone.classList.add("relayout"); // fade the screen content in softly
      // Remove it afterwards: otherwise every element that shows later replays this fade
      clearTimeout(relayoutTimer);
      relayoutTimer = setTimeout(() => phone.classList.remove("relayout"), 260);
      renderIsland();
      if (pipWin) {
        // Rotate the separate window too (if the browser refuses, the phone fits the window)
        try {
          pipWin.resizeTo(pipWin.outerHeight, pipWin.outerWidth);
        } catch {}
      }
    };

    // Rotation is a move the user asked for explicitly; it shows even with Windows animations off.
    if (!open || !target) return relayout();

    // Step 1: turn the phone; if needed, move it where it fits and grow / shrink it to its new size
    const dx = target.x + to.w / 2 - (pos.x + from.w / 2);
    const dy = target.y + to.h / 2 - (pos.y + from.h / 2);
    const scale = to.w / from.h;
    phone.style.transition = `transform ${ROTATE_MS}ms cubic-bezier(0.3, 0.7, 0.2, 1)`;
    phone.style.transform = `translate(${dx}px, ${dy}px) rotate(${dir * 90}deg) scale(${scale})`;
    rotation = { finish: relayout, timer: setTimeout(relayout, ROTATE_MS) };
  }

  // When the app changes on a landscape phone, enter / leave the wide view (without rotating)
  function updateWide() {
    const wide = wideFor(landscape);
    if (phone.classList.contains("wide") === wide) return;
    const from = { w: phone.offsetWidth, h: phone.offsetHeight };
    const to = sizeFor(landscape, wide);
    phone.classList.toggle("wide", wide);
    if (pos && !pipWin && open) pos = centeredAt(pos, from, to);
    applyPos();
    fitFrame();
  }

  function enterImmersive(wantLandscape) {
    if (!immersive) landscapeBeforeFs = landscape;
    immersive = true;
    phone.classList.add("immersive");
    if (wantLandscape) setLandscape(true);
  }

  function exitImmersive() {
    if (!immersive) return;
    immersive = false;
    phone.classList.remove("immersive");
    setLandscape(landscapeBeforeFs);
  }

  fsExitBtn.addEventListener("click", () => {
    sendToFrame("exit-fullscreen");
    exitImmersive();
  });

  // --- Clock -------------------------------------------------------------------
  function updateClock() {
    const now = new Date();
    clockEl.textContent = I18n.time(now);
    if (locked) {
      lockTimeEl.textContent = clockEl.textContent;
      lockDateEl.textContent = I18n.upperFirst(now.toLocaleDateString(I18n.locale(), { weekday: "long", day: "numeric", month: "long" }));
    }
    widgets.tick();
  }

  // --- Lock screen -----------------------------------------------------------------
  // When the phone opens (shortcut or bubble), the lock screen comes up; it can be turned off in Settings.
  // Drag up: the lock follows the finger (--unlock 0..1) and opens when pulled far enough.
  const lockEl = $(".lock");
  const lockTimeEl = $(".lock-time");
  const lockDateEl = $(".lock-date");
  let locked = false;

  function setLocked(on) {
    locked = on;
    phone.classList.remove("unlock-drag");
    phone.style.setProperty("--unlock", "0");
    phone.classList.toggle("locked", on);
    if (on) {
      closeSpotlight();
      updateClock();
    }
  }

  function unlock() {
    if (!locked) return;
    playSound("unlock");
    phone.classList.remove("unlock-drag");
    phone.style.setProperty("--unlock", "1");
    setTimeout(() => {
      if (phone.style.getPropertyValue("--unlock") === "1") setLocked(false);
    }, 480);
  }

  function startUnlock(e) {
    track(
      e,
      phone,
      (dx, dy) => {
        phone.classList.add("unlock-drag");
        phone.style.setProperty("--unlock", String(Math.max(0, Math.min(1, -dy / (lockEl.offsetHeight || 600)))));
      },
      (dx, dy, cancelled) => {
        phone.classList.remove("unlock-drag");
        if (!cancelled && dy < -60) return unlock();
        phone.style.setProperty("--unlock", "0");
        if (Math.hypot(dx, dy) < 6) {
          // tap: like on iPhone, the lock hops slightly to show the way
          lockEl.classList.remove("nudge");
          void lockEl.offsetWidth;
          lockEl.classList.add("nudge");
        }
      }
    );
  }
  lockEl.addEventListener("animationend", () => lockEl.classList.remove("nudge"));
  lockEl.querySelector(".lock-hint").addEventListener("click", unlock);
  lockEl.addEventListener("wheel", (e) => {
    if (e.deltaY > 20) unlock();
  });
  let clockTimer = null;

  // --- Position -------------------------------------------------------------------
  let pos = null; // { x, y } – the phone's top-left corner (px)

  function clamp(p) {
    return clampTo(p, phone.offsetWidth, phone.offsetHeight);
  }

  // the nearest position where a w × h phone fits on the screen
  function clampTo(p, w, h) {
    const maxX = Math.max(EDGE_GAP, window.innerWidth - w - EDGE_GAP);
    const maxY = Math.max(EDGE_GAP, window.innerHeight - h - EDGE_GAP);
    return {
      x: Math.min(Math.max(p.x, EDGE_GAP), maxX),
      y: Math.min(Math.max(p.y, EDGE_GAP), maxY),
    };
  }

  function defaultPos() {
    // Default: the bottom-right corner
    return {
      x: window.innerWidth - phone.offsetWidth - 24,
      y: window.innerHeight - phone.offsetHeight - 24,
    };
  }

  function applyPos() {
    if (!pos || pipWin) return;
    pos = clamp(pos);
    // Position with "translate": no page relayout while dragging, it moves smoothly
    phone.style.translate = `${pos.x}px ${pos.y}px`;
  }

  function savePos() {
    chrome.storage.local.set({ [STORAGE_KEY]: pos });
  }

  // --- Control Center -------------------------------------------------------------------
  // Comes down when pulled from the top (status bar or top bezel). Inside: controls for the video /
  // audio in the tab the phone is open on (title, play/pause, ±10 s, volume, mute),
  // the volume of the app in the phone, brightness, quick buttons and app shortcuts.
  // With no media in the tab, the media tile controls the media of the app in the phone.
  const ccEl = $(".cc");
  const ccSrcEl = $(".cc-src");
  const ccTitleEl = $(".cc-title");
  const ccPlayBtn = $(".cc-play");
  const ccSlider = (k) => ccEl.querySelector(`.cc-slider[data-s="${k}"]`);
  let ccOpen = false;
  let ccTimer = null;
  let brightness = 1;

  // Tracking drags with the pointer (sliders, closing the panel)
  function track(e, el, move, end) {
    e.preventDefault();
    e.stopPropagation();
    el.setPointerCapture(e.pointerId);
    const id = e.pointerId;
    const x0 = e.clientX;
    const y0 = e.clientY;
    const step = perFrame(move);
    const onMove = (ev) => ev.pointerId === id && step(ev.clientX - x0, ev.clientY - y0, ev);
    const onUp = (ev) => {
      if (ev.pointerId !== id) return;
      step.flush();
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      end(ev.clientX - x0, ev.clientY - y0, ev.type === "pointercancel");
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
  }

  function inTopZone(e) {
    if (immersive || rotation || ccOpen) return false;
    const r = screenEl.getBoundingClientRect();
    return e.clientY <= r.top + (landscape ? 26 : 46) && e.clientX >= r.left - 12 && e.clientX <= r.right + 12;
  }

  function ccFollow(dy) {
    const h = ccEl.offsetHeight;
    ccEl.style.transition = "none";
    ccEl.style.transform = `translateY(${Math.min(0, -h + Math.max(0, dy) * 1.4)}px)`;
    ccEl.style.opacity = String(Math.min(1, Math.max(0, dy) / 90));
  }

  function setCc(on) {
    ccOpen = on;
    $(".cc-apps").inert = !on;
    ccEl.style.transition = "";
    ccEl.style.transform = "";
    ccEl.style.opacity = "";
    phone.classList.toggle("cc-open", on);
    clearInterval(ccTimer);
    if (on) {
      closeSpotlight();
      setMenu(false);
      renderCc();
      ccTimer = setInterval(renderCc, 600);
    }
  }

  function startControl(e) {
    track(e, phone, (dx, dy) => ccFollow(dy), (dx, dy, cancelled) => setCc(!cancelled && dy > 60));
  }

  // Tap an empty part of the panel or push it up: it closes
  ccEl.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    const slider = e.target.closest(".cc-slider");
    if (slider) return slide(e, slider);
    if (e.target.closest("button")) return;
    track(
      e,
      ccEl,
      (dx, dy) => {
        if (dy >= 0) return;
        ccEl.style.transition = "none";
        ccEl.style.transform = `translateY(${dy}px)`;
      },
      (dx, dy) => setCc(!(dy < -40 || Math.hypot(dx, dy) < 6))
    );
  });

  // Video / audio elements in the tab the phone is open on (the page below)
  function pageMediaList() {
    return [...document.querySelectorAll("video, audio")];
  }
  function pageMedia() {
    const list = pageMediaList();
    const area = (m) => (m.offsetWidth || 0) * (m.offsetHeight || 0);
    return (
      list.find((m) => !m.paused && !m.ended) ||
      list.filter((m) => m.readyState > 0).sort((a, b) => area(b) - area(a))[0] ||
      null
    );
  }

  function setFill(slider, v) {
    slider.style.setProperty("--v", String(Math.max(0, Math.min(1, v))));
  }

  // A single volume slider: the sound of what's playing. A video playing in the tab first; otherwise
  // the app in the phone (Spotify etc.); otherwise a paused video in the tab.
  function volTarget() {
    const m = pageMedia();
    if (m && !m.paused && !m.ended) return { kind: "page", m };
    const src = mediaSrc();
    if (src) return { kind: "app", src };
    if (m) return { kind: "page", m };
    return null;
  }
  let lastAppVol = 1; // the app's volume before muting

  function renderCc() {
    const m = pageMedia();
    const src = !m ? mediaSrc() : null; // media of the app in the phone (open or in the background)
    const med = src?.media;
    const appMedia = !!src;
    const artEl = $(".cc-art");
    if (m) {
      let title = "";
      try {
        title = navigator.mediaSession?.metadata?.title || "";
      } catch {}
      ccSrcEl.textContent = location.hostname.replace(/^www\./, "") + " · " + t("media.thisTab");
      ccTitleEl.textContent = title || document.title || "Video";
      artEl.style.background = "";
      artEl.classList.remove("has-logo");
      artEl.innerHTML = ICONS.play;
    } else if (appMedia) {
      ccSrcEl.textContent = med.artist || appName(src.app);
      ccTitleEl.textContent = med.title || appName(src.app);
      if (med.art) {
        artEl.innerHTML = "";
        artEl.classList.remove("has-logo");
        artEl.style.background = `url("${med.art.replace(/"/g, "%22")}") center / cover no-repeat, #222`;
      } else paintIcon(artEl, src.app);
    } else {
      ccSrcEl.textContent = t("media.nothing");
      ccTitleEl.textContent = t("media.media");
      artEl.style.background = "";
      artEl.classList.remove("has-logo");
      artEl.innerHTML = ICONS.play;
    }
    const playing = m ? !m.paused && !m.ended : appMedia && med.playing;
    const playIcon = playing ? "pause" : "play";
    if (ccPlayBtn.dataset.icon !== playIcon) {
      ccPlayBtn.dataset.icon = playIcon;
      ccPlayBtn.innerHTML = ICONS[playIcon];
    }
    $(".cc-media").classList.toggle("empty", !m && !appMedia);
    $(".cc-media").classList.toggle("playing", !!playing);
    // In music apps (Spotify), previous / next track instead of ±10 s
    const tracks = !m && appMedia && med.tracks;
    const back = ccEl.querySelector('[data-cc="back"]');
    const fwd = ccEl.querySelector('[data-cc="fwd"]');
    if (back.dataset.tracks !== String(tracks)) {
      back.dataset.tracks = fwd.dataset.tracks = String(tracks);
      back.innerHTML = tracks ? ICONS.prevTrack : ICONS.back10;
      fwd.innerHTML = tracks ? ICONS.nextTrack : ICONS.fwd10;
      back.title = tracks ? t("media.prevTrack") : t("media.back10");
      fwd.title = tracks ? t("media.nextTrack") : t("media.fwd10");
    }

    // Volume: the sound of what's playing; the label says what it is
    const vt = volTarget();
    const volSlider = ccSlider("vol");
    let vol = 0;
    if (vt?.kind === "page") vol = vt.m.muted ? 0 : vt.m.volume;
    else if (vt?.kind === "app") vol = vt.src.media.volume ?? 1;
    setFill(volSlider, vol);
    volSlider.classList.toggle("disabled", !vt);
    const muted = !!vt && vol === 0;
    volSlider.title = !vt ? t("cc.vol") : vt.kind === "page" ? t("cc.volTab") : t("cc.volApp", { app: appName(vt.src.app) });
    const pill = ccEl.querySelector(".cc-pill");
    pill.classList.toggle("on", muted);
    pill.classList.toggle("disabled", !vt);
    $(".cc-vol-label").textContent = !vt ? t("cc.nothing") : muted ? t("cc.on") : t("cc.off");
    const pillIco = pill.querySelector(".cc-pill-ico");
    if (pillIco.dataset.muted !== String(muted)) {
      pillIco.dataset.muted = String(muted);
      pillIco.innerHTML = muted ? ICONS.bellOff : ICONS.bell;
    }
    const ico = volSlider.querySelector(".cc-ico");
    if (ico.dataset.muted !== String(muted)) {
      ico.dataset.muted = String(muted);
      ico.innerHTML = muted ? ICONS.mute : ICONS.speaker;
    }
    setFill(ccSlider("bright"), brightness);

    ccEl.querySelector('[data-cc="rotate"]').classList.toggle("on", landscape);
    ccEl.querySelector('[data-cc="pip"]').classList.toggle("on", !!pipWin);
    ccEl.querySelector('[data-cc="reload"]').disabled = !frame;
  }

  function applySlider(kind, v) {
    if (kind === "bright") {
      brightness = Math.max(0.25, v);
      screenEl.style.setProperty("--dim", String((1 - brightness) * 0.75));
      return;
    }
    const t = volTarget();
    if (!t) return;
    if (t.kind === "page") {
      for (const m of pageMediaList()) {
        m.volume = v;
        m.muted = v === 0;
      }
    } else {
      t.src.media.volume = v;
      postTo(t.src.frame, "media-volume", v);
    }
  }

  // Tap the volume icon: mute / back to the previous volume
  function toggleMute() {
    const t = volTarget();
    if (!t) return;
    if (t.kind === "page") {
      const list = pageMediaList();
      const mute = !list.every((x) => x.muted);
      for (const x of list) x.muted = mute;
      if (!mute && t.m.volume === 0) for (const x of list) x.volume = 1;
    } else {
      const cur = t.src.media.volume ?? 1;
      if (cur > 0) lastAppVol = cur;
      applySlider("vol", cur > 0 ? 0 : lastAppVol || 1);
    }
    renderCc();
  }

  function slide(e, slider) {
    if (slider.classList.contains("disabled")) return;
    const kind = slider.dataset.s;
    if (kind === "vol" && e.target.closest(".cc-ico")) {
      e.preventDefault();
      e.stopPropagation();
      return toggleMute();
    }
    const r = slider.getBoundingClientRect();
    const at = (x, y) => (r.bottom - y) / r.height; // vertical sliders: fill from the bottom up
    const set = (x, y) => {
      const v = Math.max(0, Math.min(1, at(x, y)));
      setFill(slider, v);
      applySlider(kind, v);
    };
    set(e.clientX, e.clientY);
    const x0 = e.clientX;
    const y0 = e.clientY;
    track(
      e,
      slider,
      (dx, dy) => set(x0 + dx, y0 + dy),
      () => renderCc()
    );
  }

  ccEl.addEventListener("click", (e) => {
    const act = e.target.closest("[data-cc]")?.dataset.cc;
    if (!act) return;
    const m = pageMedia();
    switch (act) {
      case "play":
        if (m) m.paused ? m.play().catch(() => {}) : m.pause();
        else sendToMedia("media-toggle");
        break;
      case "back":
      case "fwd": {
        const d = act === "fwd" ? 10 : -10;
        if (m) m.currentTime = Math.max(0, m.currentTime + d);
        else if (mediaSrc()?.media.tracks) sendToMedia(act === "fwd" ? "media-next" : "media-prev");
        else sendToMedia("media-seek", d);
        break;
      }
      case "rotate":
        autoLandscape = false;
        setLandscape(!landscape);
        break;
      case "pip":
      case "settings":
      case "reload":
        setCc(false);
        quickAction(act);
        return;
      case "mute":
        toggleMute();
        return;
      case "lock":
        setCc(false);
        playSound("lock");
        setLocked(true);
        return;
      case "power":
        setCc(false);
        minimize();
        return;
    }
    setTimeout(renderCc, 60);
  });

  // --- Dragging the phone ---------------------------------------------------------
  // Grabbed by the bezel and empty parts of the Home Screen; not by buttons, the Island, text fields,
  // the Settings screen or gesture areas.
  let drag = null;
  const NO_DRAG =
    "button, input, textarea, label, .island, .settings-view, .home-indicator, .edge-back, .cc, .lib-open, .spotlight";

  const DRAG_START = 4; // px; a smaller wiggle doesn't move the phone
  const BOTTOM_ZONE = 30; // px; the bottom edge of the screen + the bezel below it = a bar gesture

  // A press near the bottom edge (beside the bar, the bezel below it) always counts as a bar gesture,
  // so the phone doesn't move while you try to pull up.
  function inBottomZone(e) {
    if (phone.classList.contains("immersive")) return false;
    const r = screenEl.getBoundingClientRect();
    if (rotation) return false;
    return e.clientY >= r.bottom - BOTTOM_ZONE && e.clientX >= r.left - 12 && e.clientX <= r.right + 12;
  }

  phone.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || rotation || iconDrag) return;
    // On Home Screen pages (on top of icons too) a horizontal drag changes pages
    const onPages = !frame && !inSettings && !switcher && !!e.target.closest(".pages");
    const noDrag = !!e.target.closest(NO_DRAG);
    if (locked && !inTopZone(e) && !e.target.closest(".lock-hint, .island, .cc")) return startUnlock(e);
    if (noDrag && !onPages) return;
    if (inBottomZone(e)) return startIndicator(e);
    if (inTopZone(e)) return startControl(e);
    if (pipWin && !onPages) return; // Windows moves the separate window
    drag = {
      id: e.pointerId,
      x0: e.clientX,
      y0: e.clientY,
      dx: e.clientX - pos.x,
      dy: e.clientY - pos.y,
      moved: false,
      onPages,
      startButton: e.target.closest(".app"),
      canSearch: onPages && page < homePages && !editing && !homePage.scrollTop &&
        !e.target.closest("input, textarea, label, .widgets"),
      pageOnly: onPages && (noDrag || !!pipWin || editing), // grabbing an icon doesn't move the phone
    };
    if (!drag.pageOnly) {
      phone.setPointerCapture(e.pointerId);
      e.preventDefault();
    }
  });

  const onPhoneMove = perFrame((e) => {
    if (pageDrag && e.pointerId === pageDrag.id) return movePageSwipe(e);
    if (!drag || e.pointerId !== drag.id) return;
    if (drag.searching) return pullSpotlight(e.clientY - drag.y0);
    if (drag.searching) return;
    if (!drag.moved) {
      const mx = e.clientX - drag.x0;
      const my = e.clientY - drag.y0;
      if (drag.onPages) {
        if (Math.hypot(mx, my) < 8) return;
        if (Math.abs(mx) > Math.abs(my)) {
          const x0 = drag.x0;
          drag = null;
          startPageSwipe(e, x0);
          return movePageSwipe(e);
        }
        if (drag.canSearch && my > 0) {
          drag.searching = true;
          drag.startButton?.cancelLongPress?.();
          phone.setPointerCapture(e.pointerId);
          return pullSpotlight(my);
        }
        if (drag.pageOnly) return void (drag = null); // vertical from an icon: leave it to scrolling
      }
      if (Math.hypot(mx, my) < DRAG_START) return;
      drag.moved = true;
      phone.classList.add("dragging");
    }
    pos = { x: e.clientX - drag.dx, y: e.clientY - drag.dy };
    applyPos();
  });

  phone.addEventListener("pointermove", onPhoneMove);

  function endDrag(e) {
    onPhoneMove.flush(); // handle the last position
    if (pageDrag && e.pointerId === pageDrag.id) return endPageSwipe();
    if (!drag || e.pointerId !== drag.id) return;
    const { moved, searching, x0, y0 } = drag;
    drag = null;
    if (searching) {
      suppressClickUntil = Date.now() + 250;
      const dy = e.clientY - y0;
      if (e.type === "pointerup" && dy >= 36 && dy > Math.abs(e.clientX - x0)) openSpotlight();
      else if (!spotOpen) hideSpotlightLayer(); // not pulled far enough: closes back
      return;
    }
    phone.classList.remove("dragging");
    if (moved) savePos();
  }
  phone.addEventListener("pointerup", endDrag);
  phone.addEventListener("pointercancel", endDrag);

  window.addEventListener("resize", applyPos);

  // --- Page full-screen fallback ------------------------------------------------------
  // When an element on the page (e.g. a YouTube video) goes full screen, only that element's inside
  // is visible; move the phone in there. (Not needed in separate window mode.)
  function pageParent() {
    const fs = document.fullscreenElement;
    // <video> / <iframe> can't show child elements; in that case stay in the page.
    return fs && !["IFRAME", "VIDEO"].includes(fs.tagName) ? fs : document.documentElement;
  }

  // Move the phone without reloading its iframes: Element.moveBefore (Chromium 133+) keeps the
  // open app running (video, music) when the page enters / leaves full screen. Moving into another
  // document (the PiP window) or an older browser falls back to appendChild, which reloads them.
  function moveHost(parent) {
    if (host.parentNode === parent) return;
    if (typeof parent.moveBefore === "function" && host.isConnected && host.ownerDocument === parent.ownerDocument) {
      try {
        parent.moveBefore(host, null);
        return;
      } catch {}
    }
    parent.appendChild(host);
  }

  document.addEventListener("fullscreenchange", () => {
    if (pipWin) return;
    moveHost(pageParent());
    requestAnimationFrame(applyPos);
  });

  // --- Separate window (Document Picture-in-Picture) -------------------------------
  // Moves the phone into a small always-on-top window: it stays visible when the tab changes
  // or a video goes full screen. The browser only lets this window open from a click,
  // so it opens from the Island menu, not from the shortcut.
  // Note: an iframe moved to another document reloads; the open app starts over.

  async function enterPip() {
    if (pipWin) return;
    if (!("documentPictureInPicture" in window)) {
      alert(t("phone.pipUnsupported"));
      return;
    }
    const app = currentApp;
    const win = await documentPictureInPicture.requestWindow({
      width: phone.offsetWidth,
      height: phone.offsetHeight,
    });
    pipWin = win;
    report();
    win.document.title = t("phone.name");
    win.document.body.style.cssText = "margin: 0; background: #000; overflow: hidden;";
    win.addEventListener("message", onFrameMessage);
    phone.classList.add("pip");
    scheduleGlass(); // no glass mode in the separate window (no page behind it)
    // Moved iframes reload: close the background ones first (a playing Spotify included)
    dropRecents();
    win.document.body.appendChild(host);
    if (app) openApp(app, null, { fresh: true });
    renderIsland();

    win.addEventListener("pagehide", () => {
      pipWin = null;
      report();
      const reopen = currentApp;
      phone.classList.remove("pip");
      dropRecents();
      pageParent().appendChild(host);
      if (reopen) {
        closeApp(null, { destroy: true });
        openApp(reopen);
      }
      if (open) applyPos();
      renderIsland();
      scheduleGlass();
    });
  }

  function togglePip() {
    if (pipWin) pipWin.close();
    else enterPip().catch((err) => console.warn("Overphone: could not open the separate window", err));
  }

  // --- Open / close ------------------------------------------------------------------
  let open = false;

  // instant: when the tab changes the phone appears in the new tab as is, without animation
  async function show({ instant = false } = {}) {
    open = true;
    setMinimized(false);
    syncCount(); // a timer may have started while the phone was closed or in another tab
    sendToFrame("media-resume");
    host.style.display = "";
    await ensureSettings();
    updateClock();
    clearInterval(clockTimer);
    clockTimer = setInterval(updateClock, 10_000);

    if (!pos) {
      const saved = (await chrome.storage.local.get(STORAGE_KEY))[STORAGE_KEY];
      pos = saved || defaultPos();
    }
    applyPos();
    report();
    scheduleGlass();
    if (!instant && state.settings.lock !== false) setLocked(true);
    if (instant) {
      phone.style.transition = "none";
      phone.classList.add("open");
      void phone.offsetWidth;
      phone.style.transition = "";
      return;
    }
    // Add the class on the next frame so the slide animation runs.
    requestAnimationFrame(() => requestAnimationFrame(() => phone.classList.add("open")));
  }

  // byUser: the user closed it (shortcut / power button). False when the phone hides by itself
  // as the tab changes: the background keeps carrying the phone to the new tab.
  function hide(byUser = true, { instant = false, minimize = false } = {}) {
    finishRotation();
    closeSpotlight();
    if (iconDrag) finishIconDrag();
    open = false;
    if (minimize) setMinimized(true);
    syncCount(); // stop the countdown ticking while the phone is hidden
    report(minimize ? {} : byUser ? { userHide: true } : {});
    clearInterval(clockTimer);
    clearTimeout(glassTimer);
    phone.classList.remove("glass");
    setMenu(false);
    setCc(false);
    if (switcher) exitSwitcher(frame ? stash() : null);
    if (instant) {
      phone.style.transition = "none";
      phone.classList.remove("open");
      void phone.offsetWidth;
      phone.style.transition = "";
      if (!minimized) host.style.display = "none";
      return;
    }
    phone.classList.remove("open");
    const onEnd = (e) => {
      // Animations of inner elements (e.g. the Island) bubble up here too; hide only when the slide ends.
      if (e.target !== phone || e.propertyName !== "transform") return;
      phone.removeEventListener("transitionend", onEnd);
      if (!open && !minimized) host.style.display = "none";
    };
    phone.addEventListener("transitionend", onEnd);
    setTimeout(() => !open && !minimized && (host.style.display = "none"), 800); // if the transition event doesn't come
  }

  // --- Minimize: power button ----------------------------------------------------------
  // The power button on the right edge slides the phone down and closes it; a small translucent
  // bubble stays at the bottom right. Dragging the bubble moves it (remembered); clicking it brings
  // the phone back. The app stays open in the background, but a playing video / audio stops (except Spotify).
  let minimized = false;
  const BUBBLE_KEY = "telefonBubble";
  const BUBBLE_SIZE = 48;
  let bubblePos = null; // { x, y }: top-left corner (px); otherwise the bottom-right corner
  chrome.storage.local.get(BUBBLE_KEY).then((r) => {
    bubblePos = r?.[BUBBLE_KEY] || null;
    placeBubble();
  });

  function setMinimized(on) {
    minimized = on;
    bubble.classList.toggle("shown", on);
    if (!on) return;
    host.style.display = "";
    const app = currentApp;
    const icon = bubble.querySelector(".mini-icon");
    if (app) paintIcon(icon, app);
    else {
      icon.style.background = "";
      icon.classList.remove("has-logo");
      icon.innerHTML =
        '<svg viewBox="0 0 24 24"><rect x="7" y="2.5" width="10" height="19" rx="2.6"/><path d="M10.5 5h3"/></svg>';
    }
    placeBubble();
  }

  // Stay inside the screen (also when the window shrinks)
  const clampBubble = (p) => ({
    x: Math.max(6, Math.min(window.innerWidth - BUBBLE_SIZE - 6, p.x)),
    y: Math.max(6, Math.min(window.innerHeight - BUBBLE_SIZE - 6, p.y)),
  });

  function placeBubble(p = bubblePos) {
    if (!p) {
      bubble.style.left = bubble.style.top = bubble.style.right = bubble.style.bottom = "";
      return;
    }
    const c = clampBubble(p);
    bubble.style.left = c.x + "px";
    bubble.style.top = c.y + "px";
    bubble.style.right = bubble.style.bottom = "auto";
  }
  window.addEventListener("resize", () => placeBubble());

  // Drag: it moves. A short click opens the phone.
  let bubbleDragged = false;
  bubble.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    const r = bubble.getBoundingClientRect();
    let moved = false;
    let next = null;
    track(
      e,
      bubble,
      (dx, dy) => {
        if (!moved && Math.hypot(dx, dy) < 5) return;
        moved = true;
        bubble.classList.add("dragging");
        next = clampBubble({ x: r.left + dx, y: r.top + dy });
        placeBubble(next);
      },
      () => {
        bubble.classList.remove("dragging");
        if (!moved) return openFromBubble();
        bubbleDragged = true;
        setTimeout(() => (bubbleDragged = false), 0);
        bubblePos = next;
        chrome.storage.local.set({ [BUBBLE_KEY]: bubblePos });
      }
    );
  });

  function minimize() {
    playSound("lock");
    if (pipWin) return toggle();
    // Apps that can play in the background (Spotify) keep playing when minimized too
    if (!currentApp?.background) sendToFrame("media-suspend");
    hide(false, { minimize: true });
  }

  phone.querySelector(".power-btn").addEventListener("click", minimize);

  // --- From tab to tab -------------------------------------------------------------------
  // When you switch tabs, the background releases the phone in this tab (release) and opens the
  // same app in the new tab where it left off (receive). In the released tab the app is
  // closed so video / audio doesn't keep playing in the background.
  function release() {
    if ((!open && !minimized) || pipWin) return null;
    const handoff = currentApp
      ? { app: currentApp.name, url: currentUrl || currentApp.url }
      : { app: null, settings: inSettings };
    handoff.minimized = minimized;
    // A playing video / track continues in the new tab from the second it was at
    const md = island.media;
    if (currentApp && md.active && typeof md.pos === "number" && md.pos > 1) {
      const t = md.pos + (md.playing ? (Date.now() - md.at) / 1000 : 0);
      handoff.media = { t, dur: md.dur, play: md.playing };
    }
    autoLandscape = false;
    goHome();
    dropRecents(); // no app (or playing music) stays behind in the old tab
    if (landscape) setLandscape(false);
    setMinimized(false);
    if (open) hide(false, { instant: true });
    else host.style.display = "none";
    report();
    return handoff;
  }

  let pendingHandoff = null; // if carried while a small bubble, the app to open when it opens
  let pendingMedia = null; // where the carried video was: sent once the app's first page loads

  async function receive(h) {
    if (h?.minimized) {
      // Carried as a small bubble: show the bubble without opening the phone
      await ensureSettings();
      if (!pos) pos = (await chrome.storage.local.get(STORAGE_KEY))[STORAGE_KEY] || defaultPos();
      pendingHandoff = { ...h, minimized: false };
      setMinimized(true);
      report();
      return;
    }
    if (!open) await show({ instant: !!h?.carried });
    if (!h) return;
    await homeReady; // added apps are read from storage
    const app = apps.find((a) => a.name === h.app);
    const md = h.media;
    pendingMedia =
      md && Number.isFinite(md.t) ? { t: md.t, dur: Number.isFinite(md.dur) ? md.dur : null, play: !!md.play } : null;
    if (app && currentApp !== app) openApp(app, h.url);
    else {
      pendingMedia = null;
      if (!app && h.settings) openSettings();
    }
  }

  function openFromBubble() {
    if (!minimized) return;
    const h = pendingHandoff;
    pendingHandoff = null;
    h ? receive(h) : show();
  }
  // Mouse clicks are handled on pointerdown; this is for opening with the keyboard (Enter / space)
  bubble.addEventListener("click", (e) => {
    if (bubbleDragged || e.detail > 0) return;
    openFromBubble();
  });

  function toggle() {
    if (pipWin) {
      report({ userHide: true });
      // The shortcut closes the separate window; the phone hides without returning to the page.
      open = false;
      host.style.display = "none";
      phone.classList.remove("open");
      clearInterval(clockTimer);
      finishRotation();
      pipWin.close(); // pagehide reports the state
      return;
    }
    if (open) return hide();
    const h = pendingHandoff;
    pendingHandoff = null;
    h ? receive(h) : show();
  }

  window.__telefon = { toggle, release, receive };

  // Leaving the page takes the phone with it; if the back button returns to the same page (from cache), report again.
  window.addEventListener("pagehide", (e) =>
    report(e.persisted ? { visible: false, pip: false } : { gone: true })
  );
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) report();
  });

  // --- Language ----------------------------------------------------------------
  // Static markup carries data-i18n* attributes; dynamic parts are re-rendered.
  function applyLanguage() {
    I18n.apply(phone);
    bubble.title = t("phone.on");
    renderHome();
    renderIsland();
    if (state.settings) widgets.render(state.settings);
    if (settingsBuilt) settingsNav = Home.createSettingsView(settingsEl, state, applySettings, { page: settingsNav?.page });
    if (open) {
      updateClock();
      renderCc();
    }
  }
  I18n.onChange(applyLanguage);
  applyLanguage();

  // Don't show it before the CSS loads (the sizes come from CSS).
  // If it is being carried from another tab (background.js), open it where it left off.
  styleLink.addEventListener(
    "load",
    () => {
      const h = window.__telefonHandoff;
      delete window.__telefonHandoff;
      receive(h);
    },
    { once: true }
  );
  host.style.display = "none";
  pageParent().appendChild(host);
})();
