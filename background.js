// Overphone – background (service worker)
// The shortcut or toolbar icon injects the phone layer into the active tab.
// If the layer is already there, the same script opens or closes it (see content/phone.js).

importScripts("apps.js");

// App domains (without www./m.): instagram.com, youtube.com, x.com …
const baseDomain = (url) => new URL(url).hostname.split(".").slice(-2).join(".");
// Apps inside the extension (games, local: true) aren't sites: they get no rules
const APPS = (globalThis.TELEFON_APPS || []).filter((a) => !a.local);
const APP_DOMAINS = [...new Set(APPS.map((a) => baseDomain(a.url)))];
// Apps opened with a desktop identity (desktop: true in apps.js, e.g. WhatsApp Web)
const DESKTOP_DOMAINS = [...new Set(APPS.filter((a) => a.desktop).map((a) => baseDomain(a.url)))];
// Sites apps send you to for signing in ("Continue with Facebook / Apple"). Google, YouTube,
// Instagram, X… are app domains already. If sign-in gets stuck on another site, add it here.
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

// --- Phone state -------------------------------------------------------------
// Tabs that have the phone: { [tabId]: { visible, pip } }. phone.js reports every open, close
// and separate-window change. Rules and cookie sharing are turned on only from this state;
// without a phone no site is affected.
// The service worker can go to sleep, so the state lives in chrome.storage.session.

const STATE_KEY = "telefonState";
const SHARING_KEY = "telefonCookiesShared";

async function getState() {
  return (await chrome.storage.session.get(STATE_KEY))[STATE_KEY] || {};
}

// State changes are handled one at a time (messages arriving together don't overwrite each other).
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

  // Cookie sharing is on only while the phone is on screen (in the page or in the separate window).
  const wantSharing = tabs.some((t) => t.visible || t.pip);
  const sharing = !!(await chrome.storage.session.get(SHARING_KEY))[SHARING_KEY];
  if (wantSharing !== sharing) {
    await chrome.storage.session.set({ [SHARING_KEY]: wantSharing });
    await cookieTask(wantSharing ? shareAllCookies : restoreAllCookies);
  }
}

// State reports from phone.js. Only this extension's own scripts can send messages
// (pages and frame-mobile.js can't).
chrome.runtime.onMessage.addListener((msg, sender) => {
  const tabId = sender.tab?.id;
  if (!msg || msg.__telefon !== "state" || tabId === undefined) return;
  updateState((s) => {
    if (msg.userHide) clearCarry(); // the user closed it: don't carry it to another tab
    if (msg.gone) delete s[tabId];
    else s[tabId] = { visible: !!msg.visible, pip: !!msg.pip, minimized: !!msg.minimized };
  });
});

chrome.tabs.onRemoved.addListener(async (tabId) => {
  if (tabId in (await getState())) updateState((s) => delete s[tabId]);
});

// When a new page opens in the tab, the phone goes with it. phone.js can't always report that,
// so when the page loads we check whether the phone is still there.
chrome.tabs.onUpdated.addListener(async (tabId, info, tab) => {
  if (info.status !== "complete") return;
  // While the phone was being carried we were on a page it can't open on (e.g. a new tab); now a page has loaded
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

// --- Header rules (declarativeNetRequest) ----------------------------------------
// For iframe (sub_frame) requests in tabs that have the phone:
//  1) the X-Frame-Options and Content-Security-Policy response headers are removed,
//     so sites like Instagram / YouTube can open inside an iframe.
//  2) User-Agent becomes mobile Chrome, so sites send their mobile layout.
// While the phone is in the separate window (Document PiP), requests there don't count as the tab's,
// so app-domain iframes are allowed everywhere; that rule goes away when the window closes.
// The rules are session rules: they are deleted when the browser closes.

const RULE_FRAME = 1;
const RULE_OLD_MOBILE_UA = 2; // left over from an older version; only for cleanup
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

// Must match the User-Agent in content/frame-mobile.js.
function mobileUserAgent() {
  const major = navigator.userAgent.match(/Chrome\/(\d+)/)?.[1] || "131";
  return (
    "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 " +
    `(KHTML, like Gecko) Chrome/${major}.0.0.0 Mobile Safari/537.36`
  );
}

// The browser adds "Sec-Fetch-Dest: iframe" to iframe requests; when Instagram sees it, the
// first page shows "Sorry, this page isn't available". We make it look like a normal page load.
const FETCH_DEST_HEADER = { header: "sec-fetch-dest", operation: "set", value: "document" };

// Video / verification frames embedded in other sites (YouTube embed, reCAPTCHA, Instagram embed)
// are exempt from these rules even on app domains, so normal sites aren't affected.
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
  // -1: requests not tied to a tab; while the separate window is open they get the rules too.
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
        // In tabs that have the phone, only iframes of app (and sign-in) domains
        id: RULE_FRAME,
        priority: 1,
        condition: { resourceTypes: ["sub_frame"], requestDomains: D.frame, tabIds: ids },
        action: frameAction,
      },
      {
        // Data requests apps make from inside the page (e.g. X's feed) look mobile too;
        // otherwise the server may trip over a "phone" page sending "desktop" requests.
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
    // Desktop apps' iframes open with the real browser identity (overrides the mobile one).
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
    // If the browser doesn't allow changing Sec-Fetch-Dest, continue without it.
    console.warn("Overphone: could not add the Sec-Fetch-Dest rule, continuing without it:", err?.message);
    await update(false);
  }
}

// --- Cookie sharing (apps with shareCookies: true in apps.js) ------------------
// Some sites (e.g. X) make important cookies "SameSite=Lax": those aren't sent when the site
// is opened inside another site (iframe), and the feed doesn't load. While the phone is on screen
// these cookies become "SameSite=None"; when the phone closes they go back to how they were.
// The old values are kept in chrome.storage.local: even after a browser crash they are restored on start.

const ORIG_KEY = "telefonCookieOrig";
const cookieKey = (c) => JSON.stringify([c.storeId, c.domain, c.path, c.name]);

// Cookie work runs one step at a time (the same record isn't written twice at once).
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
  // SameSite=None only works on Secure cookies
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
    // If the site rewrote the cookie itself in the meantime, leave it alone
    if (c && c.sameSite === "no_restriction") await setCookie(c, was);
  }
  await chrome.storage.local.remove(ORIG_KEY);
}

// If the site rewrites a shared cookie (with SameSite=Lax) while the phone is open, share it again.
chrome.cookies.onChanged.addListener(({ removed, cookie }) => {
  if (removed || cookie.sameSite === "no_restriction" || !cookieMatches(cookie)) return;
  cookieTask(async () => {
    if ((await chrome.storage.session.get(SHARING_KEY))[SHARING_KEY]) await shareCookie(cookie);
  });
});

// --- Startup --------------------------------------------------------------------
// After a browser or extension restart there is no phone: clear the rules and
// restore any cookies left shared.
async function reset() {
  await updateState(() => {});
  await cookieTask(restoreAllCookies);
}
chrome.runtime.onInstalled.addListener(reset);
chrome.runtime.onStartup.addListener(reset);

// --- Open / close ------------------------------------------------------------------

async function togglePhone(tab) {
  if (!tab || tab.id === undefined) return;
  clearCarry();
  try {
    // Rules must be ready before the iframe loads; phone.js reports visibility.
    await updateState((s) => {
      s[tab.id] ??= { visible: false, pip: false };
    });
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: PHONE_FILES,
    });
  } catch (err) {
    // Extensions can't inject scripts into edge://, chrome:// and store pages.
    console.warn("Overphone can't open on this page:", tab.url, err?.message);
    updateState((s) => delete s[tab.id]);
  }
}

chrome.commands.onCommand.addListener((command, tab) => {
  if (command === "toggle-phone") togglePhone(tab);
});

chrome.action.onClicked.addListener(togglePhone);

// --- From tab to tab -------------------------------------------------------------------
// When you switch tabs while the phone is open, the phone in the old tab is released (the app
// closes, video doesn't keep playing there) and the same app opens in the new tab where it left off.
// If the new tab can't take scripts (edge:// pages, new tab), the phone waits and opens
// once the window reaches a page it can open on. It ends when the user closes the phone.
// The separate window (PiP) already floats above every tab, so in that mode the phone isn't carried.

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

  // The visible phone in the same window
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

  // carried: the phone appears in the new tab without animation (doesn't slide up from the bottom)
  if (await present(tabId, { ...(handoff || {}), carried: true })) await setCarry(windowId, undefined);
}

// Show the phone in the tab; if there is a handoff, open that app on that page.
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
    // Scripts can't run on this page (edge://, store, new tab): the phone waits.
    updateState((s) => {
      if (!s[tabId]?.visible) delete s[tabId];
    });
    return false;
  }
}

chrome.tabs.onActivated.addListener(({ tabId, windowId }) => carryInto(tabId, windowId));
