// Overphone – interface translations.
// Loaded before home.js / phone.js (and by the bundled games). To add a language, copy the
// "en" block, translate the values and add the language to LANGS.
// Static markup uses data-i18n / data-i18n-title / data-i18n-placeholder / data-i18n-aria
// attributes; apply(root) fills them in. Dynamic text calls t("key", { var }).
//
// This file runs again every time the phone is injected: no top-level const/let.
globalThis.OverphoneI18n ??= (() => {
  const LANGS = { en: "English", tr: "Türkçe" };

  const STR = {
    en: {
      "phone.name": "Overphone",
      "phone.tagline": "The phone that lives in your browser",
      "phone.off": "Turn off phone",
      "phone.on": "Open phone",
      "phone.pipUnsupported": "This browser doesn't support the separate window mode.",

      "media.playPause": "Play / pause",
      "media.killBg": "Close the app playing in the background",
      "media.seek": "Seek",
      "media.prev": "Previous",
      "media.next": "Next",
      "media.prevTrack": "Previous track",
      "media.nextTrack": "Next track",
      "media.back10": "Back 10 s",
      "media.fwd10": "Forward 10 s",
      "media.playing": "Playing",
      "media.paused": "Paused",
      "media.nothing": "Nothing playing",
      "media.media": "Media",
      "media.thisTab": "this tab",
      "media.openApp": "Open {app}",

      "home.done": "Done",
      "home.remove": "Remove from Home Screen",
      "home.search": "Search",
      "home.homeScreen": "Home Screen",
      "home.allApps": "All apps",
      "home.added": "Added to Home Screen",
      "home.already": "Already on Home Screen",

      "lib.placeholder": "App Library",
      "lib.cancel": "Cancel",
      "lib.noResults": "No results",
      "lib.all": "{folder}: all",
      "lib.suggestions": "Suggestions",
      "cat.social": "Social",
      "cat.entertainment": "Entertainment",
      "cat.games": "Games",
      "cat.tools": "Utilities",
      "cat.other": "Other",

      "spot.search": "Search apps",
      "spot.apps": "Apps",

      "nav.back": "Drag right: back",
      "nav.exitFs": "Exit full screen",
      "nav.indicator": "Swipe up: Home · Swipe up and hold: recent apps · Swipe sideways: switch apps",
      "lock.label": "Lock screen",
      "lock.hint": "Swipe up to unlock",

      "cc.settings": "Settings",
      "cc.reload": "Reload app",
      "cc.lock": "Lock",
      "cc.rotate": "Rotate",
      "cc.pip": "Open in separate window",
      "cc.brightness": "Brightness",
      "cc.volume": "Volume (what's playing) · tap the icon: mute",
      "cc.vol": "Volume",
      "cc.volTab": "Volume · this tab",
      "cc.volApp": "Volume · {app}",
      "cc.mute": "Mute what's playing",
      "cc.silent": "Silent",
      "cc.on": "On",
      "cc.off": "Off",
      "cc.nothing": "No audio",
      "cc.dockApps": "Dock apps",

      "set.title": "Settings",
      "set.on": "On",
      "set.off": "Off",
      "set.wallpaper": "Wallpaper",
      "set.customImage": "Choose an image from your computer",
      "set.dim": "Dim wallpaper",
      "set.widgets": "Widgets",
      "set.lockScreen": "Lock Screen",
      "set.lockOnOpen": "Lock screen on open",
      "set.sounds": "Sounds",
      "set.appearance": "Appearance",
      "set.theme": "Theme",
      "set.dark": "Dark",
      "set.light": "Light",
      "set.auto": "Automatic",
      "set.themeHelp": "Changes how Settings looks; the accent color is used across the phone. Automatic follows your computer's light or dark mode.",
      "set.accent": "Accent color",
      "accent.green": "Green",
      "accent.blue": "Blue",
      "accent.purple": "Purple",
      "accent.pink": "Pink",
      "accent.orange": "Orange",
      "accent.yellow": "Yellow",
      "accent.teal": "Teal",
      "set.backup": "Backup",
      "set.export": "Export settings",
      "set.import": "Import settings",
      "set.backupHelp": "Saves your settings, Home Screen layout, added websites, note and wallpaper to a file you can keep or move to another computer. Importing a backup replaces them on this phone.",
      "set.exported": "Saved {file}",
      "set.imported": "Backup imported.",
      "set.importErr": "This file isn't an Overphone backup.",
      "set.importBig": "This file is too large.",
      "set.size": "Phone size",
      "set.small": "Small",
      "set.medium": "Medium",
      "set.large": "Large",
      "set.glass": "Glass mode",
      "set.glassOn": "Turn transparent when idle",
      "set.delay": "Delay",
      "set.opacity": "Transparency",
      "set.seconds": "{n} s",
      "set.percent": "{n}%",
      "set.language": "Language",
      "set.apps": "Apps",
      "set.appsHelp": "Turn an app off to take it off the phone. To reorder, touch and hold the Home Screen and drag the icons.",
      "set.addApp": "Add a website",
      "set.addHelp": "Opens inside the phone like the built-in apps. A few sites refuse this and may not load.",
      "set.appName": "Name",
      "set.appUrl": "Address, e.g. reddit.com",
      "set.appDesktop": "Desktop site",
      "set.add": "Add",
      "set.removeApp": "Remove {name}",
      "set.added": "{name} is on the Home Screen.",
      "set.errName": "Enter a name.",
      "set.errUrl": "Enter a valid web address (http or https).",
      "set.errTaken": "There is already an app with this name.",
      "set.errMax": "You can add up to {n} websites.",
      "set.gestures": "Gestures",
      "set.gesturesHelp":
        "<b>Swipe the bottom bar up:</b> Home<br>" +
        "<b>Swipe the bar right</b> or <b>drag from the left edge:</b> back<br>" +
        "<b>Pull down from the top:</b> Control Center<br>" +
        "<b>Pull down on Home</b> or tap <b>Search</b>: Spotlight<br>" +
        "<b>Swipe left on Home:</b> App Library",

      "wp.flow": "Flow",
      "wp.sunset": "Sunset",
      "wp.bokeh": "Bokeh",
      "wp.bloom": "Bloom",
      "wp.aurora": "Aurora",
      "wp.glass": "Glass",

      "w.clock": "Clock",
      "w.calendar": "Calendar",
      "w.battery": "Battery",
      "w.charging": "Charging",
      "w.note": "Note",
      "w.notePlaceholder": "Take a note…",
      "w.days": "Mo,Tu,We,Th,Fr,Sa,Su",

      "game.time": "Time",
      "game.new": "New",
      "game.newGame": "New game",
      "game.undo": "Undo",
      "game.moves": "Moves",
      "game.won": "You won!",
      "sol.result": "{moves} moves, {time}",
      "mine.title": "Minesweeper",
      "mine.left": "Mines left",
      "mine.easy": "Easy",
      "mine.medium": "Medium",
      "mine.hard": "Hard",
      "mine.flag": "⚑ Flag",
      "mine.flagHelp": "While on, tapping places a flag (right-click works too)",
      "mine.lost": "Boom!",
      "mine.tryAgain": "Try again.",
      "mine.result": "{n} seconds",
    },

    tr: {
      "phone.name": "Overphone",
      "phone.tagline": "Tarayıcının içindeki telefonun",
      "phone.off": "Telefonu kapat",
      "phone.on": "Telefonu aç",
      "phone.pipUnsupported": "Bu tarayıcı ayrı pencere modunu desteklemiyor.",

      "media.playPause": "Oynat / durdur",
      "media.killBg": "Arkada çalan uygulamayı kapat",
      "media.seek": "İleri / geri sar",
      "media.prev": "Önceki",
      "media.next": "Sonraki",
      "media.prevTrack": "Önceki şarkı",
      "media.nextTrack": "Sonraki şarkı",
      "media.back10": "10 sn geri",
      "media.fwd10": "10 sn ileri",
      "media.playing": "Oynatılıyor",
      "media.paused": "Duraklatıldı",
      "media.nothing": "Çalan bir şey yok",
      "media.media": "Medya",
      "media.thisTab": "bu sekme",
      "media.openApp": "{app} uygulamasını aç",

      "home.done": "Bitti",
      "home.remove": "Ana ekrandan kaldır",
      "home.search": "Ara",
      "home.homeScreen": "Ana ekran",
      "home.allApps": "Tüm uygulamalar",
      "home.added": "Ana ekrana eklendi",
      "home.already": "Zaten ana ekranda",

      "lib.placeholder": "Uygulama Arşivi",
      "lib.cancel": "Vazgeç",
      "lib.noResults": "Sonuç yok",
      "lib.all": "{folder}: tümü",
      "lib.suggestions": "Öneriler",
      "cat.social": "Sosyal",
      "cat.entertainment": "Eğlence",
      "cat.games": "Oyunlar",
      "cat.tools": "Araçlar",
      "cat.other": "Diğer",

      "spot.search": "Uygulama ara",
      "spot.apps": "Uygulamalar",

      "nav.back": "Sağa sürükle: geri",
      "nav.exitFs": "Tam ekrandan çık",
      "nav.indicator": "Yukarı kaydır: ana ekran · Yukarı çekip bekle: son uygulamalar · Sağa / sola kaydır: uygulamalar arası geç",
      "lock.label": "Kilit ekranı",
      "lock.hint": "Açmak için yukarı kaydır",

      "cc.settings": "Ayarlar",
      "cc.reload": "Uygulamayı yenile",
      "cc.lock": "Kilitle",
      "cc.rotate": "Yatay / dikey çevir",
      "cc.pip": "Ayrı pencereye al",
      "cc.brightness": "Parlaklık",
      "cc.volume": "Ses (o an çalan) · simgeye dokun: sessiz",
      "cc.vol": "Ses",
      "cc.volTab": "Ses · bu sekme",
      "cc.volApp": "Ses · {app}",
      "cc.mute": "O an çalanı sessize al",
      "cc.silent": "Sessiz",
      "cc.on": "Açık",
      "cc.off": "Kapalı",
      "cc.nothing": "Çalan yok",
      "cc.dockApps": "Dock uygulamaları",

      "set.title": "Ayarlar",
      "set.on": "Açık",
      "set.off": "Kapalı",
      "set.wallpaper": "Duvar kağıdı",
      "set.customImage": "Bilgisayardan resim seç",
      "set.dim": "Duvar kağıdını karart",
      "set.widgets": "Widget'lar",
      "set.lockScreen": "Kilit ekranı",
      "set.lockOnOpen": "Açılışta kilit ekranı",
      "set.sounds": "Sesler",
      "set.appearance": "Görünüm",
      "set.theme": "Tema",
      "set.dark": "Koyu",
      "set.light": "Açık",
      "set.auto": "Otomatik",
      "set.themeHelp": "Ayarlar'ın görünümünü değiştirir; vurgu rengi telefonun her yerinde kullanılır. Otomatik, bilgisayarının açık ya da koyu modunu izler.",
      "set.accent": "Vurgu rengi",
      "accent.green": "Yeşil",
      "accent.blue": "Mavi",
      "accent.purple": "Mor",
      "accent.pink": "Pembe",
      "accent.orange": "Turuncu",
      "accent.yellow": "Sarı",
      "accent.teal": "Turkuaz",
      "set.backup": "Yedekleme",
      "set.export": "Ayarları dışa aktar",
      "set.import": "Ayarları içe aktar",
      "set.backupHelp": "Ayarlarını, ana ekran düzenini, eklediğin siteleri, notunu ve duvar kağıdını saklayabileceğin ya da başka bilgisayara taşıyabileceğin bir dosyaya kaydeder. Yedeği içe aktarmak bu telefondakilerin yerine geçer.",
      "set.exported": "{file} kaydedildi",
      "set.imported": "Yedek içe aktarıldı.",
      "set.importErr": "Bu dosya bir Overphone yedeği değil.",
      "set.importBig": "Bu dosya çok büyük.",
      "set.size": "Telefon boyutu",
      "set.small": "Küçük",
      "set.medium": "Orta",
      "set.large": "Büyük",
      "set.glass": "Cam görünüm",
      "set.glassOn": "Fare yokken saydamlaş",
      "set.delay": "Bekleme",
      "set.opacity": "Saydamlık",
      "set.seconds": "{n} sn",
      "set.percent": "%{n}",
      "set.language": "Dil",
      "set.apps": "Uygulamalar",
      "set.appsHelp": "Bir uygulamayı kapatınca telefondan kalkar. Sıralamak için ana ekranda basılı tut ve simgeleri sürükle.",
      "set.addApp": "Web sitesi ekle",
      "set.addHelp": "Hazır uygulamalar gibi telefonun içinde açılır. Bazı siteler buna izin vermez, açılmayabilir.",
      "set.appName": "Ad",
      "set.appUrl": "Adres, ör. reddit.com",
      "set.appDesktop": "Masaüstü sitesi",
      "set.add": "Ekle",
      "set.removeApp": "Kaldır: {name}",
      "set.added": "{name} ana ekrana eklendi.",
      "set.errName": "Bir ad yaz.",
      "set.errUrl": "Geçerli bir web adresi yaz (http veya https).",
      "set.errTaken": "Bu adda bir uygulama zaten var.",
      "set.errMax": "En fazla {n} web sitesi ekleyebilirsin.",
      "set.gestures": "Hareketler",
      "set.gesturesHelp":
        "<b>Alttaki çizgiyi yukarı kaydır:</b> ana ekran<br>" +
        "<b>Çizgiyi sağa kaydır</b> ya da <b>sol kenardan sürükle:</b> geri<br>" +
        "<b>Üstten aşağı çek:</b> kontrol merkezi<br>" +
        "<b>Ana ekranda aşağı çek</b> ya da <b>Ara</b>'ya dokun: Spotlight<br>" +
        "<b>Ana ekranda sola kaydır:</b> Uygulama Arşivi",

      "wp.flow": "Akış",
      "wp.sunset": "Gün batımı",
      "wp.bokeh": "Kabarcık",
      "wp.bloom": "Yaprak",
      "wp.aurora": "Kutup ışığı",
      "wp.glass": "Cam",

      "w.clock": "Saat",
      "w.calendar": "Takvim",
      "w.battery": "Pil",
      "w.charging": "Şarj oluyor",
      "w.note": "Not",
      "w.notePlaceholder": "Not al…",
      "w.days": "Pt,Sa,Ça,Pe,Cu,Ct,Pz",

      "game.time": "Süre",
      "game.new": "Yeni",
      "game.newGame": "Yeni oyun",
      "game.undo": "Geri al",
      "game.moves": "Hamle",
      "game.won": "Kazandın!",
      "sol.result": "{moves} hamle, {time}",
      "mine.title": "Mayın Tarlası",
      "mine.left": "Kalan mayın",
      "mine.easy": "Kolay",
      "mine.medium": "Orta",
      "mine.hard": "Zor",
      "mine.flag": "⚑ Bayrak",
      "mine.flagHelp": "Açıkken dokunmak bayrak koyar (sağ tık da olur)",
      "mine.lost": "Mayına bastın",
      "mine.tryAgain": "Bir daha dene.",
      "mine.result": "{n} saniye",
    },
  };

  const DEFAULT = "en";
  let lang = DEFAULT;
  const listeners = new Set();

  function t(key, vars) {
    let s = STR[lang]?.[key] ?? STR[DEFAULT][key] ?? key;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
    return s;
  }

  function setLang(next) {
    if (!STR[next] || next === lang) return;
    lang = next;
    for (const fn of listeners) fn(lang);
  }

  // Fills data-i18n* attributes inside root (a document, element or shadow root)
  function apply(root) {
    for (const el of root.querySelectorAll("[data-i18n]")) el.textContent = t(el.dataset.i18n);
    for (const el of root.querySelectorAll("[data-i18n-title]")) el.title = t(el.dataset.i18nTitle);
    for (const el of root.querySelectorAll("[data-i18n-placeholder]")) el.placeholder = t(el.dataset.i18nPlaceholder);
    for (const el of root.querySelectorAll("[data-i18n-aria]")) el.setAttribute("aria-label", t(el.dataset.i18nAria));
  }

  return {
    LANGS,
    DEFAULT,
    t,
    setLang,
    apply,
    get lang() {
      return lang;
    },
    // BCP 47 locale for dates, times and sorting
    locale: () => (lang === "tr" ? "tr-TR" : "en-US"),
    // Clock text without AM/PM, like a phone's status bar ("1:36" / "01:36")
    time: (date) =>
      date
        .toLocaleTimeString(lang === "tr" ? "tr-TR" : "en-US", { hour: lang === "tr" ? "2-digit" : "numeric", minute: "2-digit" })
        .replace(/\s*[AP]\.?M\.?$/i, ""),
    // App display name: apps.js may give translations in `names: { tr: "…" }`
    appName: (app) => app?.names?.[lang] || app?.name || "",
    // Category key from apps.js (social, entertainment, …) → display name
    category: (key) => t("cat." + key),
    onChange: (fn) => listeners.add(fn),
    // Does the language define this key itself (without falling back to English)?
    has: (l, key) => key in (STR[l] || {}),
    // For extension pages (games): read the saved language and translate the page
    async init(root = document) {
      try {
        const r = await chrome.storage.local.get("telefonSettings");
        if (r.telefonSettings?.lang) lang = STR[r.telefonSettings.lang] ? r.telefonSettings.lang : DEFAULT;
      } catch {}
      document.documentElement.lang = lang;
      apply(root);
      return lang;
    },
  };
})();
