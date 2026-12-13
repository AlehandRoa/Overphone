// Overphone – background (service worker)
// Kısayol veya araç çubuğu simgesi, etkin sekmeye telefon katmanını enjekte eder.
// Katman zaten varsa aynı betik onu açıp kapatır (bkz. content/phone.js).

importScripts("apps.js");

// Uygulamaların alan adları (www./m. olmadan): instagram.com, youtube.com, x.com …
const baseDomain = (url) => new URL(url).hostname.split(".").slice(-2).join(".");
// Eklenti içi uygulamalar (oyunlar, local: true) site değil: kurallara girmez
const APPS = (globalThis.TELEFON_APPS || []).filter((a) => !a.local);
const APP_DOMAINS = [...new Set(APPS.map((a) => baseDomain(a.url)))];
// Masaüstü kimliğiyle açılan uygulamalar (apps.js'te desktop: true, ör. WhatsApp Web)
const DESKTOP_DOMAINS = [...new Set(APPS.filter((a) => a.desktop).map((a) => baseDomain(a.url)))];
// Uygulamaların giriş için yönlendirdiği siteler ("Facebook / Apple ile giriş"). Google, YouTube,
// Instagram, X… zaten uygulama alan adı. Girişte takılan başka bir site olursa buraya ekle.
const LOGIN_DOMAINS = ["facebook.com", "apple.com"];
const PHONE_FILES = ["i18n.js", "apps.js", "content/home.js", "content/phone.js"];

// Sites the user added in Settings → Apps (apps.js → OverphoneUserApps). Their exact host names
// join the lists above whenever the rules are rebuilt; the same per-tab limits apply to them.
let userHosts = { all: [], desktop: [] };
async function loadUserApps() {
  try {
    const U = globalThis.OverphoneUserApps;
    const { custom } = await U.load();
    userHosts = {
      all: [...new Set(custom.map((a) => U.host(a.url)))],
      desktop: [...new Set(custom.filter((a) => a.desktop).map((a) => U.host(a.url)))],
    };
  } catch (err) {
    console.warn("Overphone: could not read the added apps:", err?.message || err);
  }
}
// frame: domains whose frames may lose their frame headers inside the phone. Other frames in the tab
// (the page's own bank, payment or account frames) are never touched; otherwise a malicious page
// could load them in an invisible frame while the phone is open and set up a clickjacking trap.
function ruleDomains() {
  const app = [...new Set([...APP_DOMAINS, ...userHosts.all])];
  const desktop = [...new Set([...DESKTOP_DOMAINS, ...userHosts.desktop])];
  return { app, desktop, mobile: app.filter((d) => !desktop.includes(d)), frame: [...new Set([...app, ...LOGIN_DOMAINS])] };
}
// The app list changed in Settings: rebuild the rules for the phones that are open
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && globalThis.OverphoneUserApps?.CUSTOM_KEY in changes) updateState(() => {});
});
const COOKIE_DOMAINS = [...new Set(APPS.filter((a) => a.shareCookies).map((a) => baseDomain(a.url)))];

// --- Telefon durumu ----------------------------------------------------------
// Telefonun bulunduğu sekmeler: { [tabId]: { visible, pip } }. phone.js her açılış,
// kapanış ve ayrı pencere değişiminde haber verir. Kurallar ve çerez paylaşımı
// yalnızca bu duruma göre açılır; telefon yokken hiçbir site etkilenmez.
// Service worker uykuya geçebildiği için durum chrome.storage.session'da tutulur.

const STATE_KEY = "telefonState";
const SHARING_KEY = "telefonCookiesShared";

async function getState() {
  return (await chrome.storage.session.get(STATE_KEY))[STATE_KEY] || {};
}

// Durum değişiklikleri sırayla işlenir (aynı anda gelen mesajlar birbirini ezmesin).
let stateQueue = Promise.resolve();
function updateState(change) {
  stateQueue = stateQueue
    .then(async () => {
      const state = await getState();
      change(state);
      await chrome.storage.session.set({ [STATE_KEY]: state });
      await applyState(state);
    })
    .catch((err) => console.warn("Overphone: could not update phone state:", err?.message || err));
  return stateQueue;
}

async function applyState(state) {
  const tabs = Object.values(state);
  const tabIds = Object.keys(state).map(Number);
  const pip = tabs.some((t) => t.pip);
  await setRules(tabIds, pip);

  // Çerez paylaşımı yalnızca telefon ekrandayken (sayfada ya da ayrı pencerede) açık.
  const wantSharing = tabs.some((t) => t.visible || t.pip);
  const sharing = !!(await chrome.storage.session.get(SHARING_KEY))[SHARING_KEY];
  if (wantSharing !== sharing) {
    await chrome.storage.session.set({ [SHARING_KEY]: wantSharing });
    await cookieTask(wantSharing ? shareAllCookies : restoreAllCookies);
  }
}

// phone.js'ten gelen durum bildirimleri. Yalnızca bu eklentinin kendi betikleri
// mesaj gönderebilir (sayfalar ve frame-mobile.js gönderemez).
chrome.runtime.onMessage.addListener((msg, sender) => {
  const tabId = sender.tab?.id;
  if (!msg || msg.__telefon !== "state" || tabId === undefined) return;
  updateState((s) => {
    if (msg.userHide) clearCarry(); // kullanıcı kapattı: başka sekmeye taşıma
    if (msg.gone) delete s[tabId];
    else s[tabId] = { visible: !!msg.visible, pip: !!msg.pip, minimized: !!msg.minimized };
  });
});

chrome.tabs.onRemoved.addListener(async (tabId) => {
  if (tabId in (await getState())) updateState((s) => delete s[tabId]);
});

// Sekmede yeni sayfa açılınca telefon da gider. phone.js bunu her zaman bildiremeyebilir;
// sayfa yüklenince telefonun hâlâ orada olup olmadığına bakıyoruz.
chrome.tabs.onUpdated.addListener(async (tabId, info, tab) => {
  if (info.status !== "complete") return;
  // Telefon taşınırken açılamayan bir sayfadaydık (ör. yeni sekme), şimdi sayfa yüklendi
  if (tab.active) carryInto(tabId, tab.windowId);
  if (!(tabId in (await getState()))) return;
  let alive = false;
  try {
    const [res] = await chrome.scripting.executeScript({
      target: { tabId },
      func: () => !!window.__telefon,
    });
    alive = !!res?.result;
  } catch {}
  if (!alive) updateState((s) => delete s[tabId]);
});

// --- Başlık kuralları (declarativeNetRequest) -------------------------------
// Telefonun bulunduğu sekmelerin iframe (sub_frame) isteklerinde:
//  1) X-Frame-Options ve Content-Security-Policy yanıt başlıkları kaldırılır,
//     böylece Instagram/YouTube gibi siteler iframe içinde açılabilir.
//  2) User-Agent mobil Chrome olarak değiştirilir, siteler mobil görünümü gönderir.
// Telefon ayrı penceredeyken (Document PiP) oradaki istekler sekmeye bağlı sayılmadığı için
// uygulama alan adlarının iframe'leri her yerde serbest bırakılır; pencere kapanınca bu kural da kalkar.
// Kurallar "oturum kuralı"dır: tarayıcı kapanınca silinir.

const RULE_FRAME = 1;
const RULE_OLD_MOBILE_UA = 2; // eski sürümden kalma; yalnızca temizlemek için
const RULE_MOBILE_UA_XHR = 3;
const RULE_FRAME_APPS = 4;
const RULE_EMBED_ALLOW = 5;
const RULE_DESKTOP_UA = 6;
const ALL_RULE_IDS = [
  RULE_FRAME,
  RULE_OLD_MOBILE_UA,
  RULE_MOBILE_UA_XHR,
  RULE_FRAME_APPS,
  RULE_EMBED_ALLOW,
  RULE_DESKTOP_UA,
];

const MOBILE_HEADERS = () => [
  { header: "user-agent", operation: "set", value: mobileUserAgent() },
  { header: "sec-ch-ua-mobile", operation: "set", value: "?1" },
  { header: "sec-ch-ua-platform", operation: "set", value: '"Android"' },
];

// content/frame-mobile.js'teki User-Agent ile aynı olmalı.
function mobileUserAgent() {
  const major = navigator.userAgent.match(/Chrome\/(\d+)/)?.[1] || "131";
  return (
    "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 " +
    `(KHTML, like Gecko) Chrome/${major}.0.0.0 Mobile Safari/537.36`
  );
}

// Tarayıcı iframe isteklerine "Sec-Fetch-Dest: iframe" ekler; Instagram bunu görünce
// ilk sayfada "Sorry, this page isn't available" gösteriyor. Normal sayfa açılışı gibi gösteriyoruz.
const FETCH_DEST_HEADER = { header: "sec-fetch-dest", operation: "set", value: "document" };

// Başka sitelere gömülü video/doğrulama çerçeveleri (YouTube embed, reCAPTCHA, Instagram embed)
// uygulama alan adında olsa da bu kurallardan muaf tutulur; normal siteler etkilenmesin.
const EMBED_REGEX =
  "^https://[^/]*(youtube\\.com/embed/|google\\.com/recaptcha/|google\\.com/maps/embed|" +
  "accounts\\.google\\.com/gsi/|instagram\\.com/.*/embed)";

function buildRules(tabIds, pip, withFetchDest = true) {
  const D = ruleDomains();
  const frameAction = {
    type: "modifyHeaders",
    responseHeaders: [
      { header: "x-frame-options", operation: "remove" },
      { header: "content-security-policy", operation: "remove" },
    ],
    requestHeaders: [...MOBILE_HEADERS(), ...(withFetchDest ? [FETCH_DEST_HEADER] : [])],
  };
  // -1: sekmeye bağlı olmayan istekler; ayrı pencere açıkken onlar da kurallara girsin.
  const ids = pip ? [...tabIds, -1] : tabIds;
  const rules = [];
  if (pip) {
    rules.push({
      id: RULE_FRAME_APPS,
      priority: 1,
      condition: { resourceTypes: ["sub_frame"], requestDomains: D.app },
      action: frameAction,
    });
  }
  if (ids.length) {
    rules.push(
      {
        // Telefonun bulunduğu sekmelerde yalnızca uygulama (ve giriş) alan adlarının iframe'leri
        id: RULE_FRAME,
        priority: 1,
        condition: { resourceTypes: ["sub_frame"], requestDomains: D.frame, tabIds: ids },
        action: frameAction,
      },
      {
        // Uygulamaların sayfa içinden yaptığı veri istekleri (ör. X'in akışı) de mobil görünsün;
        // yoksa sunucu "telefon" sayfası ile "masaüstü" isteği arasındaki uyumsuzluğa takılabilir.
        id: RULE_MOBILE_UA_XHR,
        priority: 1,
        condition: {
          resourceTypes: ["xmlhttprequest", "websocket", "media", "other"],
          initiatorDomains: D.mobile,
          tabIds: ids,
        },
        action: { type: "modifyHeaders", requestHeaders: MOBILE_HEADERS() },
      }
    );
  }
  if (rules.length && D.desktop.length) {
    // Masaüstü uygulamalarının iframe'i gerçek tarayıcı kimliğiyle açılır (mobil kimliği ezer).
    rules.push({
      id: RULE_DESKTOP_UA,
      priority: 2,
      condition: { resourceTypes: ["sub_frame"], requestDomains: D.desktop },
      action: {
        type: "modifyHeaders",
        requestHeaders: [
          { header: "user-agent", operation: "set", value: navigator.userAgent },
          { header: "sec-ch-ua-mobile", operation: "set", value: "?0" },
          { header: "sec-ch-ua-platform", operation: "set", value: '"Windows"' },
        ],
      },
    });
  }
  if (rules.length) {
    rules.push({
      id: RULE_EMBED_ALLOW,
      priority: 2,
      condition: { resourceTypes: ["sub_frame"], regexFilter: EMBED_REGEX },
      action: { type: "allow" },
    });
  }
  return rules;
}

async function setRules(tabIds, pip) {
  await loadUserApps();
  const update = (withFetchDest) =>
    chrome.declarativeNetRequest.updateSessionRules({
      removeRuleIds: ALL_RULE_IDS,
      addRules: buildRules(tabIds, pip, withFetchDest),
    });
  try {
    await update(true);
  } catch (err) {
    // Tarayıcı Sec-Fetch-Dest değiştirmeye izin vermezse onsuz devam et.
    console.warn("Overphone: could not add the Sec-Fetch-Dest rule, continuing without it:", err?.message);
    await update(false);
  }
}

// --- Çerez paylaşımı (apps.js'te shareCookies: true olan uygulamalar) -------
// Bazı siteler (ör. X) önemli çerezlerini "SameSite=Lax" yapar: bu çerezler site başka
// bir sitenin içinde (iframe) açılınca gönderilmez, akış yüklenmez. Telefon ekrandayken
// bu çerezler "SameSite=None" yapılır; telefon kapanınca eski hâllerine döndürülür.
// Eski değerler chrome.storage.local'da tutulur: tarayıcı çökse bile açılışta geri alınır.

const ORIG_KEY = "telefonCookieOrig";
const cookieKey = (c) => JSON.stringify([c.storeId, c.domain, c.path, c.name]);

// Çerez işleri sırayla yapılır (aynı kayıt aynı anda iki kez yazılmasın).
let cookieQueue = Promise.resolve();
function cookieTask(fn) {
  cookieQueue = cookieQueue.then(fn).catch((err) => console.warn("Overphone: cookie task failed:", err?.message || err));
  return cookieQueue;
}

function cookieMatches(cookie) {
  const d = cookie.domain.replace(/^\./, "");
  return COOKIE_DOMAINS.some((cd) => d === cd || d.endsWith("." + cd));
}

async function setCookie(c, { sameSite, secure }) {
  const details = {
    url: `https://${c.domain.replace(/^\./, "")}${c.path}`,
    name: c.name,
    value: c.value,
    path: c.path,
    secure,
    httpOnly: c.httpOnly,
    sameSite,
    storeId: c.storeId,
  };
  if (!c.hostOnly) details.domain = c.domain;
  if (!c.session) details.expirationDate = c.expirationDate;
  try {
    await chrome.cookies.set(details);
  } catch (err) {
    console.warn("Overphone: could not update cookie:", c.name, err?.message);
  }
}

async function shareCookie(c) {
  if (c.sameSite === "no_restriction" || c.partitionKey) return;
  const orig = (await chrome.storage.local.get(ORIG_KEY))[ORIG_KEY] || {};
  orig[cookieKey(c)] = { sameSite: c.sameSite, secure: c.secure };
  await chrome.storage.local.set({ [ORIG_KEY]: orig });
  // SameSite=None yalnızca Secure çerezlerde geçerli
  await setCookie(c, { sameSite: "no_restriction", secure: true });
}

async function shareAllCookies() {
  for (const domain of COOKIE_DOMAINS) {
    for (const c of await chrome.cookies.getAll({ domain })) await shareCookie(c);
  }
}

async function restoreAllCookies() {
  const orig = (await chrome.storage.local.get(ORIG_KEY))[ORIG_KEY] || {};
  for (const [key, was] of Object.entries(orig)) {
    const [storeId, domain, path, name] = JSON.parse(key);
    const list = await chrome.cookies.getAll({ storeId, name, domain: domain.replace(/^\./, "") });
    const c = list.find((x) => x.domain === domain && x.path === path);
    // Site çerezi bu arada kendisi yeniden yazdıysa ona dokunma
    if (c && c.sameSite === "no_restriction") await setCookie(c, was);
  }
  await chrome.storage.local.remove(ORIG_KEY);
}

// Site paylaşılan bir çerezi yeniden yazarsa (SameSite=Lax ile) telefon açıkken tekrar paylaş.
chrome.cookies.onChanged.addListener(({ removed, cookie }) => {
  if (removed || cookie.sameSite === "no_restriction" || !cookieMatches(cookie)) return;
  cookieTask(async () => {
    if ((await chrome.storage.session.get(SHARING_KEY))[SHARING_KEY]) await shareCookie(cookie);
  });
});

// --- Açılış ------------------------------------------------------------------
// Tarayıcı ya da eklenti yeniden başlayınca telefon yoktur: kuralları temizle,
// paylaşılmış kalmış çerezleri geri al.
async function reset() {
  await updateState(() => {});
  await cookieTask(restoreAllCookies);
}
chrome.runtime.onInstalled.addListener(reset);
chrome.runtime.onStartup.addListener(reset);

// --- Aç / kapat -------------------------------------------------------------

async function togglePhone(tab) {
  if (!tab || tab.id === undefined) return;
  clearCarry();
  try {
    // Kurallar iframe yüklenmeden önce hazır olsun; görünürlüğü phone.js bildirir.
    await updateState((s) => {
      s[tab.id] ??= { visible: false, pip: false };
    });
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: PHONE_FILES,
    });
  } catch (err) {
    // edge://, chrome:// ve mağaza sayfalarına eklentiler betik enjekte edemez.
    console.warn("Overphone can't open on this page:", tab.url, err?.message);
    updateState((s) => delete s[tab.id]);
  }
}

chrome.commands.onCommand.addListener((command, tab) => {
  if (command === "toggle-phone") togglePhone(tab);
});

chrome.action.onClicked.addListener(togglePhone);

// --- Sekmeden sekmeye ---------------------------------------------------------
// Telefon açıkken başka sekmeye geçilince eski sekmedeki telefon bırakılır (uygulama
// kapanır, video arkada çalmaz) ve yeni sekmede aynı uygulama kalınan sayfadan açılır.
// Yeni sekmeye betik konamıyorsa (edge:// sayfaları, yeni sekme) telefon bekler ve
// pencerede açılabilen bir sayfaya gelince orada açılır. Kullanıcı telefonu kapatınca biter.
// Ayrı pencere (PiP) zaten her sekmenin üstünde durduğu için o modda taşınmaz.

const CARRY_KEY = "telefonCarry"; // { [windowId]: handoff }

async function getCarry() {
  return (await chrome.storage.session.get(CARRY_KEY))[CARRY_KEY] || {};
}

async function setCarry(windowId, handoff) {
  const carry = await getCarry();
  if (handoff === undefined) delete carry[windowId];
  else carry[windowId] = handoff;
  await chrome.storage.session.set({ [CARRY_KEY]: carry });
}

function clearCarry() {
  chrome.storage.session.remove(CARRY_KEY).catch(() => {});
}

let carryQueue = Promise.resolve();
function carryInto(tabId, windowId) {
  carryQueue = carryQueue
    .then(() => moveTo(tabId, windowId))
    .catch((err) => console.warn("Overphone: could not move the phone to the tab:", err?.message || err));
  return carryQueue;
}

async function moveTo(tabId, windowId) {
  const state = await getState();
  if (Object.values(state).some((t) => t.pip)) return;
  if (state[tabId]?.visible) return;

  // Aynı penceredeki görünür telefon
  let holderId;
  for (const id of Object.keys(state).map(Number)) {
    if (id === tabId || !(state[id].visible || state[id].minimized)) continue;
    try {
      if ((await chrome.tabs.get(id)).windowId === windowId) holderId = id;
    } catch {}
  }

  let handoff;
  if (holderId !== undefined) {
    try {
      const [res] = await chrome.scripting.executeScript({
        target: { tabId: holderId },
        func: () => window.__telefon?.release?.() ?? null,
      });
      handoff = res?.result ?? null;
    } catch {
      handoff = null;
    }
    await setCarry(windowId, handoff);
  } else {
    const carry = await getCarry();
    if (!(windowId in carry)) return;
    handoff = carry[windowId];
  }

  // carried: yeni sekmede telefon animasyonsuz görünsün (alttan kayarak gelmesin)
  if (await present(tabId, { ...(handoff || {}), carried: true })) await setCarry(windowId, undefined);
}

// Telefonu sekmede göster; handoff varsa o uygulamayı o sayfadan aç.
async function present(tabId, handoff) {
  try {
    await updateState((s) => {
      s[tabId] ??= { visible: false, pip: false };
    });
    const [res] = await chrome.scripting.executeScript({
      target: { tabId },
      func: (h) => {
        if (window.__telefon) {
          window.__telefon.receive(h);
          return true;
        }
        window.__telefonHandoff = h;
        return false;
      },
      args: [handoff ?? null],
    });
    if (!res?.result) await chrome.scripting.executeScript({ target: { tabId }, files: PHONE_FILES });
    return true;
  } catch {
    // Bu sayfaya betik konamıyor (edge://, mağaza, yeni sekme): telefon bekler.
    updateState((s) => {
      if (!s[tabId]?.visible) delete s[tabId];
    });
    return false;
  }
}

chrome.tabs.onActivated.addListener(({ tabId, windowId }) => carryInto(tabId, windowId));
