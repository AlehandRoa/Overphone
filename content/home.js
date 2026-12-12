// Telefon – ana ekran parçaları: duvar kağıtları, widget'lar ve Ayarlar ekranı.
// phone.js'ten önce enjekte edilir ve globalThis.TelefonHome üzerinden kullanılır.

(() => {
  const SETTINGS_KEY = "telefonSettings";
  const IMAGE_KEY = "telefonWallpaperImage";
  const NOTE_KEY = "telefonNote";

  // --- Duvar kağıtları -------------------------------------------------------
  // Hepsi burada SVG olarak çizilir
  // (dışarıdan resim indirilmez); telefon ekranı oranında, her boyda keskin.
  const W = 390;
  const H = 844;

  // Aynı yıldızlar her açılışta aynı yerde olsun diye basit sabit tohumlu rastgele sayı
  function rng(seed) {
    let s = seed;
    return () => ((s = (s * 16807) % 2147483647) / 2147483647);
  }

  function stars(seed, count, maxY = H) {
    const r = rng(seed);
    let out = "";
    for (let i = 0; i < count; i++) {
      const size = r() < 0.08 ? 1.3 : 0.4 + r() * 0.6;
      out += `<circle cx="${(r() * W).toFixed(1)}" cy="${(r() * maxY).toFixed(1)}" r="${size.toFixed(2)}" fill="#fff" opacity="${(0.35 + r() * 0.65).toFixed(2)}"/>`;
    }
    return out;
  }

  // Işığı sol üstten alan küre: aydınlık taraf → gölge → gece tarafı
  const sphere = (id, light, mid, dark, fx = 0.3, fy = 0.25) =>
    `<radialGradient id="${id}" cx="${fx}" cy="${fy}" r="0.85" fx="${fx}" fy="${fy}">` +
    `<stop offset="0" stop-color="${light}"/><stop offset="0.45" stop-color="${mid}"/>` +
    `<stop offset="0.8" stop-color="${dark}"/><stop offset="1" stop-color="#000"/></radialGradient>`;

  const blur = (id, d) => `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${d}"/></filter>`;

  // iPhone lansman duvar kağıtlarının *havasında* özgün çizimler (Apple'ın görselleri telif
  // kapsamında olduğu için birebir kopya değil): yumuşak renk dalgaları, ışık kabarcıkları.
  const ART = {
    // Koyu zeminde mor-mavi akışkan dalgalar (iOS 7 havası)
    akis: () => `
      <defs>${blur("b", 40)}
        <linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2b7bff"/><stop offset="1" stop-color="#8a3dff"/></linearGradient>
        <linearGradient id="g2" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#00c6ff"/><stop offset="1" stop-color="#4d2bd9"/></linearGradient></defs>
      <rect width="${W}" height="${H}" fill="#05060f"/>
      <path d="M-60 520 C 80 380, 220 640, 460 430 L 460 900 L -60 900 Z" fill="url(#g1)" opacity="0.85" filter="url(#b)"/>
      <path d="M-60 640 C 120 520, 260 760, 460 600 L 460 900 L -60 900 Z" fill="url(#g2)" opacity="0.8" filter="url(#b)"/>
      <path d="M-60 300 C 90 220, 260 380, 460 260" fill="none" stroke="#7aa8ff" stroke-width="60" opacity="0.35" filter="url(#b)"/>`,

    // Sıcak gün batımı bantları (yatay renk katmanları)
    gunbatimi: () => `
      <defs>${blur("b", 30)}
        <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b0b3a"/><stop offset="0.45" stop-color="#7a1f5c"/><stop offset="0.75" stop-color="#ff6a3d"/><stop offset="1" stop-color="#ffc56e"/></linearGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#bg)"/>
      <ellipse cx="195" cy="700" rx="320" ry="90" fill="#ffd27a" opacity="0.55" filter="url(#b)"/>
      <path d="M-40 560 C 100 520, 260 600, 430 540" fill="none" stroke="#ff9a6b" stroke-width="40" opacity="0.45" filter="url(#b)"/>
      <path d="M-40 430 C 120 380, 260 470, 430 410" fill="none" stroke="#d4407a" stroke-width="50" opacity="0.4" filter="url(#b)"/>`,

    // Işık kabarcıkları (bokeh)
    kabarcik: () => {
      const r = rng(91);
      const cols = ["#5ac8fa", "#ff2d55", "#ffcc00", "#af52de", "#34c759", "#ff9500"];
      let dots = "";
      for (let i = 0; i < 26; i++) {
        const rad = 18 + r() * 70;
        dots += `<circle cx="${(r() * W).toFixed(0)}" cy="${(r() * H).toFixed(0)}" r="${rad.toFixed(0)}" fill="${cols[i % cols.length]}" opacity="${(0.18 + r() * 0.35).toFixed(2)}" filter="url(#${rad > 50 ? "b" : "c"})"/>`;
      }
      return `<defs>${blur("b", 18)}${blur("c", 6)}
        <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1a2e"/><stop offset="1" stop-color="#1a0b24"/></linearGradient></defs>
        <rect width="${W}" height="${H}" fill="url(#bg)"/>${dots}`;
    },

    // Koyu zeminde iç içe renkli dalga çizgileri
    dalga: () => {
      const cols = ["#ff375f", "#ff9f0a", "#ffd60a", "#30d158", "#64d2ff", "#5e5ce6", "#bf5af2"];
      let lines = "";
      cols.forEach((c, i) => {
        const y = 380 + i * 34;
        lines += `<path d="M-40 ${y} C 90 ${y - 140}, 250 ${y + 160}, 430 ${y - 40}" fill="none" stroke="${c}" stroke-width="22" stroke-linecap="round" opacity="0.9"/>`;
      });
      return `<defs>${blur("b", 14)}</defs><rect width="${W}" height="${H}" fill="#050507"/>
        <g filter="url(#b)" opacity="0.7">${lines}</g><g opacity="0.85">${lines}</g>`;
    },

    // Açılan çiçek yaprakları gibi yarı saydam renkli kubbeler (iOS 16 havası)
    yaprak: () => {
      const cols = ["#0a84ff", "#5e5ce6", "#bf5af2", "#ff375f", "#ff9f0a"];
      let petals = "";
      cols.forEach((c, i) => {
        const a = -60 + i * 30;
        petals += `<ellipse cx="195" cy="560" rx="120" ry="330" fill="${c}" opacity="0.5" transform="rotate(${a} 195 760)"/>`;
      });
      return `<defs>${blur("b", 8)}</defs><rect width="${W}" height="${H}" fill="#0a0a12"/>
        <g filter="url(#b)" style="mix-blend-mode:screen">${petals}</g>`;
    },

    // Gece: koyu lacivertte yeşil-mor kutup ışığı
    gece: () => `
      <defs>${blur("b", 45)}
        <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#020611"/><stop offset="1" stop-color="#0a1430"/></linearGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#bg)"/>${stars(13, 90, 500)}
      <path d="M-40 360 C 80 250, 210 420, 430 280" fill="none" stroke="#30d158" stroke-width="70" opacity="0.45" filter="url(#b)"/>
      <path d="M-40 430 C 110 330, 240 500, 430 360" fill="none" stroke="#5e5ce6" stroke-width="80" opacity="0.4" filter="url(#b)"/>`,
  };

  const NAMES = { akis: "Akış", gunbatimi: "Gün batımı", kabarcik: "Kabarcık", dalga: "Dalga", yaprak: "Yaprak", gece: "Gece" };

  const WALLPAPERS = {};
  for (const [key, draw] of Object.entries(ART)) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">${draw()}</svg>`;
    WALLPAPERS[key] = {
      name: NAMES[key],
      css: `url("data:image/svg+xml,${encodeURIComponent(svg)}") center / cover no-repeat, #000`,
    };
  }

  const DEFAULTS = {
    wallpaper: "akis", // WALLPAPERS anahtarı veya "custom" (bilgisayardan seçilen resim)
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
    // Eski sürümün duvar kağıtları artık yok: varsayılana geç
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
  const DAY_NAMES = ["Pt", "Sa", "Ça", "Pe", "Cu", "Ct", "Pz"];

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
      calDay = now.toDateString();
      calHead.textContent = now.toLocaleDateString("tr-TR", { month: "long", year: "numeric" });
      calGrid.textContent = "";
      for (const d of DAY_NAMES) calGrid.append(el("span", "w-cal-dn", d));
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
      <div class="w-bat-pct">—</div><div class="w-bat-label">Pil</div>`;
    const batRing = bat.querySelector(".w-bat-ring");
    const batPct = bat.querySelector(".w-bat-pct");
    const batLabel = bat.querySelector(".w-bat-label");
    watchBattery((b) => {
      const pct = Math.round(b.level * 100);
      batPct.textContent = pct + "%";
      batRing.style.strokeDasharray = `${pct} 100`;
      batLabel.textContent = b.charging ? "Şarj oluyor" : "Pil";
      bat.classList.toggle("charging", b.charging);
      bat.classList.toggle("low", pct <= 20 && !b.charging);
    });

    // Not
    const note = el("div", "widget w-note wide");
    const noteArea = el("textarea", "w-note-text");
    noteArea.placeholder = "Not al…";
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
      for (const key of ["clock", "calendar", "battery", "note"]) {
        if (settings.widgets[key]) container.append(all[key]);
      }
      tick();
    }

    function tick() {
      const now = new Date();
      clockTime.textContent = now.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
      clockDate.textContent = now.toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long" });
      if (calDay !== now.toDateString()) renderCalendar(now);
    }

    return { render, tick };
  }

  // --- Ayarlar ekranı --------------------------------------------------------
  const WIDGET_NAMES = { clock: "Saat", calendar: "Takvim", battery: "Pil", note: "Not" };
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
  const SIZE_NAMES = { s: "Küçük", m: "Orta", l: "Büyük" };

  // state: { settings, image }  onChange(state, hint): ayar değişince çağrılır
  // (hint "glass-preview": saydamlık kaydırılıyor, telefon kısa süre camlaşıp göstersin)
  function createSettingsView(container, state, onChange) {
    container.innerHTML = `
      <div class="set-title">Ayarlar</div>
      <div class="set-profile">
        <div class="set-avatar"><svg viewBox="0 0 24 24"><path d="M8 2.5h8A2.5 2.5 0 0 1 18.5 5v14a2.5 2.5 0 0 1-2.5 2.5H8A2.5 2.5 0 0 1 5.5 19V5A2.5 2.5 0 0 1 8 2.5zm2 1.8a.7.7 0 0 0 0 1.4h4a.7.7 0 0 0 0-1.4z"/></svg></div>
        <div><b>Telefon</b><span>Tarayıcının içindeki telefonun</span></div>
      </div>
      <section>
        <h4>Duvar kağıdı</h4>
        <div class="wp-grid"></div>
      </section>
      <section>
        <div class="set-list">
          <label class="set-row">${setIcon("dim")}<span>Duvar kağıdını karart</span><input type="checkbox" class="switch dim-on"></label>
        </div>
      </section>
      <section>
        <h4>Widget'lar</h4>
        <div class="set-list w-list"></div>
      </section>
      <section>
        <h4>Kilit ekranı</h4>
        <div class="set-list">
          <label class="set-row">${setIcon("lock")}<span>Açılışta kilit ekranı</span><input type="checkbox" class="switch lock-on"></label>
        </div>
      </section>
      <section>
        <h4>Telefon boyutu</h4>
        <div class="seg size-seg"></div>
      </section>
      <section>
        <h4>Cam görünüm</h4>
        <div class="set-list">
          <label class="set-row">${setIcon("glass")}<span>Fare yokken saydamlaş</span><input type="checkbox" class="switch glass-on"></label>
          <div class="set-row set-slider">
            <span>Bekleme</span><input type="range" class="glass-delay" min="1" max="30" step="1"><b class="glass-delay-v"></b>
          </div>
          <div class="set-row set-slider">
            <span>Saydamlık</span><input type="range" class="glass-level" min="10" max="90" step="5"><b class="glass-level-v"></b>
          </div>
        </div>
      </section>
      <section>
        <h4>Hareketler</h4>
        <p class="set-hint">
          <b>Alttaki çizgiyi yukarı kaydır:</b> ana ekran<br>
          <b>Çizgiyi sağa kaydır</b> ya da <b>sol kenardan sürükle:</b> geri<br>
          <b>Adaya tıkla:</b> yenile, döndür, ayrı pencere, ayarlar<br>
          <b>Ana ekranda aşağı çek</b> ya da <b>Ara</b>'ya dokun: Spotlight<br>
          <b>Ana ekranda sola kaydır:</b> Uygulama Arşivi
        </p>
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
    custom.title = "Bilgisayardan resim seç";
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
        console.warn("Telefon: resim okunamadı", err);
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
      row.append(el("span", "", name), box);
      toggles[key] = box;
      wList.append(row);
    }

    // Boyut
    const sizeBtns = {};
    for (const [key, name] of Object.entries(SIZE_NAMES)) {
      const b = el("button", "", name);
      b.addEventListener("click", () => {
        state.settings.size = key;
        commit();
      });
      sizeBtns[key] = b;
      sizeSeg.append(b);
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
      glassDelayV.textContent = s.glass.delay + " sn";
      glassLevelV.textContent = "%" + s.glass.level;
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

  globalThis.TelefonHome = {
    load,
    wallpaperCss,
    watchBattery,
    createWidgets,
    createSettingsView,
  };
})();
