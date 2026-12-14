// Clock: stopwatch (laps), timer (steppers + presets, ring) and focus (pomodoro: 25 min work,
// 5 min break, a 15 min break after every 4th). Times are kept as timestamps in storage, so
// everything carries on when the app is closed and reopened; while the app is open (also in the
// background) a chime plays when a timer ends.
(() => {
  const { store, t } = OverphoneApp;
  OverphoneApp.colors("rgb(0, 0, 0)", "rgb(22, 22, 24)");
  const KEY = "telefonClock";
  const $ = (id) => document.getElementById(id);
  const ARC = 282.74; // circumference of the r=45 ring

  const POMO = { focus: 25 * 60e3, short: 5 * 60e3, long: 15 * 60e3 };
  let S = {
    tab: "sw",
    sw: { running: false, start: 0, acc: 0, laps: [] },
    tm: { h: 0, m: 5, s: 0, running: false, end: 0, left: 0, total: 0 },
    pm: { phase: "focus", running: false, end: 0, left: POMO.focus, done: 0 },
  };
  const save = () => store.set(KEY, S);

  const pad = (n) => String(n).padStart(2, "0");
  const sep = () => (1.5).toLocaleString(OverphoneI18n.locale()).charAt(1);
  function swFormat(ms) {
    const cs = Math.floor(ms / 10);
    const m = Math.floor(cs / 6000);
    return `${pad(m)}:${pad(Math.floor(cs / 100) % 60)}${sep()}${pad(cs % 100)}`;
  }
  function hms(ms) {
    const s = Math.ceil(ms / 1000);
    const h = Math.floor(s / 3600);
    return h ? `${h}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}` : `${Math.floor(s / 60)}:${pad(s % 60)}`;
  }
  function setBtn(el, key, color) {
    el.textContent = t(key);
    el.className = "round " + color;
  }

  // --- Stopwatch --------------------------------------------------------------------
  const swNow = () => S.sw.acc + (S.sw.running ? Date.now() - S.sw.start : 0);
  function swRender() {
    $("swTime").textContent = swFormat(swNow());
    setBtn($("swRight"), S.sw.running ? "clock.stop" : "clock.start", S.sw.running ? "red" : "green");
    setBtn($("swLeft"), S.sw.running || !swNow() ? "clock.lap" : "clock.reset", "grey");
    $("swLeft").disabled = !S.sw.running && !swNow();
  }
  // Lap list: newest on top; the current lap runs live; best green, worst red (from 2 laps)
  function lapsRender() {
    const ol = $("laps");
    ol.textContent = "";
    const laps = S.sw.laps;
    const done = laps.map((v, i) => v - (laps[i - 1] || 0));
    const best = done.length > 1 ? Math.min(...done) : -1;
    const worst = done.length > 1 ? Math.max(...done) : -1;
    const rows = [];
    if (swNow()) rows.push([laps.length + 1, swNow() - (laps.at(-1) || 0), "live"]);
    for (let i = done.length - 1; i >= 0; i--) rows.push([i + 1, done[i], done[i] === best ? "best" : done[i] === worst ? "worst" : ""]);
    for (const [n, ms, cls] of rows) {
      const li = document.createElement("li");
      li.className = cls;
      const a = document.createElement("span");
      a.textContent = t("clock.lapN", { n });
      const b = document.createElement("span");
      b.textContent = swFormat(ms);
      li.append(a, b);
      ol.append(li);
    }
  }
  $("swRight").onclick = () => {
    if (S.sw.running) {
      S.sw.acc = swNow();
      S.sw.running = false;
    } else {
      S.sw.start = Date.now();
      S.sw.running = true;
    }
    save();
    swRender();
    lapsRender();
  };
  $("swLeft").onclick = () => {
    if (S.sw.running) S.sw.laps.push(swNow());
    else S.sw = { running: false, start: 0, acc: 0, laps: [] };
    save();
    swRender();
    lapsRender();
  };

  // --- Timer --------------------------------------------------------------------------
  const LIMIT = { h: 23, m: 59, s: 59 };
  const tmSet = () => (S.tm.h * 3600 + S.tm.m * 60 + S.tm.s) * 1000;
  const tmLeft = () => (S.tm.running ? Math.max(0, S.tm.end - Date.now()) : S.tm.left);
  const tmActive = () => S.tm.running || S.tm.left > 0;
  function tmRender() {
    $("tm").classList.toggle("running", tmActive());
    for (const sp of document.querySelectorAll(".spin")) sp.querySelector("b").textContent = S.tm[sp.dataset.u];
    const left = tmLeft();
    $("tmTime").textContent = hms(left);
    $("tmArc").style.strokeDashoffset = S.tm.total ? ARC * (1 - left / S.tm.total) : 0;
    $("tmEnds").textContent = S.tm.running ? "🔔 " + OverphoneI18n.time(new Date(S.tm.end)) : "";
    setBtn($("tmRight"), S.tm.running ? "clock.pause" : tmActive() ? "clock.resume" : "clock.start", S.tm.running ? "orange" : "green");
    $("tmRight").disabled = !tmActive() && !tmSet();
    setBtn($("tmLeft"), "clock.cancel", "grey");
    $("tmLeft").disabled = !tmActive();
  }
  for (const sp of document.querySelectorAll(".spin")) {
    const u = sp.dataset.u;
    const step = (d) => {
      S.tm[u] = (S.tm[u] + d + LIMIT[u] + 1) % (LIMIT[u] + 1);
      save();
      tmRender();
    };
    sp.querySelector(".up").onclick = () => step(1);
    sp.querySelector(".down").onclick = () => step(-1);
    sp.addEventListener("wheel", (e) => step(e.deltaY < 0 ? 1 : -1), { passive: true });
  }
  // Quick presets (labels need the language, so they are built after it loads)
  const makeChips = () => {
    $("chips").textContent = "";
    for (const min of [1, 3, 5, 10, 15, 30, 60]) {
      const b = document.createElement("button");
      b.textContent = min === 60 ? t("clock.hourShort", { n: 1 }) : t("clock.minShort", { n: min });
      b.onclick = () => {
        Object.assign(S.tm, { h: Math.floor(min / 60), m: min % 60, s: 0 });
        tmStart();
      };
      $("chips").append(b);
    }
  };
  function tmStart() {
    const left = tmActive() ? S.tm.left : tmSet();
    if (!left) return;
    if (!tmActive()) S.tm.total = left;
    Object.assign(S.tm, { running: true, end: Date.now() + left, left });
    save();
    tmRender();
  }
  $("tmRight").onclick = () => {
    if (S.tm.running) {
      S.tm.left = tmLeft();
      S.tm.running = false;
      save();
      tmRender();
    } else tmStart();
  };
  $("tmLeft").onclick = () => {
    Object.assign(S.tm, { running: false, left: 0, total: 0 });
    save();
    tmRender();
  };

  // --- Focus (pomodoro) ------------------------------------------------------------------
  const pmLeft = () => (S.pm.running ? Math.max(0, S.pm.end - Date.now()) : S.pm.left);
  function pmRender() {
    const p = S.pm;
    $("pm").classList.toggle("break", p.phase !== "focus");
    $("pmPhase").textContent = t("clock.phase." + p.phase);
    const left = pmLeft();
    $("pmTime").textContent = hms(left);
    $("pmArc").style.strokeDashoffset = ARC * (1 - left / POMO[p.phase]);
    $("pmCount").textContent = t("clock.sessions", { n: p.done });
    setBtn($("pmRight"), p.running ? "clock.pause" : left < POMO[p.phase] ? "clock.resume" : "clock.start", p.running ? "orange" : "green");
    setBtn($("pmLeft"), "clock.reset", "grey");
  }
  function pmNext() {
    const p = S.pm;
    if (p.phase === "focus") {
      p.done++;
      p.phase = p.done % 4 === 0 ? "long" : "short";
    } else p.phase = "focus";
    Object.assign(p, { running: false, left: POMO[p.phase] });
  }
  $("pmRight").onclick = () => {
    const p = S.pm;
    if (p.running) Object.assign(p, { running: false, left: pmLeft() });
    else Object.assign(p, { running: true, end: Date.now() + p.left });
    save();
    pmRender();
  };
  $("pmLeft").onclick = () => {
    S.pm = { phase: "focus", running: false, end: 0, left: POMO.focus, done: 0 };
    save();
    pmRender();
  };
  $("pmSkip").onclick = () => {
    pmNext();
    save();
    pmRender();
  };

  // --- Alarm card, ticking, tabs ---------------------------------------------------------
  function ring(title, text) {
    $("ringTitle").textContent = title;
    $("ringText").textContent = text;
    $("ring").classList.add("shown");
    OverphoneApp.chime();
  }
  $("ringOk").onclick = () => $("ring").classList.remove("shown");

  function tick() {
    if (S.tm.running && tmLeft() <= 0) {
      Object.assign(S.tm, { running: false, left: 0, total: 0 });
      save();
      ring(t("clock.timerDone"), hms(tmSet()));
    }
    if (S.pm.running && pmLeft() <= 0) {
      const was = S.pm.phase;
      pmNext();
      save();
      ring(t(was === "focus" ? "clock.focusDone" : "clock.breakDone"), t("clock.next", { phase: t("clock.phase." + S.pm.phase) }));
    }
    if (S.tab === "sw") {
      $("swTime").textContent = swFormat(swNow());
      const live = document.querySelector("#laps .live span:last-child");
      if (live) live.textContent = swFormat(swNow() - (S.sw.laps.at(-1) || 0));
    }
    if (S.tab === "tm") tmRender();
    if (S.tab === "pm") pmRender();
  }

  function showTab(tab) {
    S.tab = tab;
    document.body.dataset.tab = tab;
    save();
    renderAll();
  }
  for (const b of document.querySelectorAll("nav button")) b.onclick = () => showTab(b.dataset.t);

  function renderAll() {
    swRender();
    lapsRender();
    tmRender();
    pmRender();
  }

  // Saved state: only well-formed parts are taken over
  Promise.all([OverphoneI18n.init(), store.get(KEY, null)]).then(([, saved]) => {
    if (saved && typeof saved === "object") {
      if (["sw", "tm", "pm"].includes(saved.tab)) S.tab = saved.tab;
      if (saved.sw && Array.isArray(saved.sw.laps)) S.sw = { ...S.sw, ...saved.sw, laps: saved.sw.laps.filter(Number.isFinite).slice(-500) };
      if (saved.tm) for (const k of Object.keys(S.tm)) if (typeof saved.tm[k] === typeof S.tm[k]) S.tm[k] = saved.tm[k];
      if (saved.pm && POMO[saved.pm.phase]) for (const k of Object.keys(S.pm)) if (typeof saved.pm[k] === typeof S.pm[k]) S.pm[k] = saved.pm[k];
    }
    document.body.dataset.tab = S.tab;
    makeChips();
    renderAll();
    setInterval(tick, 50);
  });
  OverphoneI18n.onChange(() => {
    OverphoneI18n.apply(document);
    makeChips();
    renderAll();
  });
})();
