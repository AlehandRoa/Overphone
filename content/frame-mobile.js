// Overphone – script that runs inside the sites on the phone screen (iframe).
// Loaded into every frame of every page, but only does work in the phone's iframe
// (the iframe is named "telefon-app"; the name survives page changes inside the iframe).
// Runs in the page's own world (MAIN world) and before the page's code (document_start).
//
// What it does:
//  1) Looks like a mobile browser to the page's code (navigator.userAgent etc.).
//  2) Hides scrollbars.
//  3) Turns mouse drags into touch gestures (scrolling Shorts / Reels).
//  4) Tells the phone: page loaded, navigated within the page, media playing / stopped.
//  5) Limits full-screen requests to the phone's screen (never goes truly full screen).

(() => {
  if (window === window.top || !String(window.name).startsWith("telefon-app")) return;
  // Apps opened with a desktop identity (e.g. WhatsApp Web rejects mobile browsers):
  // no mobile imitation (part 1) and no mouse-to-touch imitation (part 3).
  const DESKTOP = String(window.name).endsWith("-desktop");
  // TikTok opens with a desktop identity (see part 6), but its video feed should scroll by
  // dragging with the mouse: drag imitation stays on for it.
  const DRAG_ON_DESKTOP = /(^|\.)tiktok\.com$/i.test(location.hostname);

  // Send a message to the phone (top window). phone.js looks at the "__telefon" field.
  const post = (type, extra = {}) => {
    try {
      window.parent.postMessage({ __telefon: type, ...extra }, "*");
    } catch {}
  };

  // --- 1) Mobile identity -------------------------------------------------------------------
  // Must match the User-Agent in background.js.
  const major = navigator.userAgent.match(/Chrome\/(\d+)/)?.[1] || "131";
  const UA =
    "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 " +
    `(KHTML, like Gecko) Chrome/${major}.0.0.0 Mobile Safari/537.36`;

  const define = (obj, prop, value) => {
    try {
      Object.defineProperty(obj, prop, { get: () => value, configurable: true });
    } catch {}
  };

  const navProto = Navigator.prototype;
  if (!DESKTOP) mobileIdentity();
  function mobileIdentity() {
  define(navProto, "userAgent", UA);
  define(navProto, "appVersion", UA.slice("Mozilla/".length));
  define(navProto, "platform", "Linux armv81");
  define(navProto, "maxTouchPoints", 5);

  const realUAData = navigator.userAgentData;
  if (realUAData) {
    const brands = realUAData.brands.filter((b) => !/Edge/i.test(b.brand));
    const uaData = {
      brands,
      mobile: true,
      platform: "Android",
      toJSON() {
        return { brands, mobile: true, platform: "Android" };
      },
      async getHighEntropyValues(hints) {
        const values = await realUAData.getHighEntropyValues(hints).catch(() => ({}));
        return {
          ...values,
          brands,
          mobile: true,
          platform: "Android",
          platformVersion: "10.0.0",
          model: "K",
          architecture: "arm",
          bitness: "64",
          fullVersionList: (values.fullVersionList || brands).filter((b) => !/Edge/i.test(b.brand)),
        };
      },
    };
    define(navProto, "userAgentData", uaData);
  }

  // As if there were a touch screen
  if (!("ontouchstart" in window)) window.ontouchstart = null;
  const realMatchMedia = window.matchMedia.bind(window);
  const MEDIA_SWAP = [
    [/\(\s*(any-)?pointer\s*:\s*fine\s*\)/g, "(not all)"],
    [/\(\s*(any-)?pointer\s*:\s*coarse\s*\)/g, "all"],
    [/\(\s*(any-)?hover\s*:\s*hover\s*\)/g, "(not all)"],
    [/\(\s*(any-)?hover\s*:\s*none\s*\)/g, "all"],
  ];
  window.matchMedia = (query) => {
    let q = String(query);
    for (const [re, rep] of MEDIA_SWAP) q = q.replace(re, rep);
    return realMatchMedia(q);
  };
  }

  // --- 2) Hide scrollbars ---------------------------------------------------------
  try {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(`
      * { scrollbar-width: none !important; }
      *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
      /* Telefon içi tam ekran (bkz. bölüm 5) */
      [data-telefon-fs] {
        position: fixed !important; inset: 0 !important; z-index: 2147483647 !important;
        width: 100vw !important; height: 100vh !important;
        max-width: none !important; max-height: none !important;
        margin: 0 !important; transform: none !important; background: #000 !important;
      }
      video[data-telefon-fs], [data-telefon-fs] video { object-fit: contain !important; }
      /* Site oynatıcıyı dikey ölçüye göre satır içi boyutlarla çizmiş olabilir (YouTube, X):
         tam ekran öğesinden videoya kadar olan kutular ve video ekranı kaplasın */
      [data-telefon-fs-path] {
        width: 100% !important; height: 100% !important;
        max-width: none !important; max-height: none !important;
        top: 0 !important; left: 0 !important; margin: 0 !important;
      }
      /* Üstteki kutular transform / filter taşırsa "fixed" ekrana değil o kutuya göre yerleşir
         (X'in akışı gönderileri transform ile dizer): tam ekran süresince bunlar kapanır ve
         kutular üste çıkar ki sitenin sabit başlığı / alt çubuğu videonun üstünde kalmasın */
      [data-telefon-fs-anc] {
        transform: none !important; translate: none !important; filter: none !important;
        backdrop-filter: none !important; perspective: none !important;
        contain: none !important; will-change: auto !important;
        z-index: 2147483647 !important;
      }
      [data-telefon-fs] video {
        width: 100% !important; height: 100% !important;
        top: 0 !important; left: 0 !important; margin: 0 !important; transform: none !important;
      }
    `);
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  } catch {}

  // --- 3) Mouse drag = finger swipe --------------------------------------------------
  const DRAG_START = 6; // px; a smaller move counts as a normal click
  const SWIPE_MIN = 40; // px; the least drag for a full-page swipe (Shorts / Reels)

  let d = null; // active drag

  function makeTouch(target, x, y) {
    return new Touch({
      identifier: 1,
      target,
      clientX: x,
      clientY: y,
      pageX: x + window.scrollX,
      pageY: y + window.scrollY,
      screenX: x,
      screenY: y,
      radiusX: 10,
      radiusY: 10,
      force: 1,
    });
  }

  function fireTouch(type, x, y) {
    const t = makeTouch(d.target, x, y);
    const active = type === "touchend" ? [] : [t];
    const ev = new TouchEvent(type, {
      bubbles: true,
      cancelable: true,
      composed: true,
      touches: active,
      targetTouches: active,
      changedTouches: [t],
    });
    d.target.dispatchEvent(ev);
    return ev.defaultPrevented;
  }

  function scrollableParent(el, axisY) {
    for (let n = el; n && n !== document; n = n.parentNode || n.host) {
      if (!(n instanceof Element)) continue;
      const s = getComputedStyle(n);
      const overflow = axisY ? s.overflowY : s.overflowX;
      const size = axisY ? n.scrollHeight > n.clientHeight + 1 : n.scrollWidth > n.clientWidth + 1;
      if (size && /(auto|scroll|overlay)/.test(overflow)) return n;
    }
    return document.scrollingElement;
  }

  // Find a "full-screen video list" item like Reels / Shorts: an item close to the screen height
  // and the same size as its neighbour. If found, the drag snaps exactly onto it at the end.
  function findPageItem(target, scroller) {
    // X's home is a post feed, not a video list: scroll freely there
    if (/(^|\.)(x|twitter)\.com$/.test(location.hostname) && location.pathname === "/home") return null;
    const isDoc = scroller === document.scrollingElement;
    const viewH = isDoc ? window.innerHeight : scroller.clientHeight;
    const scTop = isDoc ? 0 : scroller.getBoundingClientRect().top;
    for (let n = target; n && n !== scroller && n instanceof Element; n = n.parentElement) {
      const h = n.offsetHeight;
      if (h < viewH * 0.8 || h > viewH * 1.05) continue;
      const sib = n.nextElementSibling || n.previousElementSibling;
      if (!sib || Math.abs(sib.offsetHeight - h) > 2) continue;
      return { top: n.getBoundingClientRect().top - scTop + scroller.scrollTop, height: h };
    }
    return null;
  }

  function isEditable(el) {
    return el.closest?.("input, textarea, select, [contenteditable=''], [contenteditable='true']");
  }

  window.addEventListener(
    "mousedown",
    (e) => {
      if (DESKTOP && !DRAG_ON_DESKTOP) return;
      if (replaying || e.button !== 0 || isEditable(e.target)) return;
      d = {
        target: e.target,
        x0: e.clientX,
        y0: e.clientY,
        x: e.clientX,
        y: e.clientY,
        dragging: false,
        siteHandles: false,
        scroller: null,
        snap: "",
        startTop: 0,
        startLeft: 0,
        // On a playing video the touch waits: it may become a 2x hold (part 3c), and sites
        // like Instagram pause the video on a long touch. A drag or a tap sends it later.
        deferTouch: !!holdCandidate(e),
      };
      if (!d.deferTouch) d.siteHandles = fireTouch("touchstart", e.clientX, e.clientY);
    },
    true
  );

  window.addEventListener(
    "mousemove",
    (e) => {
      if (!d) return;
      if (!(e.buttons & 1)) return endDrag(e);
      if (hold && hold.active) return; // 2x hold: moving doesn't scroll
      d.x = e.clientX;
      d.y = e.clientY;
      const dx = d.x - d.x0;
      const dy = d.y - d.y0;

      if (!d.dragging) {
        if (Math.hypot(dx, dy) < DRAG_START) return;
        d.dragging = true;
        if (d.deferTouch) {
          d.deferTouch = false;
          d.siteHandles = fireTouch("touchstart", d.x0, d.y0);
        }
        d.vertical = Math.abs(dy) >= Math.abs(dx);
        d.scroller = scrollableParent(d.target, d.vertical);
        d.startTop = d.scroller.scrollTop;
        d.startLeft = d.scroller.scrollLeft;
        // Don't let scroll snapping get in the way while dragging
        d.hadSnap = getComputedStyle(d.scroller).scrollSnapType !== "none";
        d.snap = d.scroller.style.scrollSnapType;
        d.scroller.style.scrollSnapType = "none";
        d.pageItem = d.vertical ? findPageItem(d.target, d.scroller) : null;
        document.documentElement.style.userSelect = "none";
      }

      e.preventDefault(); // prevent text selection and image dragging
      if (fireTouch("touchmove", d.x, d.y)) d.siteHandles = true;
      if (!d.siteHandles) {
        // If the site doesn't handle touch itself, we scroll the content
        if (d.vertical) d.scroller.scrollTop = d.startTop - dy;
        else d.scroller.scrollLeft = d.startLeft - dx;
      }
    },
    true
  );

  function endDrag(e) {
    if (!d) return;
    const cur = d;
    // After a 2x hold the site gets no touch at all; a short tap on a video is sent now
    if (!(cur.deferTouch && hold && hold.active)) {
      if (cur.deferTouch) fireTouch("touchstart", cur.x0, cur.y0);
      fireTouch("touchend", cur.x, cur.y);
    }
    d = null;
    if (!cur.dragging) return;

    document.documentElement.style.userSelect = "";
    const sc = cur.scroller;
    sc.style.scrollSnapType = cur.snap;

    // In snapping lists (Shorts / Reels) a short drag goes to the next video
    const delta = cur.vertical ? cur.y - cur.y0 : cur.x - cur.x0;
    if (cur.pageItem) {
      // Full-screen video list: snap exactly to the next / previous video or back in place
      const { top, height } = cur.pageItem;
      const step = Math.abs(delta) >= SWIPE_MIN ? -Math.sign(delta) : 0;
      sc.scrollTo({ top: Math.max(0, top + step * height), behavior: "smooth" });
    } else if (cur.hadSnap && !cur.siteHandles && Math.abs(delta) >= SWIPE_MIN) {
      const page = cur.vertical ? sc.clientHeight : sc.clientWidth;
      if (cur.vertical) sc.scrollTop = cur.startTop;
      else sc.scrollLeft = cur.startLeft;
      sc.scrollBy({
        [cur.vertical ? "top" : "left"]: -Math.sign(delta) * page,
        behavior: "smooth",
      });
    }

    // No click at the end of a drag
    // (The click comes right after mouseup; if it doesn't, the block is lifted on the next turn.)
    const blockClick = (ev) => {
      ev.stopPropagation();
      ev.preventDefault();
    };
    window.addEventListener("click", blockClick, { capture: true, once: true });
    setTimeout(() => window.removeEventListener("click", blockClick, true), 0);
  }

  window.addEventListener("mouseup", endDrag, true);

  // --- 3b) Mouse wheel = next video -----------------------------------------------
  // In full-screen video lists like Reels / Shorts / TikTok, the wheel shouldn't scroll freely and stop
  // between two videos: every wheel movement moves exactly one video.
  // A touchpad's glide (events in a row) counts as one step; once the events pause
  // briefly, the next movement goes to the next video.
  // If the site handles the wheel itself (preventDefault), we stay out of it.
  const WHEEL_MIN = 30; // px; smaller movements are added up
  const WHEEL_GAP = 180; // ms; no new step without this much quiet
  const WHEEL_LOCK = 400; // ms; wait at least this long after a step
  let wLocked = false;
  let wLast = 0;
  let wUntil = 0;
  let wAcc = 0;
  window.addEventListener(
    "wheel",
    (e) => {
      if (e.defaultPrevented || e.ctrlKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      if (!(e.target instanceof Element) || isEditable(e.target)) return;
      const scroller = scrollableParent(e.target, true);
      const item = findPageItem(e.target, scroller);
      if (!item) return;
      e.preventDefault();
      const now = e.timeStamp;
      const gap = now - wLast;
      wLast = now;
      if (wLocked) {
        if (gap < WHEEL_GAP || now < wUntil) return;
        wLocked = false;
      }
      if (gap > 250) wAcc = 0;
      wAcc += e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? 800 : 1);
      if (Math.abs(wAcc) < WHEEL_MIN) return;
      const step = Math.sign(wAcc);
      wAcc = 0;
      wLocked = true;
      wUntil = now + WHEEL_LOCK;
      scroller.scrollTo({ top: Math.max(0, item.top + step * item.height), behavior: "smooth" });
    },
    { passive: false }
  );

  // --- 3c) Press and hold a video = 2x speed ------------------------------------------
  // Like the TikTok / YouTube apps: holding the mouse button on a playing video (Reels, Shorts,
  // X videos, TikTok) plays it at 2x; letting go returns to the old speed. The click that follows
  // the release is swallowed so the video doesn't pause. Moving the mouse cancels it (that's a swipe).
  const HOLD_MS = 450;
  const FAST_RATE = 2;
  let hold = null;

  // The visible video under the point (sites lay buttons and overlays above the video)
  function videoAt(x, y) {
    let best = null;
    let bestArea = 0;
    for (const v of document.querySelectorAll("video")) {
      const r = v.getBoundingClientRect();
      if (x < r.left || x > r.right || y < r.top || y > r.bottom) continue;
      const area = r.width * r.height;
      if (area > bestArea) (best = v), (bestArea = area);
    }
    return best;
  }

  // A press that may become a 2x hold: left button on a playing video, not on a slider / field
  function holdCandidate(e) {
    if (e.button !== 0 || !(e.target instanceof Element)) return null;
    if (isEditable(e.target) || e.target.closest("input, progress, [role=slider]")) return null;
    const v = videoAt(e.clientX, e.clientY);
    return v && !v.paused && !v.ended ? v : null;
  }

  // The site doesn't see the press (pointerdown / mousedown) while it might still become a hold:
  // otherwise its own "hold = pause" (Instagram) fights the 2x and the video flickers.
  // If it turns out to be a short tap, the press is replayed at the release, right before the
  // real pointerup / mouseup, so the site's tap (pause / play) works as before.
  // After a hold or a drag the release stays hidden too.
  let press = null;
  let replaying = false; // our own replayed events: our listeners skip them

  const isTap = () => press && !press.moved && !(hold && hold.active);

  function replay(Ctor, type) {
    const p = press;
    replaying = true;
    try {
      p.target.dispatchEvent(
        new Ctor(type, {
          bubbles: true,
          cancelable: true,
          composed: true,
          clientX: p.x,
          clientY: p.y,
          screenX: p.sx,
          screenY: p.sy,
          button: 0,
          buttons: 1,
          pointerId: p.pointerId,
          pointerType: "mouse",
          isPrimary: true,
        })
      );
    } catch {}
    replaying = false;
  }

  window.addEventListener(
    "pointerdown",
    (e) => {
      if (replaying) return;
      press =
        e.pointerType === "mouse" && holdCandidate(e)
          ? { target: e.target, x: e.clientX, y: e.clientY, sx: e.screenX, sy: e.screenY, pointerId: e.pointerId, moved: false }
          : null;
      if (press) e.stopImmediatePropagation();
    },
    true
  );
  window.addEventListener(
    "pointerup",
    (e) => {
      if (!press || e.pointerType !== "mouse") return;
      if (isTap()) replay(PointerEvent, "pointerdown");
      else e.stopImmediatePropagation();
    },
    true
  );

  function holdBadge(v, text = "2x ▶▶") {
    const r = v.getBoundingClientRect();
    const b = document.createElement("div");
    b.textContent = text;
    b.style.cssText =
      "position:fixed;z-index:2147483647;pointer-events:none;transform:translateX(-50%);" +
      `left:${Math.round(r.left + r.width / 2)}px;top:${Math.round(Math.max(r.top, 0) + 56)}px;` +
      "padding:5px 12px;border-radius:999px;background:rgba(0,0,0,.55);color:#fff;" +
      "font:600 13px/1.2 system-ui,sans-serif;letter-spacing:.3px;" +
      "backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);";
    document.documentElement.appendChild(b);
    return b;
  }

  function stopHold() {
    if (!hold) return;
    const h = hold;
    hold = null;
    clearTimeout(h.timer);
    if (!h.active) return;
    const v = h.video;
    v.removeEventListener("ratechange", h.keepRate);
    v.removeEventListener("pause", h.keepPlaying);
    h.badge.remove();
    try {
      v.playbackRate = h.rate;
    } catch {}
    // The release would count as a tap on the video (pause): swallow that click
    const blockClick = (ev) => {
      ev.stopPropagation();
      ev.preventDefault();
    };
    window.addEventListener("click", blockClick, { capture: true, once: true });
    setTimeout(() => window.removeEventListener("click", blockClick, true), 0);
  }

  window.addEventListener(
    "mousedown",
    (e) => {
      if (replaying) return;
      stopHold();
      const video = holdCandidate(e);
      if (!video) return;
      if (press) e.stopPropagation(); // part 3's listener on window already ran
      const h = { video, x: e.clientX, y: e.clientY, active: false, replays: 0 };
      h.timer = setTimeout(() => {
        if (hold !== h || !video.isConnected) return;
        h.active = true;
        h.rate = video.playbackRate || 1;
        // Some sites pause or reset the speed on a long touch (Instagram): keep it going
        h.keepRate = () => {
          if (video.playbackRate !== FAST_RATE) video.playbackRate = FAST_RATE;
        };
        // ...but at most a few times, never a pause / play tug of war
        h.keepPlaying = () => {
          if (h.replays++ < 2) video.play().catch(() => {});
        };
        video.addEventListener("ratechange", h.keepRate);
        video.addEventListener("pause", h.keepPlaying);
        video.playbackRate = FAST_RATE;
        if (video.paused) h.keepPlaying();
        h.badge = holdBadge(video);
      }, HOLD_MS);
      hold = h;
    },
    true
  );
  window.addEventListener(
    "mousemove",
    (e) => {
      if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) >= DRAG_START) press.moved = true;
      if (!hold || hold.active) return;
      if (!(e.buttons & 1) || Math.hypot(e.clientX - hold.x, e.clientY - hold.y) >= DRAG_START) stopHold();
    },
    true
  );
  window.addEventListener(
    "mouseup",
    (e) => {
      if (press && e.button === 0) {
        if (isTap()) replay(MouseEvent, "mousedown");
        else e.stopPropagation();
        press = null;
      }
      stopHold();
    },
    true
  );
  window.addEventListener("blur", () => {
    press = null;
    stopHold();
  });

  // Right click on a video = pause / play (instead of the browser menu). On Instagram a tap
  // mutes, so this is the quick way to stop a Reel there.
  window.addEventListener(
    "contextmenu",
    (e) => {
      if (!(e.target instanceof Element) || isEditable(e.target)) return;
      const v = videoAt(e.clientX, e.clientY);
      if (!v) return;
      e.preventDefault();
      e.stopPropagation();
      stopHold();
      const play = v.paused || v.ended;
      if (play) v.play().catch(() => {});
      else v.pause();
      const b = holdBadge(v, play ? "▶" : "❚❚");
      setTimeout(() => b.remove(), 900);
    },
    true
  );

  // --- 4) Keep the phone informed -------------------------------------------------------------------
  // For the back button to work, the phone counts how many steps were taken inside the iframe:
  // each new page load and each of the site's own "pushState" navigations is a step.
  // The kind of page load is sent too: "push" (new entry), "replace" (replacing,
  // e.g. location.replace), "traverse" (back / forward), "reload". Only "push" counts as a step,
  // so the back button never takes the page below back.
  // The page address is sent too: when the phone moves to another tab it opens where you left off.
  post("load", { kind: window.navigation?.activation?.navigationType || null, url: location.href });

  const realPush = history.pushState;
  history.pushState = function (...args) {
    const r = realPush.apply(this, args);
    post("push", { url: location.href });
    return r;
  };
  const realReplace = history.replaceState;
  history.replaceState = function (...args) {
    const r = realReplace.apply(this, args);
    post("url", { url: location.href });
    return r;
  };
  window.addEventListener("popstate", () => {
    post("pop");
    post("url", { url: location.href });
  });

  // Media (video / audio) state: shown in the Island; tapping the Island pauses / plays.
  let lastMedia = null;
  // The site's own media buttons (Spotify etc.): play, pause, previous, next
  const sessionActions = {};
  let posState = null; // track duration / position reported by the site (setPositionState)
  try {
    const ms = navigator.mediaSession;
    const orig = ms.setActionHandler.bind(ms);
    ms.setActionHandler = (action, handler) => {
      sessionActions[action] = handler;
      if (action === "nexttrack" || action === "previoustrack") setTimeout(() => mediaState(), 0);
      return orig(action, handler);
    };
    const origPos = ms.setPositionState?.bind(ms);
    ms.setPositionState = (st) => {
      posState = st && st.duration ? { ...st, at: Date.now() } : null;
      setTimeout(() => mediaState(), 0);
      return origPos?.(st);
    };
    // When the track changes (new title / artwork) or play / pause is reported, tell the phone right away
    for (const prop of ["metadata", "playbackState"]) {
      const desc = Object.getOwnPropertyDescriptor(MediaSession.prototype, prop);
      if (!desc?.set) continue;
      Object.defineProperty(MediaSession.prototype, prop, {
        configurable: true,
        get() {
          return desc.get.call(this);
        },
        set(v) {
          desc.set.call(this, v);
          setTimeout(() => mediaState(), 0);
        },
      });
    }
  } catch {}
  // While playing, the position is reported once a second (for the Island's progress bar)
  let lastTick = 0;
  const tick = (el) => {
    if (el !== lastMedia || Date.now() - lastTick < 1000) return;
    lastTick = Date.now();
    mediaState();
  };
  // Audio elements not in the page (new Audio()) don't pass their events to the document: catch them in play()
  const watched = new WeakSet();
  const watch = (el) => {
    if (watched.has(el)) return;
    watched.add(el);
    for (const t of ["play", "playing", "pause", "ended", "volumechange"])
      el.addEventListener(t, () => {
        if (t === "play" || t === "playing") lastMedia = el;
        if (el === lastMedia) mediaState();
      });
    el.addEventListener("timeupdate", () => tick(el));
  };
  // Some sites (Spotify) don't show us the playing audio element or the playing state. Part 6 reads
  // them from that site's own player: { state() → {playing, pos, dur} | null, press(act) → bool }
  let siteMedia = null;
  // While the app is in the background (phone minimized or another app opened) the site shouldn't
  // start playing on its own: sites like YouTube restart the video when the window comes back.
  let suspended = false;
  document.addEventListener(
    "play",
    (e) => {
      if (suspended && e.target instanceof HTMLMediaElement) e.target.pause();
    },
    true
  );
  const origPlay = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function (...a) {
    if (suspended) {
      this.pause();
      return Promise.resolve();
    }
    if (!this.isConnected) watch(this);
    lastMedia = this;
    return origPlay.apply(this, a);
  };
  const mediaState = () => {
    const m = lastMedia;
    let title = "";
    try {
      title = navigator.mediaSession?.metadata?.title || document.title || "";
    } catch {}
    let artist = "";
    let art = "";
    try {
      const md = navigator.mediaSession?.metadata;
      artist = md?.artist || "";
      // Album artwork: the largest size
      const list = [...(md?.artwork || [])];
      list.sort((a, b) => (parseInt(b.sizes) || 0) - (parseInt(a.sizes) || 0));
      if (list[0]?.src) art = new URL(list[0].src, location.href).href;
    } catch {}
    // The state the site reports to the browser (Spotify may hide its audio element from us)
    let sessState = "none";
    let hasMeta = false;
    try {
      sessState = navigator.mediaSession?.playbackState || "none";
      hasMeta = !!navigator.mediaSession?.metadata;
    } catch {}
    const sm = siteMedia?.state() || null; // the site's own player (Spotify)
    const playing = sm ? sm.playing : m ? !m.paused && !m.ended : sessState === "playing";
    // Position / duration: from the site's player, what the site reported, or the media element itself
    let pos = null;
    let dur = null;
    if (sm?.dur) {
      dur = sm.dur;
      pos = sm.pos;
    } else if (posState) {
      dur = posState.duration;
      const rate = playing ? posState.playbackRate || 1 : 0;
      pos = Math.min(dur, (posState.position || 0) + ((Date.now() - posState.at) / 1000) * rate);
    } else if (m && Number.isFinite(m.duration) && m.duration > 0) {
      dur = m.duration;
      pos = m.currentTime;
    }
    post("media", {
      playing,
      active: sm ? true : m ? !m.ended : hasMeta && sessState !== "none",
      title,
      artist,
      art,
      pos,
      dur,
      seek: !!(sm?.dur || sessionActions.seekto || (m && !posState)),
      tracks: !!(sm || sessionActions.nexttrack || sessionActions.previoustrack),
      volume: m ? (m.muted ? 0 : m.volume) : null,
    });
  };
  document.addEventListener(
    "timeupdate",
    (e) => e.target instanceof HTMLMediaElement && tick(e.target),
    true
  );
  for (const type of ["play", "playing", "pause", "ended", "emptied", "volumechange"]) {
    document.addEventListener(
      type,
      (e) => {
        if (!(e.target instanceof HTMLMediaElement)) return;
        if (type === "play" || type === "playing") lastMedia = e.target;
        if (e.target === lastMedia) mediaState();
      },
      true
    );
  }

  // The phone moved to another tab: the video continues from where it was. The page just loaded,
  // the video isn't there yet; when a video of the same length appears (an ad may come first) it seeks.
  function restoreMedia(v) {
    const t = Number(v?.t);
    const dur = Number(v?.dur) || 0;
    if (!Number.isFinite(t) || t <= 0 || siteMedia) return;
    const until = Date.now() + 30000;
    const timer = setInterval(() => {
      if (Date.now() > until) return clearInterval(timer);
      const list = [...document.querySelectorAll("video, audio")].filter(
        (m) => Number.isFinite(m.duration) && m.duration > 0
      );
      const m = list.find((m) => (dur ? Math.abs(m.duration - dur) < 2 : m.duration > t));
      if (!m) return;
      clearInterval(timer);
      if (t < m.duration - 1) m.currentTime = t;
      if (v.play) m.play().catch(() => {});
      else m.pause();
    }, 300);
  }

  // Commands from the phone
  window.addEventListener("message", (e) => {
    if (e.source !== window.parent || !e.data || !e.data.__telefonCmd) return;
    const cmd = e.data.__telefonCmd;
    const m = lastMedia;
    // If the site has its own player (Spotify), its buttons are pressed
    const SITE_ACT = { "media-toggle": "toggle", "media-next": "next", "media-prev": "prev", "media-seekto": "seek" };
    const viaSession = cmd === "media-seekto" && sessionActions.seekto; // the official seek command first
    if (SITE_ACT[cmd] && !viaSession && siteMedia?.press(SITE_ACT[cmd], Number(e.data.value) || 0)) {
      setTimeout(() => mediaState(), 250);
      return;
    }
    if (cmd === "media-toggle") {
      const act = !m || m.paused ? "play" : "pause";
      if (sessionActions[act]) sessionActions[act]({ action: act });
      else if (m) m.paused ? m.play().catch(() => {}) : m.pause();
    } else if (cmd === "media-next" || cmd === "media-prev") {
      const act = cmd === "media-next" ? "nexttrack" : "previoustrack";
      sessionActions[act]?.({ action: act });
    } else if (cmd === "media-resume") {
      suspended = false; // the app is in front again: allow playing (not autoplay)
    } else if (cmd === "media-suspend" || cmd === "media-pause") {
      suspended = cmd === "media-suspend";
      // When the phone is minimized all media stops
      for (const el of document.querySelectorAll("video, audio")) el.pause();
      if (m && !m.paused) m.pause();
      if (m && !m.paused) sessionActions.pause?.({ action: "pause" });
    } else if (cmd === "media-seek" && m) {
      // ±10 s from Control Center
      m.currentTime = Math.max(0, m.currentTime + (Number(e.data.value) || 0));
    } else if (cmd === "media-seekto") {
      // From the Island's progress bar: go to a given second of the track
      const t = Math.max(0, Number(e.data.value) || 0);
      if (sessionActions.seekto) sessionActions.seekto({ action: "seekto", seekTime: t });
      else if (m) m.currentTime = t;
      setTimeout(() => mediaState(), 200);
    } else if (cmd === "media-state") {
      mediaState(); // the current state when the Island opens
    } else if (cmd === "media-volume" && m) {
      const v = Math.max(0, Math.min(1, Number(e.data.value)));
      m.volume = v;
      m.muted = v === 0;
    } else if (cmd === "media-restore") {
      restoreMedia(e.data.value);
    } else if (cmd === "exit-fullscreen") {
      exitFs();
    } else if (cmd === "app-back") {
      window.__telefonAppBack?.(); // see part 6
    }
  });

  // --- 4d) App store / "open the app" redirects ---------------------------------------
  // Some mobile sites (e.g. TikTok) after a while send the page to an app download page or to
  // an address that opens the app. Inside the phone these are blocked and the site stays put.
  const STORE_RE =
    /^(intent|market|itms-apps?|itms-appss|snssdk\d*|tiktok|musically|instagram|youtube|vnd\.youtube|twitter|fb|whatsapp|spotify):/i;
  const STORE_HOSTS = /(^|\.)(apps\.apple\.com|itunes\.apple\.com|play\.google\.com|onelink\.me|app\.adjust\.com|app\.appsflyer\.com|smart\.link)$/i;
  function isStoreUrl(raw) {
    try {
      if (STORE_RE.test(String(raw))) return true;
      const u = new URL(raw, location.href);
      if (STORE_HOSTS.test(u.hostname)) return true;
      // TikTok's "download the app" pages
      return /(^|\.)tiktok\.com$/i.test(u.hostname) && /^\/(download|app)(\/|$)/i.test(u.pathname);
    } catch {
      return false;
    }
  }
  try {
    navigation.addEventListener("navigate", (e) => {
      if (e.cancelable && isStoreUrl(e.destination.url)) e.preventDefault();
    });
  } catch {}
  const origOpen = window.open;
  window.open = function (url, ...rest) {
    if (url && isStoreUrl(url)) return null;
    return origOpen.call(this, url, ...rest);
  };
  document.addEventListener(
    "click",
    (e) => {
      const a = e.target instanceof Element && e.target.closest("a[href]");
      if (a && isStoreUrl(a.href)) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    true
  );

  // --- 4c) The page's top and bottom color ---------------------------------------------
  // On iPhone the status bar and the area of the bar at the bottom take the app's color there,
  // so they don't look like dead space. The background color at a few points on the page's top
  // and bottom row is read, and the most common one is reported to the phone.
  const rgbOf = (c) => {
    const m = /rgba?\(([^)]+)\)/.exec(c || "");
    if (!m) return null;
    const p = m[1].split(/[\s,\/]+/).filter(Boolean).map(Number);
    if (p.length > 3 && p[3] < 0.5) return null; // transparent: look at what's behind
    return `rgb(${p[0]}, ${p[1]}, ${p[2]})`;
  };
  function bgAt(x, y) {
    let el = document.elementFromPoint(x, y);
    while (el && el !== document.documentElement) {
      if (el instanceof HTMLVideoElement || el instanceof HTMLCanvasElement) return "rgb(0, 0, 0)";
      const c = rgbOf(getComputedStyle(el).backgroundColor);
      if (c) return c;
      el = el.parentElement;
    }
    return (
      rgbOf(getComputedStyle(document.body || document.documentElement).backgroundColor) ||
      rgbOf(getComputedStyle(document.documentElement).backgroundColor) ||
      "rgb(255, 255, 255)"
    );
  }
  function edgeColor(y) {
    const counts = new Map();
    for (const f of [0.08, 0.3, 0.5, 0.7, 0.92]) {
      const c = bgAt(Math.round(innerWidth * f), y);
      counts.set(c, (counts.get(c) || 0) + 1);
    }
    return [...counts].sort((a, b) => b[1] - a[1])[0][0];
  }
  let lastColors = "";
  function sendColors() {
    if (!document.body || !innerHeight) return;
    try {
      const top = edgeColor(1);
      const bottom = edgeColor(innerHeight - 2);
      const key = top + bottom;
      if (key === lastColors) return;
      lastColors = key;
      post("colors", { top, bottom });
    } catch {}
  }
  let colorTimer = null;
  const soonColors = () => {
    if (colorTimer) return;
    colorTimer = setTimeout(() => {
      colorTimer = null;
      sendColors();
    }, 200);
  };
  addEventListener("load", soonColors);
  addEventListener("scroll", soonColors, { capture: true, passive: true });
  addEventListener("resize", soonColors);
  document.addEventListener("DOMContentLoaded", soonColors);
  setInterval(sendColors, 1500); // single-page apps change the page without events

  // --- 4b) Links and forms open inside the phone ----------------------------------------
  // Some sites (e.g. Google) open links and forms with the "_top" (whole tab) target when they see
  // they are in an iframe. The phone's iframe can't change the page below (sandbox), so
  // the click does nothing. We point these targets at the iframe itself.
  const OUTER_TARGETS = new Set(["_top", "_parent", "_unfencedtop"]);
  const baseTarget = () => document.querySelector("base[target]")?.getAttribute("target") || "";
  const fixTarget = (el) => {
    if (!el) return;
    const t = (el.getAttribute("target") || baseTarget()).toLowerCase();
    if (OUTER_TARGETS.has(t)) el.setAttribute("target", "_self");
  };

  document.addEventListener("click", (e) => fixTarget(e.target.closest?.("a[href], area[href]")), true);
  document.addEventListener("auxclick", (e) => fixTarget(e.target.closest?.("a[href], area[href]")), true);
  document.addEventListener("submit", (e) => fixTarget(e.target), true);
  // If the page's code submits a form directly with form.submit(), no "submit" event happens
  const realSubmit = HTMLFormElement.prototype.submit;
  HTMLFormElement.prototype.submit = function () {
    fixTarget(this);
    return realSubmit.call(this);
  };
  const realRequestSubmit = HTMLFormElement.prototype.requestSubmit;
  if (realRequestSubmit) {
    HTMLFormElement.prototype.requestSubmit = function (...args) {
      fixTarget(this);
      return realRequestSubmit.apply(this, args);
    };
  }
  const realOpen = window.open;
  window.open = function (url, target, ...rest) {
    if (OUTER_TARGETS.has(String(target || "").toLowerCase())) {
      if (url) location.href = url;
      return window;
    }
    return realOpen.call(this, url, target, ...rest);
  };

  // --- 5) Full screen inside the phone ---------------------------------------------
  // When the site wants to put an element in full screen, instead of real full screen we grow it to
  // cover the iframe (that is, the phone's screen); the phone also turns to landscape.
  let fsEl = null;

  function fireFsChange(el) {
    for (const name of ["fullscreenchange", "webkitfullscreenchange"]) {
      (el && el.isConnected ? el : document).dispatchEvent(new Event(name, { bubbles: true }));
    }
  }

  // Full screen on X doesn't rotate the phone (null = keep the current orientation)
  const NO_ROTATE = /(^|\.)(x|twitter)\.com$/.test(location.hostname);

  function wantsLandscape(el) {
    if (NO_ROTATE) return null;
    const v = el instanceof HTMLVideoElement ? el : el.querySelector?.("video");
    if (!v || !v.videoWidth) return true; // if unknown, videos are usually landscape
    return v.videoWidth >= v.videoHeight;
  }

  // Mark the boxes between the full-screen element and its video (CSS stretches them all over the screen)
  function markPath(el) {
    clearPath();
    const v = el instanceof HTMLVideoElement ? null : el.querySelector?.("video");
    for (let n = v?.parentElement; n && n !== el; n = n.parentElement) n.setAttribute("data-telefon-fs-path", "");
    for (let n = el.parentElement; n && n !== document.documentElement; n = n.parentElement) {
      n.setAttribute("data-telefon-fs-anc", "");
    }
  }
  function clearPath() {
    for (const n of document.querySelectorAll("[data-telefon-fs-path], [data-telefon-fs-anc]")) {
      n.removeAttribute("data-telefon-fs-path");
      n.removeAttribute("data-telefon-fs-anc");
    }
  }
  // When the phone rotates, the player redraws itself for the new size
  function nudgeResize() {
    for (const t of [50, 350, 700]) setTimeout(() => dispatchEvent(new Event("resize")), t);
  }

  function enterFs() {
    const el = this;
    if (fsEl && fsEl !== el) fsEl.removeAttribute("data-telefon-fs");
    fsEl = el;
    el.setAttribute("data-telefon-fs", "");
    markPath(el);
    post("fullscreen", { on: true, landscape: wantsLandscape(el) });
    fireFsChange(el);
    nudgeResize();
    return Promise.resolve();
  }

  function exitFs() {
    if (!fsEl) return Promise.resolve();
    const el = fsEl;
    fsEl = null;
    el.removeAttribute("data-telefon-fs");
    clearPath();
    post("fullscreen", { on: false });
    fireFsChange(el);
    nudgeResize();
    return Promise.resolve();
  }

  const elProto = Element.prototype;
  elProto.requestFullscreen = enterFs;
  elProto.webkitRequestFullscreen = enterFs;
  elProto.webkitRequestFullScreen = enterFs;
  const docProto = Document.prototype;
  docProto.exitFullscreen = exitFs;
  docProto.webkitExitFullscreen = exitFs;
  docProto.webkitCancelFullScreen = exitFs;
  for (const prop of ["fullscreenElement", "webkitFullscreenElement", "webkitCurrentFullScreenElement"]) {
    try {
      Object.defineProperty(docProto, prop, { get: () => fsEl, configurable: true });
    } catch {}
  }
  for (const prop of ["fullscreen", "webkitIsFullScreen"]) {
    try {
      Object.defineProperty(docProto, prop, { get: () => !!fsEl, configurable: true });
    } catch {}
  }
  define(docProto, "fullscreenEnabled", true);
  define(docProto, "webkitFullscreenEnabled", true);

  // Mobile sites want to lock the screen to landscape in full screen: rotate the phone.
  try {
    const so = screen.orientation;
    so.lock = (o) => {
      if (NO_ROTATE) return Promise.resolve();
      post("orientation", { landscape: /landscape/.test(String(o)) });
      return Promise.resolve();
    };
    so.unlock = () => post("orientation", { landscape: null });
  } catch {}

  window.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape" && fsEl) exitFs();
    },
    true
  );

  // --- 6) Fit desktop sites to the phone screen -------------------------------------
  // Spotify and WhatsApp Web have no mobile site (or it doesn't play music). Instead of scaling the
  // desktop site down (the text gets tiny) we turn its layout into a single column.
  // Once the layout is set, "narrow-ok" goes to the phone and the phone stops scaling. If it can't be
  // set (e.g. the sign-in screen), the site stays scaled down as before.
  // The site's own "back" (the open chat in WhatsApp, the library in Spotify) closes with the phone's
  // back gesture: an "appback" state is reported and an "app-back" command comes in.
  const host = location.hostname;
  const SITE = /(^|\.)spotify\.com$/.test(host)
    ? "spotify"
    : /(^|\.)whatsapp\.com$/.test(host)
      ? "whatsapp"
      : /(^|\.)tiktok\.com$/.test(host)
        ? "tiktok"
        : null;
  if (!SITE) return;

  const root = document.documentElement;
  const addCss = (css) => {
    try {
      const s = new CSSStyleSheet();
      s.replaceSync(css);
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, s];
    } catch {}
  };

  let narrowSent = false;
  let canBack = false;
  const setNarrow = (ok) => {
    if (ok === narrowSent) return;
    narrowSent = ok;
    post("narrow-ok", { value: ok });
  };
  const setCanBack = (v) => {
    if (v === canBack) return;
    canBack = v;
    post("appback", { can: v });
  };

  // Set the layout up again whenever the page changes (React redraws); once per frame
  let queued = false;
  const onChange = (fn) => {
    const run = () => {
      queued = false;
      fn();
    };
    const mo = new MutationObserver(() => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(run);
    });
    const start = () => {
      mo.observe(document.body, { childList: true, subtree: true });
      run();
    };
    if (document.body) start();
    else document.addEventListener("DOMContentLoaded", start, { once: true });
  };

  if (SITE === "spotify") {
    // Grid: top bar | main view | player. The left library and the right panel are hidden;
    // the library opens full screen from the top-left button.
    addCss(`
      /* Spotify sayfaya en az 800px genişlik veriyor; kalkmazsa her şey sağa taşar */
      body { min-width: 0 !important; min-height: 0 !important; }
      #main-view, #Desktop_LeftSidebar_Id { min-width: 0 !important; }
      div:has(> #main-view) {
        grid-template-columns: 0 minmax(0, 1fr) 0 !important;
        padding-left: 0 !important; padding-right: 0 !important; column-gap: 0 !important;
      }
      /* Izgaradaki kutuların (ör. oynatıcı) eksi kenar boşlukları ekran dışına taşırıyor */
      div:has(> #main-view) > * { margin-left: 0 !important; margin-right: 0 !important; max-width: 100% !important; }
      #Desktop_LeftSidebar_Id, div:has(> #main-view) > [style*="right-sidebar"],
      #Desktop_PanelContainer_Id, div:has(> #main-view) > :has(#Desktop_PanelContainer_Id),
      [data-testid="LayoutResizer__resize-bar"] { display: none !important; }
      html.tw-lib #Desktop_LeftSidebar_Id {
        display: flex !important; position: fixed !important; z-index: 1000 !important;
        top: 64px !important; left: 0 !important; right: 0 !important; bottom: 0 !important;
        width: auto !important; max-width: none !important; background: #000 !important;
      }
      /* Oynatıcı: şarkı bilgisi üstte, düğmeler altta; ses ve diğer düğmeler gizli */
      [data-testid="now-playing-bar"] { min-width: 0 !important; height: auto !important; }
      [data-testid="now-playing-bar"] div:has(> * [data-testid="player-controls"]) {
        flex-direction: column !important; height: auto !important; gap: 6px !important;
        padding: 8px 6px !important;
      }
      [data-testid="now-playing-bar"] div:has(> * [data-testid="player-controls"]) > * {
        width: 100% !important; min-width: 0 !important; max-width: none !important;
      }
      [data-testid="now-playing-bar"] div:has(> * [data-testid="player-controls"]) > :has([data-testid="volume-bar"]) {
        display: none !important;
      }
      /* Üst çubuk: logo yerine kitaplık düğmesi; Premium / Destek / İndir gibi düğmeler gizli */
      #global-nav-bar {
        box-sizing: border-box !important; width: 100% !important; margin: 0 !important;
        min-width: 0 !important; gap: 4px !important; padding: 0 6px 0 54px !important;
      }
      #global-nav-bar > * { min-width: 0 !important; flex-shrink: 1 !important; }
      /* Arama kutusu kalan yere sığsın (düğmeler küçülmez) */
      #global-nav-bar *:not(button):not(a):not(svg):not(img) { min-width: 0 !important; }
      #global-nav-bar > :has(input) { flex: 1 1 auto !important; }
      #global-nav-bar > :last-child:not(:has(input)) { flex: 0 0 auto !important; }
      #global-nav-bar button, #global-nav-bar a { flex-shrink: 0 !important; white-space: nowrap !important; }
      #global-nav-bar :has(> input), #global-nav-bar :has(> * > input) {
        flex: 1 1 auto !important; width: auto !important; max-width: 100% !important;
      }
      #global-nav-bar > div:has(svg[aria-label="Spotify"]) { display: none !important; }
      #global-nav-bar > :last-child button:not([data-testid]),
      #global-nav-bar > :last-child a:not([data-testid]) { display: none !important; }
      #tw-lib {
        position: fixed; z-index: 1001; top: 12px; left: 8px; width: 40px; height: 40px;
        display: grid; place-items: center; border: 0; border-radius: 50%;
        background: #1f1f1f; color: #b3b3b3; cursor: pointer;
      }
      #tw-lib:hover, html.tw-lib #tw-lib { color: #fff; background: #2a2a2a; }
      #tw-lib svg { width: 22px; height: 22px; fill: currentColor; }
    `);

    const libBtn = document.createElement("button");
    libBtn.id = "tw-lib";
    libBtn.title = "Kitaplığın";
    libBtn.innerHTML =
      '<svg viewBox="0 0 24 24"><path d="M3 22a1 1 0 0 1-1-1V3a1 1 0 0 1 2 0v18a1 1 0 0 1-1 1zm12.5-.2a1 1 0 0 1-1.37-.37' +
      'l-9-15.6a1 1 0 0 1 1.73-1l9 15.6a1 1 0 0 1-.36 1.37zM9 22a1 1 0 0 1-1-1V3a1 1 0 0 1 2 0v18a1 1 0 0 1-1 1z' +
      'm11.24-3.13-1.94.48-4.4-15.25a1 1 0 0 1 1.92-.55z"/></svg>';
    const setLib = (on) => {
      root.classList.toggle("tw-lib", on);
      setCanBack(on);
    };
    libBtn.addEventListener("click", () => setLib(!root.classList.contains("tw-lib")));
    // Clicking something in the library changes the page: close the library
    const closeOnNav = () => setLib(false);
    window.addEventListener("popstate", closeOnNav);
    const push = history.pushState;
    history.pushState = function (...a) {
      closeOnNav();
      return push.apply(this, a);
    };

    window.__telefonAppBack = () => setLib(false);

    // Player: Spotify doesn't report the playing audio or "is it playing" to the browser. It is read
    // from the bar at the bottom: the position / duration text; whether it plays, from whether the position
    // moves (the button's label depends on the language and isn't always right). The Island's buttons
    // press Spotify's own buttons.
    const q = (id) => document.querySelector(`[data-testid="now-playing-bar"] [data-testid="${id}"]`);
    const secs = (t) => {
      const p = String(t || "").replace(/[^\d:]/g, "").split(":").filter(Boolean).map(Number);
      if (!p.length || p.some(Number.isNaN)) return null;
      return p.reduce((a, b) => a * 60 + b, 0);
    };
    let lastPos = null;
    let lastMove = 0; // the last moment the position moved
    let forced = null; // { playing, until }: show a button press right away
    const readBar = () => {
      const pos = secs(q("playback-position")?.textContent);
      const dur = secs(q("playback-duration")?.textContent);
      if (pos === null || !dur) return null;
      const now = Date.now();
      if (lastPos !== null && pos !== lastPos) lastMove = now;
      lastPos = pos;
      let playing = now - lastMove < 2200;
      if (forced && now < forced.until) playing = forced.playing;
      return { playing, pos, dur };
    };
    siteMedia = {
      state: readBar,
      press(act, value) {
        const st = readBar();
        if (!st) return false;
        const btn = {
          toggle: "control-button-playpause",
          next: "control-button-skip-forward",
          prev: "control-button-skip-back",
        }[act];
        if (btn) {
          const b = q(btn);
          if (!b || b.disabled) return false;
          b.click();
          if (act === "toggle") forced = { playing: !st.playing, until: Date.now() + 2500 };
          else forced = { playing: true, until: Date.now() + 2500 };
          if (act !== "toggle") lastMove = Date.now();
          return true;
        }
        if (act === "seek") {
          // As if the progress bar were clicked at that point
          const barEl =
            document.querySelector('[data-testid="playback-progressbar"] [data-testid="progress-bar"]') ||
            q("playback-progressbar");
          if (!barEl) return false;
          const r = barEl.getBoundingClientRect();
          const x = r.left + r.width * Math.max(0, Math.min(1, value / st.dur));
          const y = r.top + r.height / 2;
          const opt = { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, pointerId: 1, isPrimary: true };
          barEl.dispatchEvent(new PointerEvent("pointerdown", opt));
          barEl.dispatchEvent(new MouseEvent("mousedown", opt));
          barEl.dispatchEvent(new PointerEvent("pointerup", opt));
          barEl.dispatchEvent(new MouseEvent("mouseup", opt));
          barEl.dispatchEvent(new MouseEvent("click", opt));
          return true;
        }
        return false;
      },
    };
    // Tell the phone whenever the bar changes (once a second)
    let lastKey = "";
    setInterval(() => {
      const st = readBar();
      if (!st) return;
      const key = `${st.playing}|${st.pos}|${st.dur}`;
      if (key === lastKey) return;
      lastKey = key;
      mediaState();
    }, 1000);

    onChange(() => {
      const ok = !!document.getElementById("main-view");
      if (ok && !libBtn.isConnected) document.body.appendChild(libBtn);
      setNarrow(ok);
    });
  }

  if (SITE === "whatsapp") {
    // One column instead of two (chat list #side | chat #main):
    // the list when no chat is open, only the chat when one is. The back gesture closes the chat (Esc).
    addCss(`
      [data-tw-anc] { min-width: 0 !important; max-width: none !important; }
      [data-tw-side], [data-tw-main] {
        flex: 1 1 auto !important; width: auto !important; max-width: none !important; min-width: 0 !important;
      }
      html[data-tw-wa="list"] [data-tw-main],
      html[data-tw-wa="chat"] [data-tw-side],
      html[data-tw-wa="chat"] [data-tw-rail] { display: none !important; }
    `);

    const mark = (el, attr) => el && !el.hasAttribute(attr) && el.setAttribute(attr, "");
    let found = null; // { pane, row, main } – kept once found (the hidden column's width becomes 0)

    // Find the chat list (#side) column and the chat column to its right:
    // going up from #side, the first element with a wide sibling to its right is the list column.
    function findColumns(side) {
      for (let pane = side; pane.parentElement && pane.parentElement !== document.body; pane = pane.parentElement) {
        const right = pane.getBoundingClientRect().right;
        const main = [...pane.parentElement.children]
          .filter((s) => s !== pane && s.offsetWidth > 150 && s.getBoundingClientRect().left >= right - 2)
          .sort((a, b) => b.offsetWidth - a.offsetWidth)[0];
        if (main) return { pane, row: pane.parentElement, main };
      }
      return null;
    }

    onChange(() => {
      const side = document.getElementById("side");
      if (!side) {
        root.removeAttribute("data-tw-wa");
        found = null;
        setCanBack(false);
        return setNarrow(false);
      }
      const valid =
        found && found.pane.isConnected && found.pane.contains(side) && found.main.isConnected && found.main.parentElement === found.row;
      if (!valid) found = findColumns(side);
      if (!found) return setNarrow(false);
      const { pane, row, main } = found;
      mark(pane, "data-tw-side");
      mark(main, "data-tw-main");
      const kids = [...row.children];
      // The narrow strip left of the list (Chats / Status / Channels menu)
      for (const k of kids.slice(0, kids.indexOf(pane))) mark(k, "data-tw-rail");
      for (let n = row; n && n !== document.body; n = n.parentElement) mark(n, "data-tw-anc");
      const chat = !!document.getElementById("main");
      root.setAttribute("data-tw-wa", chat ? "chat" : "list");
      setCanBack(chat);
      setNarrow(true);
    });

    window.__telefonAppBack = () => {
      const t = document.activeElement || document.body;
      const opts = { key: "Escape", code: "Escape", keyCode: 27, which: 27, bubbles: true, cancelable: true };
      t.dispatchEvent(new KeyboardEvent("keydown", opts));
      t.dispatchEvent(new KeyboardEvent("keyup", opts));
    };
  }
  if (SITE === "tiktok") {
    // TikTok's mobile site locks the feed with an "Open the app" dialog after 2-3 videos;
    // the desktop site has no such limit. We stretch the desktop feed over the phone screen:
    // the left menu and the up / down arrows on the right are hidden, each video is full screen
    // (the like / comment buttons already sit on the video, on the right).
    // The start of class names changes with every release; the "--Name" part is stable.
    addCss(`
      [class*="--DivSideNavContainer"], [class*="--DivSideNavPlaceholderContainer"],
      [class*="--DivFeedNavigationContainer"] { display: none !important; }
      [class*="--DivMainContainer"], [class*="--DivPlayerColumn"] {
        width: 100vw !important; min-width: 0 !important; max-width: none !important;
        margin: 0 !important; padding: 0 !important; left: 0 !important;
      }
      [class*="--DivColumnListContainer"], [class*="--ArticleItemContainer"] {
        width: 100vw !important; height: 100vh !important; padding: 0 !important; margin: 0 !important;
      }
      [class*="--DivContentFlexLayout"], [class*="--DivAmbientLayer"], [class*="--SectionMediaCardContainer"] {
        width: 100vw !important; height: 100vh !important; max-width: none !important;
        border-radius: 0 !important; left: 0 !important; top: 0 !important;
      }
      /* Masaüstü sitesi sayfaya en küçük genişlik veriyor: pencereler (ör. "Ne izlemek istersin?")
         ve video çubuğu sağdan taşıyordu */
      html, body, #app { min-width: 0 !important; max-width: 100vw !important; overflow-x: hidden !important; }
      [role="dialog"], [aria-modal="true"] {
        max-width: calc(100vw - 16px) !important; min-width: 0 !important; box-sizing: border-box !important;
      }
    `);
    // Class names change, so CSS can't catch every box: in the page's top levels, remove the
    // min-width of boxes wider than the screen (only the first few levels; doesn't go into the feed).
    const unpin = (el) => {
      el.style.setProperty("min-width", "0", "important");
      el.style.setProperty("max-width", "100vw", "important");
    };
    const fitWide = (el, depth) => {
      for (const c of el.children) {
        if (c.tagName === "SCRIPT" || c.tagName === "STYLE") continue;
        if (c.getBoundingClientRect().width > innerWidth + 1) unpin(c);
        if (depth < 6) fitWide(c, depth + 1);
      }
    };
    // The feed changes all the time: measure at most every half second (don't slow scrolling down)
    let fitTimer = 0;
    onChange(() => {
      if (!fitTimer) fitTimer = setTimeout(fitAll, 500);
    });
    function fitAll() {
      fitTimer = 0;
      fitWide(document.body, 0);
      // Dialogs (interest picker, sign-in) and their contents
      for (const d of document.querySelectorAll('[role="dialog"], [aria-modal="true"]')) {
        let el = d;
        for (let i = 0; i < 4 && el && el !== document.body; i++, el = el.parentElement) {
          if (el.getBoundingClientRect().width > innerWidth + 1) unpin(el);
        }
        for (const c of d.querySelectorAll("*")) {
          if (c.getBoundingClientRect().width > innerWidth - 16) unpin(c);
        }
      }
    }
  }
})();
