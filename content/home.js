// Overphone – ana ekran parçaları: duvar kağıtları, widget'lar ve Ayarlar ekranı.
// phone.js'ten önce enjekte edilir ve globalThis.TelefonHome üzerinden kullanılır.

(() => {
  const SETTINGS_KEY = "telefonSettings";
  const IMAGE_KEY = "telefonWallpaperImage";
  const NOTE_KEY = "telefonNote";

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
    // Fare telefondan ayrılınca, delay saniye sonra telefon camlaşır; level: saydamlık (%)
    glass: { on: false, delay: 5, level: 60 },
    lock: true, // telefon açılınca kilit ekranı
    wallDim: true, // duvar kağıdını karart (yazılar her duvar kağıdında okunsun)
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

  // Seçilen resmi telefon ekranına yetecek boyuta küçült (depolama küçük kalsın)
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

  // --- Pil (laptopun gerçek şarjı) -----------------------------------------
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

  // --- Widget'lar ------------------------------------------------------------

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function createWidgets(container) {
    // Saat
    const clock = el("div", "widget w-clock wide");
    const clockTime = el("div", "w-clock-time");
    const clockDate = el("div", "w-clock-date");
    clock.append(clockDate, clockTime); // iPhone kilit ekranı gibi: tarih üstte

    // Takvim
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
      const offset = (first.getDay() + 6) % 7; // Pazartesi ilk gün
      const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
      for (let i = 0; i < offset; i++) calGrid.append(el("span"));
      for (let d = 1; d <= days; d++) {
        calGrid.append(el("span", d === now.getDate() ? "w-cal-today" : "", String(d)));
      }
    }

    // Pil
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
      clockDate.textContent = now.toLocaleDateString(I18n.locale(), { weekday: "long", day: "numeric", month: "long" });
      if (calDay !== now.toDateString() + I18n.lang) renderCalendar(now);
    }

    return { render, tick };
  }

  // --- Ayarlar ekranı --------------------------------------------------------
  const WIDGET_NAMES = { clock: "w.clock", calendar: "w.calendar", battery: "w.battery", note: "w.note" };
  // iPhone Ayarlar'daki gibi satır başı renkli simgeler (özgün, basit çizgi simgeler)
  const SET_ICONS = {
    clock: ["#ff9500", '<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>'],
    calendar: ["#ff3b30", '<rect x="4.5" y="5.5" width="15" height="14" rx="2.5"/><path d="M4.5 10h15M9 3.5v4M15 3.5v4"/>'],
    battery: ["#34c759", '<rect x="3.5" y="8" width="15" height="8" rx="2"/><path d="M21 11v2M6.5 11v2"/>'],
    note: ["#ffcc00", '<path d="M6 4.5h12v15H6zM9 9h6M9 12.5h6M9 16h3"/>'],
    lock: ["#5e5ce6", '<rect x="6" y="10.5" width="12" height="9" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>'],
    dim: ["#636366", '<circle cx="12" cy="12" r="7.5"/><path d="M12 4.5a7.5 7.5 0 0 1 0 15z" fill="currentColor"/>'],
    glass: ["#0a84ff", '<path d="M12 4s5.5 6 5.5 9.5a5.5 5.5 0 0 1-11 0C6.5 10 12 4 12 4z"/>'],
  };
  const setIcon = (key) =>
    `<span class="set-ico" style="--c:${SET_ICONS[key][0]}"><svg viewBox="0 0 24 24">${SET_ICONS[key][1]}</svg></span>`;
  const SIZE_NAMES = { s: "set.small", m: "set.medium", l: "set.large" };

  // state: { settings, image }  onChange(state, hint): ayar değişince çağrılır
  // (hint "glass-preview": saydamlık kaydırılıyor, telefon kısa süre camlaşıp göstersin)
  function createSettingsView(container, state, onChange) {
    container.innerHTML = `
      <div class="set-title">${t("set.title")}</div>
      <div class="set-profile">
        <div class="set-avatar"><svg viewBox="0 0 24 24"><path d="M8 2.5h8A2.5 2.5 0 0 1 18.5 5v14a2.5 2.5 0 0 1-2.5 2.5H8A2.5 2.5 0 0 1 5.5 19V5A2.5 2.5 0 0 1 8 2.5zm2 1.8a.7.7 0 0 0 0 1.4h4a.7.7 0 0 0 0-1.4z"/></svg></div>
        <div><b>${t("phone.name")}</b><span>${t("phone.tagline")}</span></div>
      </div>
      <section>
        <h4>${t("set.wallpaper")}</h4>
        <div class="wp-grid"></div>
      </section>
      <section>
        <div class="set-list">
          <label class="set-row">${setIcon("dim")}<span>${t("set.dim")}</span><input type="checkbox" class="switch dim-on"></label>
        </div>
      </section>
      <section>
        <h4>${t("set.widgets")}</h4>
        <div class="set-list w-list"></div>
      </section>
      <section>
        <h4>${t("set.lockScreen")}</h4>
        <div class="set-list">
          <label class="set-row">${setIcon("lock")}<span>${t("set.lockOnOpen")}</span><input type="checkbox" class="switch lock-on"></label>
        </div>
      </section>
      <section>
        <h4>${t("set.size")}</h4>
        <div class="seg size-seg"></div>
      </section>
      <section>
        <h4>${t("set.language")}</h4>
        <div class="seg lang-seg"></div>
      </section>
      <section>
        <h4>${t("set.apps")}</h4>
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
      </section>
      <section>
        <h4>${t("set.glass")}</h4>
        <div class="set-list">
          <label class="set-row">${setIcon("glass")}<span>${t("set.glassOn")}</span><input type="checkbox" class="switch glass-on"></label>
          <div class="set-row set-slider">
            <span>${t("set.delay")}</span><input type="range" class="glass-delay" min="1" max="30" step="1"><b class="glass-delay-v"></b>
          </div>
          <div class="set-row set-slider">
            <span>${t("set.opacity")}</span><input type="range" class="glass-level" min="10" max="90" step="5"><b class="glass-level-v"></b>
          </div>
        </div>
      </section>
      <section>
        <h4>${t("set.gestures")}</h4>
        <p class="set-hint">${t("set.gesturesHelp")}</p>
      </section>
    `;

    const wpGrid = container.querySelector(".wp-grid");
    const wList = container.querySelector(".w-list");
    const sizeSeg = container.querySelector(".size-seg");

    const commit = () => {
      save(state.settings);
      onChange(state);
      refresh();
    };

    // Duvar kağıdı örnekleri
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
    // Bilgisayardan resim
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

    // Widget anahtarları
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

    // Boyut
    const sizeBtns = {};
    for (const [key, name] of Object.entries(SIZE_NAMES)) {
      const b = el("button", "", t(name));
      b.addEventListener("click", () => {
        state.settings.size = key;
        commit();
      });
      sizeBtns[key] = b;
      sizeSeg.append(b);
    }

    // Language (changing it re-renders the whole interface, see phone.js)
    const langSeg = container.querySelector(".lang-seg");
    for (const [key, name] of Object.entries(I18n.LANGS)) {
      const b = el("button", "", name);
      b.classList.toggle("selected", state.settings.lang === key);
      b.addEventListener("click", () => {
        if (state.settings.lang === key) return;
        state.settings.lang = key;
        save(state.settings);
        I18n.setLang(key);
      });
      langSeg.append(b);
    }

    // Kilit ekranı
    const lockOn = container.querySelector(".lock-on");
    lockOn.addEventListener("change", () => {
      state.settings.lock = lockOn.checked;
      commit();
    });

    // Duvar kağıdını karart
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

    // Cam görünüm
    const glassOn = container.querySelector(".glass-on");
    const glassDelay = container.querySelector(".glass-delay");
    const glassLevel = container.querySelector(".glass-level");
    const glassDelayV = container.querySelector(".glass-delay-v");
    const glassLevelV = container.querySelector(".glass-level-v");
    glassOn.addEventListener("change", () => {
      state.settings.glass.on = glassOn.checked;
      commit();
    });
    // Kaydırırken anında uygula (saydamlık önizlemesiyle), bırakınca kaydet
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
    }
    refresh();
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
    watchBattery,
    createWidgets,
    createSettingsView,
  };
})();
