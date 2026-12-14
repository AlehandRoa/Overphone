// Overphone – Home Screen parts: wallpapers, widgets and the Settings screen.
// Injected before phone.js and used through globalThis.TelefonHome.

(() => {
  const SETTINGS_KEY = "telefonSettings";
  const IMAGE_KEY = "telefonWallpaperImage";
  const NOTE_KEY = "telefonNote";
  const NOTES_KEY = "telefonNotes"; // the Notes app: [{ id, text, updated }]

  const I18n = globalThis.OverphoneI18n;
  const t = I18n.t;

  // --- Wallpapers --------------------------------------------------------------
  // Original images bundled in wallpapers/ (generated for this project, no third-party artwork).
  // light: average brightness 0..1 (the page cannot read extension images into a canvas, so the
  // value is measured once ahead of time; above 0.6 the phone dims the wallpaper on its own).
  const WALLPAPER_FILES = {
    flow: 0.1,
    sunset: 0.3,
    bokeh: 0.17,
    bloom: 0.15,
    aurora: 0.14,
    glass: 0.37,
  };
  // Accent colors (switches, links, check marks, selection); value per theme: [dark, light]
  const ACCENTS = {
    blue: ["#0a84ff", "#007aff"],
    green: ["#3ddc84", "#1fa35a"],
    purple: ["#bf5af2", "#9b3fd1"],
    pink: ["#ff375f", "#e0204a"],
    orange: ["#ff9f0a", "#e07800"],
    yellow: ["#ffd60a", "#c99a00"],
    teal: ["#40c8e0", "#0e8ea6"],
  };
  const THEMES = ["dark", "light", "auto"];

  // Keys used by older versions
  const OLD_WALLPAPERS = { akis: "flow", gunbatimi: "sunset", kabarcik: "bokeh", yaprak: "bloom", gece: "aurora", dalga: "glass" };

  const WALLPAPERS = {};
  for (const [key, light] of Object.entries(WALLPAPER_FILES)) {
    WALLPAPERS[key] = {
      get name() {
        return t("wp." + key);
      },
      light,
      css: `url("${chrome.runtime.getURL(`wallpapers/${key}.webp`)}") center / cover no-repeat, #000`,
    };
  }

  const DEFAULTS = {
    wallpaper: "flow", // WALLPAPERS key or "custom" (image chosen from the computer)
    lang: I18n.DEFAULT, // interface language (i18n.js → LANGS)
    size: "m", // s | m | l
    widgets: { clock: true, calendar: true, battery: true, note: false },
    // When the mouse leaves the phone, it turns to glass after delay seconds; level: transparency (%)
    glass: { on: false, delay: 5, level: 60 },
    lock: true, // lock screen when the phone opens
    wallDim: true, // dim the wallpaper (so text stays readable on every wallpaper)
    sounds: false, // interface sounds: tap, lock, unlock
    theme: "dark", // dark | light | auto (follows the computer's setting)
    accent: "blue", // ACCENTS key
  };

  async function load() {
    const r = await chrome.storage.local.get([SETTINGS_KEY, IMAGE_KEY]);
    const saved = r[SETTINGS_KEY] || {};
    const settings = {
      ...DEFAULTS,
      ...saved,
      widgets: { ...DEFAULTS.widgets, ...(saved.widgets || {}) },
      glass: { ...DEFAULTS.glass, ...(saved.glass || {}) },
    };
    if (OLD_WALLPAPERS[settings.wallpaper]) settings.wallpaper = OLD_WALLPAPERS[settings.wallpaper];
    if (!I18n.LANGS[settings.lang]) settings.lang = I18n.DEFAULT;
    I18n.setLang(settings.lang);
    if (settings.wallpaper !== "custom" && !WALLPAPERS[settings.wallpaper]) settings.wallpaper = DEFAULTS.wallpaper;
    if (!THEMES.includes(settings.theme)) settings.theme = DEFAULTS.theme;
    if (!ACCENTS[settings.accent]) settings.accent = DEFAULTS.accent;
    return { settings, image: r[IMAGE_KEY] || null };
  }

  function save(settings) {
    return chrome.storage.local.set({ [SETTINGS_KEY]: settings });
  }

  function saveImage(dataUrl) {
    return chrome.storage.local.set({ [IMAGE_KEY]: dataUrl });
  }

  function wallpaperCss(settings, image) {
    if (settings.wallpaper === "custom" && image) return `url("${image}") center / cover no-repeat, #000`;
    return (WALLPAPERS[settings.wallpaper] || WALLPAPERS[DEFAULTS.wallpaper]).css;
  }

  // Scale the chosen image down to what the phone screen needs (keeps storage small)
  async function resizeImage(file, maxSide = 1000) {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d").drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();
    return canvas.toDataURL("image/jpeg", 0.85);
  }

  // --- Battery (the laptop's real charge) -----------------------------------
  const batteryListeners = new Set();
  let battery = null;
  let batteryStarted = false;

  function watchBattery(cb) {
    batteryListeners.add(cb);
    if (battery) cb(battery);
    if (batteryStarted || !navigator.getBattery) return;
    batteryStarted = true;
    navigator
      .getBattery()
      .then((b) => {
        battery = b;
        const fire = () => batteryListeners.forEach((f) => f(b));
        b.addEventListener("levelchange", fire);
        b.addEventListener("chargingchange", fire);
        fire();
      })
      .catch(() => {});
  }

  // --- Widgets -------------------------------------------------------------------

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function createWidgets(container) {
    // Clock
    const clock = el("div", "widget w-clock wide");
    const clockTime = el("div", "w-clock-time");
    const clockDate = el("div", "w-clock-date");
    clock.append(clockDate, clockTime); // Like the iPhone lock screen: the date on top

    // Calendar
    const cal = el("div", "widget w-cal");
    const calHead = el("div", "w-cal-head");
    const calGrid = el("div", "w-cal-grid");
    cal.append(calHead, calGrid);
    let calDay = null;

    function renderCalendar(now) {
      calDay = now.toDateString() + I18n.lang;
      calHead.textContent = now.toLocaleDateString(I18n.locale(), { month: "long", year: "numeric" });
      calGrid.textContent = "";
      for (const d of t("w.days").split(",")) calGrid.append(el("span", "w-cal-dn", d));
      const first = new Date(now.getFullYear(), now.getMonth(), 1);
      const offset = (first.getDay() + 6) % 7; // Monday is the first day
      const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
      for (let i = 0; i < offset; i++) calGrid.append(el("span"));
      for (let d = 1; d <= days; d++) {
        calGrid.append(el("span", d === now.getDate() ? "w-cal-today" : "", String(d)));
      }
    }

    // Battery
    const bat = el("div", "widget w-bat");
    bat.innerHTML = `
      <svg viewBox="0 0 36 36"><circle class="w-bat-track" cx="18" cy="18" r="15.5"/>
      <circle class="w-bat-ring" cx="18" cy="18" r="15.5" pathLength="100"/></svg>
      <div class="w-bat-pct">—</div><div class="w-bat-label"></div>`;
    const batRing = bat.querySelector(".w-bat-ring");
    const batPct = bat.querySelector(".w-bat-pct");
    const batLabel = bat.querySelector(".w-bat-label");
    let lastBattery = null;
    const batLabelText = () => (lastBattery?.charging ? t("w.charging") : t("w.battery"));
    batLabel.textContent = batLabelText();
    watchBattery((b) => {
      lastBattery = b;
      const pct = Math.round(b.level * 100);
      batPct.textContent = pct + "%";
      batRing.style.strokeDasharray = `${pct} 100`;
      batLabel.textContent = batLabelText();
      bat.classList.toggle("charging", b.charging);
      bat.classList.toggle("low", pct <= 20 && !b.charging);
    });

    // Not
    const note = el("div", "widget w-note wide");
    const noteArea = el("textarea", "w-note-text");
    noteArea.placeholder = t("w.notePlaceholder");
    noteArea.spellcheck = false;
    note.append(noteArea);
    chrome.storage.local.get(NOTE_KEY).then((r) => (noteArea.value = r[NOTE_KEY] || ""));
    // Follow changes made elsewhere (another tab, an imported backup) unless the note is being edited
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === "local" && NOTE_KEY in changes && noteArea.ownerDocument.activeElement !== noteArea)
        noteArea.value = changes[NOTE_KEY].newValue || "";
    });
    let noteTimer = null;
    noteArea.addEventListener("input", () => {
      clearTimeout(noteTimer);
      noteTimer = setTimeout(() => chrome.storage.local.set({ [NOTE_KEY]: noteArea.value }), 400);
    });

    const all = { clock, calendar: cal, battery: bat, note };

    function render(settings) {
      container.textContent = "";
      batLabel.textContent = batLabelText();
      noteArea.placeholder = t("w.notePlaceholder");
      for (const key of ["clock", "calendar", "battery", "note"]) {
        if (settings.widgets[key]) container.append(all[key]);
      }
      tick();
    }

    function tick() {
      const now = new Date();
      clockTime.textContent = I18n.time(now);
      clockDate.textContent = I18n.upperFirst(now.toLocaleDateString(I18n.locale(), { weekday: "long", day: "numeric", month: "long" }));
      if (calDay !== now.toDateString() + I18n.lang) renderCalendar(now);
    }

    return { render, tick };
  }

  // --- Settings screen ---------------------------------------------------------
  const WIDGET_NAMES = { clock: "w.clock", calendar: "w.calendar", battery: "w.battery", note: "w.note" };
  // Colored icons at the start of rows, like iPhone Settings (original, simple line icons)
  const SET_ICONS = {
    clock: ["#ff9500", '<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>'],
    calendar: ["#ff3b30", '<rect x="4.5" y="5.5" width="15" height="14" rx="2.5"/><path d="M4.5 10h15M9 3.5v4M15 3.5v4"/>'],
    battery: ["#34c759", '<rect x="3.5" y="8" width="15" height="8" rx="2"/><path d="M21 11v2M6.5 11v2"/>'],
    note: ["#ffcc00", '<path d="M6 4.5h12v15H6zM9 9h6M9 12.5h6M9 16h3"/>'],
    lock: ["#5e5ce6", '<rect x="6" y="10.5" width="12" height="9" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>'],
    dim: ["#636366", '<circle cx="12" cy="12" r="7.5"/><path d="M12 4.5a7.5 7.5 0 0 1 0 15z" fill="currentColor"/>'],
    glass: ["#0a84ff", '<path d="M12 4s5.5 6 5.5 9.5a5.5 5.5 0 0 1-11 0C6.5 10 12 4 12 4z"/>'],
    wallpaper: ["#32ade6", '<rect x="5" y="3.5" width="14" height="17" rx="3"/><path d="M5 16l4.5-4.5 3.5 3.5 2-2 4 4"/>'],
    widgets: ["#af52de", '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="16" height="7" rx="2"/>'],
    apps: ["#007aff", '<rect x="4" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8"/>'],
    size: ["#8e8e93", '<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M10.5 18h3"/>'],
    language: ["#ff2d55", '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c2.6 2.6 2.6 13.4 0 16M12 4c-2.6 2.6-2.6 13.4 0 16"/>'],
    sound: ["#ff3b30", '<path d="M5 9.5h3l4-3.5v12l-4-3.5H5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>'],
    backup: ["#30b0c7", '<path d="M12 4v10M8 10.5l4 4 4-4"/><path d="M5 15.5v2A2.5 2.5 0 0 0 7.5 20h9a2.5 2.5 0 0 0 2.5-2.5v-2"/>'],
    appearance: ["#5e5ce6", '<circle cx="12" cy="12" r="7.5"/><path d="M12 4.5v15a7.5 7.5 0 0 0 0-15z" fill="currentColor"/>'],
    gestures: ["#ff9f0a", '<path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11m0-1.5a1.5 1.5 0 0 1 3 0V12m0-1a1.5 1.5 0 0 1 3 0v3.5A5.5 5.5 0 0 1 12.5 20h-1A5.5 5.5 0 0 1 6 14.5V12a1.5 1.5 0 0 1 3 0"/>'],
  };
  const setIcon = (key) =>
    `<span class="set-ico" style="--c:${SET_ICONS[key][0]}"><svg viewBox="0 0 24 24">${SET_ICONS[key][1]}</svg></span>`;
  const SIZE_NAMES = { s: "set.small", m: "set.medium", l: "set.large" };

  // state: { settings, image }  onChange(state, hint): called when a setting changes
  // (hint "glass-preview": the transparency is being dragged, the phone briefly turns to glass to show it)
  // opts.page: open this page right away (used when the language changes and the view is rebuilt).
  // Returns { back(), reset(), page } for phone.js: back() leaves a page (false on the root list).
  function createSettingsView(container, state, onChange, opts = {}) {
    // iPhone-style navigation: a short root list; anything that takes room has its own page that
    // slides in from the right ("‹ Settings" or the back gesture returns, see back() below).
    const chev = '<svg class="set-chev" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>';
    const link = (page, icon, label) =>
      `<button type="button" class="set-row set-link" data-go="${page}">${setIcon(icon)}<span>${label}</span>` +
      `<em class="set-val" data-val="${page}"></em>${chev}</button>`;
    const sub = (page, title, body) =>
      `<div class="set-page" data-page="${page}" inert>` +
      `<button type="button" class="set-back"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg><span>${t("set.title")}</span></button>` +
      `<div class="set-title">${title}</div>${body}</div>`;
    container.innerHTML = `
      <div class="set-stack">
        <div class="set-page set-root">
          <div class="set-title">${t("set.title")}</div>
          <div class="set-profile">
            <div class="set-avatar"><svg viewBox="0 0 24 24"><path d="M8 2.5h8A2.5 2.5 0 0 1 18.5 5v14a2.5 2.5 0 0 1-2.5 2.5H8A2.5 2.5 0 0 1 5.5 19V5A2.5 2.5 0 0 1 8 2.5zm2 1.8a.7.7 0 0 0 0 1.4h4a.7.7 0 0 0 0-1.4z"/></svg></div>
            <div><b>${t("phone.name")}</b><span>${t("phone.tagline")}</span></div>
          </div>
          <section class="set-list">
            ${link("appearance", "appearance", t("set.appearance"))}
            ${link("wallpaper", "wallpaper", t("set.wallpaper"))}
            ${link("widgets", "widgets", t("set.widgets"))}
          </section>
          <section class="set-list">
            <label class="set-row">${setIcon("lock")}<span>${t("set.lockOnOpen")}</span><input type="checkbox" class="switch lock-on"></label>
            <label class="set-row">${setIcon("sound")}<span>${t("set.sounds")}</span><input type="checkbox" class="switch sound-on"></label>
            ${link("size", "size", t("set.size"))}
          </section>
          <section class="set-list">
            ${link("apps", "apps", t("set.apps"))}
            ${link("glass", "glass", t("set.glass"))}
          </section>
          <section class="set-list">
            ${link("language", "language", t("set.language"))}
            ${link("gestures", "gestures", t("set.gestures"))}
            ${link("backup", "backup", t("set.backup"))}
          </section>
        </div>
        ${sub("wallpaper", t("set.wallpaper"), `
          <section><div class="wp-grid"></div></section>
          <section class="set-list">
            <label class="set-row">${setIcon("dim")}<span>${t("set.dim")}</span><input type="checkbox" class="switch dim-on"></label>
          </section>`)}
        ${sub("appearance", t("set.appearance"), `
          <section>
            <h4>${t("set.theme")}</h4>
            <div class="set-list set-checks theme-seg"></div>
            <p class="set-hint set-hint-after">${t("set.themeHelp")}</p>
          </section>
          <section>
            <h4>${t("set.accent")}</h4>
            <div class="set-list accent-row"></div>
          </section>`)}
        ${sub("widgets", t("set.widgets"), `<section class="set-list w-list"></section>`)}
        ${sub("size", t("set.size"), `<section class="set-list set-checks size-seg"></section>`)}
        ${sub("apps", t("set.apps"), `
          <section>
            <div class="set-list app-list"></div>
            <p class="set-hint set-hint-after">${t("set.appsHelp")}</p>
          </section>
          <section>
            <h4>${t("set.addApp")}</h4>
            <form class="set-list app-add" autocomplete="off" novalidate>
              <label class="set-row set-field"><input class="app-name" maxlength="24" spellcheck="false" placeholder="${t("set.appName")}"></label>
              <label class="set-row set-field"><input class="app-url" inputmode="url" spellcheck="false" placeholder="${t("set.appUrl")}"></label>
              <label class="set-row"><span>${t("set.appDesktop")}</span><input type="checkbox" class="switch app-desktop"></label>
              <div class="set-row set-actions"><span class="app-msg" role="status"></span><button type="submit" class="set-btn">${t("set.add")}</button></div>
            </form>
            <p class="set-hint set-hint-after">${t("set.addHelp")}</p>
          </section>`)}
        ${sub("glass", t("set.glass"), `
          <section class="set-list">
            <label class="set-row">${setIcon("glass")}<span>${t("set.glassOn")}</span><input type="checkbox" class="switch glass-on"></label>
            <div class="set-row set-slider">
              <span>${t("set.delay")}</span><input type="range" class="glass-delay" min="1" max="30" step="1"><b class="glass-delay-v"></b>
            </div>
            <div class="set-row set-slider">
              <span>${t("set.opacity")}</span><input type="range" class="glass-level" min="10" max="90" step="5"><b class="glass-level-v"></b>
            </div>
          </section>`)}
        ${sub("language", t("set.language"), `<section class="set-list set-checks lang-seg"></section>`)}
        ${sub("gestures", t("set.gestures"), `<p class="set-hint">${t("set.gesturesHelp")}</p>`)}
        ${sub("backup", t("set.backup"), `
          <section class="set-list">
            <button type="button" class="set-row set-link set-action backup-export">${t("set.export")}</button>
            <label class="set-row set-link set-action">${t("set.import")}<input type="file" class="backup-file" accept="application/json,.json" hidden></label>
          </section>
          <p class="set-hint set-hint-after backup-msg" role="status"></p>
          <p class="set-hint set-hint-after">${t("set.backupHelp")}</p>`)}
      </div>
    `;

    const stack = container.querySelector(".set-stack");
    const root = container.querySelector(".set-root");
    const pages = [...container.querySelectorAll(".set-page[data-page]")];
    let current = null;
    function go(page, { instant = false } = {}) {
      current = pages.some((p) => p.dataset.page === page) ? page : null;
      stack.classList.toggle("instant", instant);
      stack.classList.toggle("sub", !!current);
      for (const p of pages) {
        const on = p.dataset.page === current;
        p.classList.toggle("shown", on);
        p.inert = !on;
        if (on) p.scrollTop = 0;
      }
      root.inert = !!current;
      if (instant) requestAnimationFrame(() => requestAnimationFrame(() => stack.classList.remove("instant")));
    }
    for (const b of container.querySelectorAll("[data-go]")) b.addEventListener("click", () => go(b.dataset.go));
    for (const b of container.querySelectorAll(".set-back")) b.addEventListener("click", () => go(null));
    // Current value shown on the right of a root row ("Medium", "On", "English", …)
    const setVal = (page, text) => {
      const v = container.querySelector(`[data-val="${page}"]`);
      if (v) v.textContent = text;
      return v;
    };

    const wpGrid = container.querySelector(".wp-grid");
    const wList = container.querySelector(".w-list");
    const sizeSeg = container.querySelector(".size-seg");

    const commit = () => {
      save(state.settings);
      onChange(state);
      refresh();
    };

    // Wallpaper swatches
    const swatches = {};
    for (const [key, wp] of Object.entries(WALLPAPERS)) {
      const b = el("button", "wp-swatch");
      b.title = wp.name;
      b.style.background = wp.css;
      b.addEventListener("click", () => {
        state.settings.wallpaper = key;
        commit();
      });
      swatches[key] = b;
      wpGrid.append(b);
    }
    // Image from the computer
    const custom = el("label", "wp-swatch wp-custom");
    custom.title = t("set.customImage");
    const file = el("input");
    file.type = "file";
    file.accept = "image/*";
    custom.append(el("span", "wp-plus", "+"), file);
    file.addEventListener("change", async () => {
      const f = file.files && file.files[0];
      if (!f) return;
      try {
        state.image = await resizeImage(f);
        await saveImage(state.image);
        state.settings.wallpaper = "custom";
        commit();
      } catch (err) {
        console.warn("Overphone: could not read image", err);
      }
      file.value = "";
    });
    swatches.custom = custom;
    wpGrid.append(custom);

    // Widget switches
    const toggles = {};
    for (const [key, name] of Object.entries(WIDGET_NAMES)) {
      const row = el("label", "set-row");
      const box = el("input", "switch");
      box.type = "checkbox";
      box.addEventListener("change", () => {
        state.settings.widgets[key] = box.checked;
        commit();
      });
      row.insertAdjacentHTML("beforeend", setIcon(key));
      row.append(el("span", "", t(name)), box);
      toggles[key] = box;
      wList.append(row);
    }

    // Phone size
    const sizeBtns = {};
    for (const [key, name] of Object.entries(SIZE_NAMES)) {
      const b = el("button", "set-row set-check", t(name));
      b.type = "button";
      b.addEventListener("click", () => {
        state.settings.size = key;
        commit();
      });
      sizeBtns[key] = b;
      sizeSeg.append(b);
    }

    // Appearance: theme (pick-one list) and accent color (swatches)
    const THEME_NAMES = { dark: "set.dark", light: "set.light", auto: "set.auto" };
    const themeBtns = {};
    const themeSeg = container.querySelector(".theme-seg");
    for (const [key, name] of Object.entries(THEME_NAMES)) {
      const b = el("button", "set-row set-check", t(name));
      b.type = "button";
      b.addEventListener("click", () => {
        state.settings.theme = key;
        commit();
      });
      themeBtns[key] = b;
      themeSeg.append(b);
    }
    const accentBtns = {};
    const accentRow = container.querySelector(".accent-row");
    for (const [key, [dark]] of Object.entries(ACCENTS)) {
      const b = el("button", "accent-dot");
      b.type = "button";
      b.style.setProperty("--c", dark);
      b.title = t("accent." + key);
      b.setAttribute("aria-label", t("accent." + key));
      b.addEventListener("click", () => {
        state.settings.accent = key;
        commit();
      });
      accentBtns[key] = b;
      accentRow.append(b);
    }

    // Language (changing it re-renders the whole interface, see phone.js)
    const langSeg = container.querySelector(".lang-seg");
    for (const [key, name] of Object.entries(I18n.LANGS)) {
      const b = el("button", "set-row set-check", name);
      b.type = "button";
      b.classList.toggle("selected", state.settings.lang === key);
      b.addEventListener("click", () => {
        if (state.settings.lang === key) return;
        state.settings.lang = key;
        save(state.settings);
        I18n.setLang(key);
      });
      langSeg.append(b);
    }

    // Lock screen
    const lockOn = container.querySelector(".lock-on");
    lockOn.addEventListener("change", () => {
      state.settings.lock = lockOn.checked;
      commit();
    });

    // Backup: export to / import from a JSON file. Only known keys are written back, each one checked
    // (an edited or foreign file can't inject other storage keys or non-image data).
    const backupMsg = container.querySelector(".backup-msg");
    const backupFile = container.querySelector(".backup-file");
    const HOME_KEY = "telefonHome";
    const BACKUP_KEYS = [SETTINGS_KEY, HOME_KEY, globalThis.OverphoneUserApps.CUSTOM_KEY, globalThis.OverphoneUserApps.HIDDEN_KEY, NOTE_KEY, NOTES_KEY, IMAGE_KEY];
    const sayBackup = (key, vars, ok = false) => {
      backupMsg.textContent = t(key, vars);
      backupMsg.classList.toggle("ok", ok);
    };
    container.querySelector(".backup-export").addEventListener("click", async () => {
      const r = await chrome.storage.local.get(BACKUP_KEYS);
      const data = {};
      for (const k of BACKUP_KEYS) if (r[k] !== undefined) data[k] = r[k];
      const json = JSON.stringify({ app: "overphone", version: 1, exported: new Date().toISOString(), data }, null, 2);
      const d = new Date();
      const ymd = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
      const file = `overphone-backup-${ymd}.json`;
      const doc = container.ownerDocument;
      const a = doc.createElement("a");
      a.href = URL.createObjectURL(new Blob([json], { type: "application/json" }));
      a.download = file;
      container.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      sayBackup("set.exported", { file }, true);
    });
    backupFile.addEventListener("change", async () => {
      const f = backupFile.files && backupFile.files[0];
      backupFile.value = "";
      if (!f) return;
      if (f.size > 10 * 1024 * 1024) return sayBackup("set.importBig");
      const values = parseBackup(await f.text().catch(() => ""));
      if (!values) return sayBackup("set.importErr");
      await chrome.storage.local.set(values);
      Object.assign(state, await load()); // also applies the backup's language
      onChange(state, "imported");
      refresh();
      await readApps();
      renderApps();
      sayBackup("set.imported", null, true);
    });

    // Interface sounds (a short tap plays when they are turned on)
    const soundOn = container.querySelector(".sound-on");
    soundOn.addEventListener("change", () => {
      state.settings.sounds = soundOn.checked;
      commit();
      if (soundOn.checked) onChange(state, "sound-preview");
    });

    // Dim the wallpaper
    const dimOn = container.querySelector(".dim-on");
    dimOn.addEventListener("change", () => {
      state.settings.wallDim = dimOn.checked;
      commit();
    });

    // Apps: hide built-in apps, add / remove websites. The phone (phone.js) and the network rules
    // (background.js) follow chrome.storage.onChanged, in every tab.
    const U = globalThis.OverphoneUserApps;
    const MAX_CUSTOM = 30;
    const appList = container.querySelector(".app-list");
    const addForm = container.querySelector(".app-add");
    const addName = addForm.querySelector(".app-name");
    const addUrl = addForm.querySelector(".app-url");
    const addDesktop = addForm.querySelector(".app-desktop");
    const addMsg = addForm.querySelector(".app-msg");
    const builtins = Array.isArray(globalThis.TELEFON_APPS) ? globalThis.TELEFON_APPS : [];
    let stored = { custom: [], hidden: [] }; // raw storage values

    async function readApps() {
      const r = await chrome.storage.local.get([U.CUSTOM_KEY, U.HIDDEN_KEY]);
      stored = {
        custom: Array.isArray(r[U.CUSTOM_KEY]) ? r[U.CUSTOM_KEY] : [],
        hidden: Array.isArray(r[U.HIDDEN_KEY]) ? r[U.HIDDEN_KEY] : [],
      };
    }

    function appIcon(app) {
      const ico = el("span", "set-app-ico");
      ico.style.background = app.color || "#3a3a3c";
      if (app.logo) {
        ico.innerHTML = app.logo; // bundled artwork from apps.js (never user input)
        ico.classList.add("has-logo");
      } else ico.textContent = app.icon || I18n.appName(app).slice(0, 1);
      return ico;
    }

    function appRow(app, control) {
      const row = el("div", "set-row");
      const label = el("span", "set-app-name");
      label.textContent = I18n.appName(app);
      if (app.custom) {
        const sub = el("small");
        sub.textContent = U.host(app.url);
        label.append(sub);
      }
      row.append(appIcon(app), label, control);
      return row;
    }

    function renderApps() {
      appList.textContent = "";
      setVal("apps", String(builtins.filter((a) => !stored.hidden.includes(a.name)).length + stored.custom.length));
      for (const app of builtins) {
        const sw = el("input", "switch");
        sw.type = "checkbox";
        sw.checked = !stored.hidden.includes(app.name);
        sw.setAttribute("aria-label", I18n.appName(app));
        sw.addEventListener("change", async () => {
          const hidden = new Set(stored.hidden);
          if (sw.checked) hidden.delete(app.name);
          else hidden.add(app.name);
          await chrome.storage.local.set({ [U.HIDDEN_KEY]: [...hidden] });
          await readApps();
        });
        const row = appRow(app, sw);
        row.addEventListener("click", (e) => {
          if (e.target !== sw) sw.click();
        });
        appList.append(row);
      }
      stored.custom.forEach((entry, i) => {
        const app = U.make(entry);
        if (!app) return;
        const del = el("button", "set-del");
        del.type = "button";
        del.title = t("set.removeApp", { name: app.name });
        del.setAttribute("aria-label", del.title);
        del.innerHTML = '<svg viewBox="0 0 24 24"><path d="M6 12h12"/></svg>';
        del.addEventListener("click", async () => {
          const custom = stored.custom.filter((_, k) => k !== i);
          await chrome.storage.local.set({ [U.CUSTOM_KEY]: custom });
          await readApps();
          renderApps();
        });
        appList.append(appRow(app, del));
      });
    }

    addForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = U.cleanName(addName.value);
      const url = U.parseUrl(addUrl.value);
      const say = (key, vars, ok = false) => {
        addMsg.textContent = t(key, vars);
        addMsg.classList.toggle("ok", ok);
      };
      await readApps();
      const taken = new Set([...builtins.map((a) => a.name), "Settings", ...stored.custom.map((c) => U.cleanName(c?.name))].map((n) => n.toLowerCase()));
      for (const a of builtins) for (const n of Object.values(a.names || {})) taken.add(n.toLowerCase());
      taken.add(t("set.title").toLowerCase());
      if (!name) return say("set.errName"), addName.focus();
      if (!url) return say("set.errUrl"), addUrl.focus();
      if (taken.has(name.toLowerCase())) return say("set.errTaken"), addName.focus();
      if (stored.custom.length >= MAX_CUSTOM) return say("set.errMax", { n: MAX_CUSTOM });
      await chrome.storage.local.set({ [U.CUSTOM_KEY]: [...stored.custom, { name, url, desktop: addDesktop.checked }] });
      await readApps();
      renderApps();
      addForm.reset();
      say("set.added", { name }, true);
    });
    // Typing in the form must not trigger the phone's own shortcuts (Ctrl+K etc.)
    for (const input of [addName, addUrl]) input.addEventListener("keydown", (e) => e.stopPropagation());

    readApps().then(renderApps, () => {});

    // Glass mode
    const glassOn = container.querySelector(".glass-on");
    const glassDelay = container.querySelector(".glass-delay");
    const glassLevel = container.querySelector(".glass-level");
    const glassDelayV = container.querySelector(".glass-delay-v");
    const glassLevelV = container.querySelector(".glass-level-v");
    glassOn.addEventListener("change", () => {
      state.settings.glass.on = glassOn.checked;
      commit();
    });
    // Apply right away while dragging (with the transparency preview), save on release
    glassDelay.addEventListener("input", () => {
      state.settings.glass.delay = Number(glassDelay.value);
      refresh();
    });
    glassLevel.addEventListener("input", () => {
      state.settings.glass.level = Number(glassLevel.value);
      onChange(state, "glass-preview");
      refresh();
    });
    for (const r of [glassDelay, glassLevel]) r.addEventListener("change", commit);

    function refresh() {
      const s = state.settings;
      lockOn.checked = s.lock !== false;
      soundOn.checked = !!s.sounds;
      dimOn.checked = s.wallDim !== false;
      glassOn.checked = s.glass.on;
      glassDelay.value = s.glass.delay;
      glassLevel.value = s.glass.level;
      glassDelay.disabled = glassLevel.disabled = !s.glass.on;
      glassDelayV.textContent = t("set.seconds", { n: s.glass.delay });
      glassLevelV.textContent = t("set.percent", { n: s.glass.level });
      for (const [key, b] of Object.entries(swatches)) b.classList.toggle("selected", s.wallpaper === key);
      if (state.image) {
        custom.style.background = `url("${state.image}") center / cover no-repeat`;
        custom.classList.add("has-image");
      }
      for (const [key, box] of Object.entries(toggles)) box.checked = !!s.widgets[key];
      for (const [key, b] of Object.entries(sizeBtns)) b.classList.toggle("selected", s.size === key);
      setVal("size", t(SIZE_NAMES[s.size] || SIZE_NAMES.m));
      for (const [key, b] of Object.entries(themeBtns)) b.classList.toggle("selected", s.theme === key);
      for (const [key, b] of Object.entries(accentBtns)) {
        b.classList.toggle("selected", s.accent === key);
        b.setAttribute("aria-pressed", String(s.accent === key));
      }
      setVal("appearance", t(THEME_NAMES[s.theme] || THEME_NAMES.dark));
      setVal("glass", t(s.glass.on ? "set.on" : "set.off"));
      setVal("language", I18n.LANGS[s.lang] || "");
      setVal("widgets", String(Object.values(s.widgets).filter(Boolean).length));
      const wp = setVal("wallpaper", "");
      wp.classList.add("set-val-wp");
      wp.style.background = wallpaperCss(s, state.image);
    }
    refresh();

    if (opts.page) go(opts.page, { instant: true });
    return {
      back() {
        if (!current) return false;
        go(null);
        return true;
      },
      reset() {
        go(null, { instant: true });
        root.scrollTop = 0;
      },
      get page() {
        return current;
      },
    };
  }

  // --- Backup file checks -------------------------------------------------------
  const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
  const strList = (v, max = 200) =>
    Array.isArray(v) ? v.filter((s) => typeof s === "string" && s.length <= 60).slice(0, max) : [];

  function sanitizeSettings(raw) {
    const out = {};
    if (typeof raw.wallpaper === "string" && (raw.wallpaper === "custom" || WALLPAPERS[raw.wallpaper] || OLD_WALLPAPERS[raw.wallpaper]))
      out.wallpaper = raw.wallpaper;
    if (typeof raw.lang === "string" && I18n.LANGS[raw.lang]) out.lang = raw.lang;
    if (["s", "m", "l"].includes(raw.size)) out.size = raw.size;
    if (THEMES.includes(raw.theme)) out.theme = raw.theme;
    if (typeof raw.accent === "string" && Object.hasOwn(ACCENTS, raw.accent)) out.accent = raw.accent;
    for (const k of ["lock", "wallDim", "sounds"]) if (typeof raw[k] === "boolean") out[k] = raw[k];
    if (isObj(raw.widgets)) {
      out.widgets = {};
      for (const k of Object.keys(DEFAULTS.widgets)) if (typeof raw.widgets[k] === "boolean") out.widgets[k] = raw.widgets[k];
    }
    if (isObj(raw.glass)) {
      const g = raw.glass;
      out.glass = {};
      if (typeof g.on === "boolean") out.glass.on = g.on;
      if (Number.isFinite(g.delay)) out.glass.delay = Math.min(30, Math.max(1, Math.round(g.delay)));
      if (Number.isFinite(g.level)) out.glass.level = Math.min(90, Math.max(10, Math.round(g.level / 5) * 5));
    }
    return out;
  }

  // JSON text → { storageKey: value } to write, or null when it isn't a usable Overphone backup
  function parseBackup(text) {
    let j;
    try {
      j = JSON.parse(text);
    } catch {
      return null;
    }
    if (!isObj(j) || j.app !== "overphone" || !isObj(j.data)) return null;
    const d = j.data;
    const U = globalThis.OverphoneUserApps;
    const out = {};
    if (isObj(d[SETTINGS_KEY])) out[SETTINGS_KEY] = sanitizeSettings(d[SETTINGS_KEY]);
    if (isObj(d.telefonHome)) {
      const h = d.telefonHome;
      out.telefonHome = {
        dock: strList(h.dock, 4),
        grid: strList(h.grid),
        known: strList(h.known),
        hidden: strList(h.hidden),
        recent: strList(h.recent, 8),
      };
    }
    if (Array.isArray(d[U.CUSTOM_KEY]))
      out[U.CUSTOM_KEY] = d[U.CUSTOM_KEY]
        .filter((e) => U.make(e))
        .map((e) => ({ name: U.cleanName(e.name), url: U.parseUrl(e.url), desktop: !!e.desktop }))
        .slice(0, 30);
    if (Array.isArray(d[U.HIDDEN_KEY])) out[U.HIDDEN_KEY] = strList(d[U.HIDDEN_KEY]);
    if (typeof d[NOTE_KEY] === "string") out[NOTE_KEY] = d[NOTE_KEY].slice(0, 5000);
    if (Array.isArray(d[NOTES_KEY]))
      out[NOTES_KEY] = d[NOTES_KEY]
        .filter((n) => n && typeof n.text === "string")
        .map((n) => ({ id: String(n.id).slice(0, 40), text: n.text.slice(0, 20000), updated: Number.isFinite(n.updated) ? n.updated : 0 }))
        .slice(0, 200);
    const img = d[IMAGE_KEY];
    if (typeof img === "string" && img.length < 8_000_000 && /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(img))
      out[IMAGE_KEY] = img;
    return Object.keys(out).length ? out : null;
  }

  // Average brightness of a bundled wallpaper (null for custom images: phone.js measures those)
  function wallpaperLight(settings) {
    if (settings.wallpaper === "custom") return null;
    return (WALLPAPERS[settings.wallpaper] || WALLPAPERS[DEFAULTS.wallpaper]).light;
  }

  globalThis.TelefonHome = {
    load,
    wallpaperCss,
    wallpaperLight,
    ACCENTS,
    watchBattery,
    createWidgets,
    createSettingsView,
  };
})();
