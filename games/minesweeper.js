// Minesweeper. Tap: reveal. Right-click, touch and hold, or Flag mode: place a flag.
// Tap an open number: if its flags are complete, the remaining neighbours open.
// The first tap is always safe.
(() => {
  OverphoneI18n.init();
  const LEVELS = [
    { cols: 9, rows: 9, mines: 10 },
    { cols: 10, rows: 14, mines: 24 },
    { cols: 12, rows: 18, mines: 40 },
  ];

  const boardEl = document.getElementById("board");
  const wrapEl = document.getElementById("wrap");
  const leftEl = document.getElementById("left");
  const timeEl = document.getElementById("time");
  const flagBtn = document.getElementById("flag");
  const endEl = document.getElementById("end");

  try {
    parent.postMessage({ __telefon: "colors", top: "rgb(29, 35, 51)", bottom: "rgb(18, 22, 34)" }, "*");
  } catch {}

  let level = 0;
  let L, cells, mined, over, opened, flags, timer, started, flagMode = false;

  function newGame() {
    L = LEVELS[level];
    over = false;
    mined = false;
    opened = 0;
    flags = 0;
    started = 0;
    clearInterval(timer);
    timeEl.textContent = "0";
    endEl.classList.remove("shown");
    boardEl.textContent = "";
    boardEl.style.gridTemplateColumns = `repeat(${L.cols}, var(--cs))`;
    cells = [];
    for (let y = 0; y < L.rows; y++)
      for (let x = 0; x < L.cols; x++) {
        const el = document.createElement("button");
        el.className = "cell";
        const c = { x, y, el, mine: false, open: false, flag: false, n: 0 };
        el.cell = c;
        cells.push(c);
        boardEl.appendChild(el);
      }
    updateLeft();
    fit();
  }

  // Cells are as large as fit in the area (40px at most)
  function fit() {
    const w = wrapEl.clientWidth - 16 - 12;
    const h = wrapEl.clientHeight - 14 - 12;
    const cs = Math.max(14, Math.min(40, Math.floor(Math.min((w - (L.cols - 1) * 2) / L.cols, (h - (L.rows - 1) * 2) / L.rows))));
    boardEl.style.setProperty("--cs", cs + "px");
  }

  const at = (x, y) => (x < 0 || y < 0 || x >= L.cols || y >= L.rows ? null : cells[y * L.cols + x]);
  function around(c) {
    const out = [];
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const n = at(c.x + dx, c.y + dy);
        if (n) out.push(n);
      }
    return out;
  }

  // Mines are placed after the first tap: the tapped cell and its neighbours stay empty
  function layMines(safe) {
    const banned = new Set([safe, ...around(safe)]);
    const pool = cells.filter((c) => !banned.has(c));
    for (let i = 0; i < L.mines && pool.length; i++) {
      const j = Math.floor(Math.random() * pool.length);
      pool.splice(j, 1)[0].mine = true;
    }
    for (const c of cells) c.n = around(c).filter((n) => n.mine).length;
    mined = true;
    started = Date.now();
    timer = setInterval(() => (timeEl.textContent = Math.floor((Date.now() - started) / 1000)), 1000);
  }

  function open(c) {
    if (c.open || c.flag) return;
    if (!mined) layMines(c);
    if (c.mine) return lose(c);
    // Empty cells (0) open together with their neighbours
    const stack = [c];
    while (stack.length) {
      const k = stack.pop();
      if (k.open || k.flag) continue;
      k.open = true;
      opened++;
      k.el.classList.add("open");
      if (k.n) {
        k.el.textContent = k.n;
        k.el.classList.add("n" + k.n);
      } else stack.push(...around(k).filter((n) => !n.open && !n.mine));
    }
    if (opened === cells.length - L.mines) win();
  }

  function chord(c) {
    const ns = around(c);
    if (ns.filter((n) => n.flag).length !== c.n) return;
    for (const n of ns) if (!n.flag && !n.open) open(n);
  }

  function toggleFlag(c) {
    if (c.open || over) return;
    c.flag = !c.flag;
    flags += c.flag ? 1 : -1;
    c.el.classList.toggle("flag", c.flag);
    updateLeft();
  }

  function updateLeft() {
    leftEl.textContent = L.mines - flags;
  }

  function lose(boom) {
    over = true;
    clearInterval(timer);
    for (const c of cells) {
      if (c.mine && !c.flag) c.el.classList.add("mine");
      if (!c.mine && c.flag) c.el.classList.add("wrong");
    }
    boom.el.classList.add("boom");
    showEnd(OverphoneI18n.t("mine.lost"), OverphoneI18n.t("mine.tryAgain"));
  }

  function win() {
    over = true;
    clearInterval(timer);
    for (const c of cells) if (c.mine && !c.flag) c.el.classList.add("flag");
    leftEl.textContent = "0";
    showEnd(OverphoneI18n.t("game.won"), OverphoneI18n.t("mine.result", { n: timeEl.textContent }));
  }

  function showEnd(title, text) {
    document.getElementById("endTitle").textContent = title;
    document.getElementById("endText").textContent = text;
    setTimeout(() => endEl.classList.add("shown"), 600);
  }

  // --- Touch -------------------------------------------------------------------
  let press = null; // touch and hold: flag

  boardEl.addEventListener("pointerdown", (e) => {
    const c = e.target.closest(".cell")?.cell;
    if (!c || over) return;
    if (e.button === 2) return; // right-click: handled in contextmenu
    if (e.button !== 0) return;
    press = { c, done: false, t: setTimeout(() => {
      press.done = true;
      toggleFlag(c);
    }, 420) };
  });
  function release(e) {
    if (!press) return;
    clearTimeout(press.t);
    const { c, done } = press;
    press = null;
    if (done || over || e.type !== "pointerup") return;
    if (c.open) return chord(c);
    if (flagMode) toggleFlag(c);
    else open(c);
  }
  boardEl.addEventListener("pointerup", release);
  boardEl.addEventListener("pointercancel", release);
  boardEl.addEventListener("pointerleave", () => press && (clearTimeout(press.t), (press = null)));
  boardEl.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    const c = e.target.closest(".cell")?.cell;
    if (c) toggleFlag(c);
  });

  flagBtn.addEventListener("click", () => {
    flagMode = !flagMode;
    flagBtn.classList.toggle("on", flagMode);
  });
  document.getElementById("level").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    level = Number(b.dataset.l);
    for (const x of document.querySelectorAll("#level button")) x.classList.toggle("selected", x === b);
    newGame();
  });
  document.getElementById("new").addEventListener("click", newGame);
  document.getElementById("again").addEventListener("click", newGame);
  addEventListener("resize", fit);

  newGame();
})();
