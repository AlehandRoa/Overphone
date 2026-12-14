// 2048: slide the tiles; two equal tiles that meet merge into their sum. Reach 2048 to win
// (you may keep going). Swipe with the mouse, or arrow keys / WASD. One step of undo.
// The game in progress and the best score are saved.
(() => {
  OverphoneI18n.init();
  OverphoneApp.colors("rgb(42, 33, 24)", "rgb(23, 18, 13)");
  const { store, t } = OverphoneApp;
  const KEY = "telefonGame2048";
  const N = 4;
  const COLORS = {
    2: "#eee4da", 4: "#ede0c8", 8: "#f2b179", 16: "#f59563", 32: "#f67c5f", 64: "#f65e3b",
    128: "#edcf72", 256: "#edcc61", 512: "#edc850", 1024: "#edc53f", 2048: "#edc22e",
  };

  const boardEl = document.getElementById("board");
  const endEl = document.getElementById("end");
  let tiles = []; // { id, v, r, c, el }
  let score = 0;
  let best = 0;
  let won = false; // 2048 reached (the card was shown)
  let prev = null; // state before the last move, for undo
  let nextId = 1;
  // The last move's finishing step (remove merged tiles, spawn a new one), run after the slide.
  // A new swipe during the slide runs it at once instead of being dropped.
  let pending = null; // { timer, fn }
  function settle() {
    if (!pending) return;
    clearTimeout(pending.timer);
    const fn = pending.fn;
    pending = null;
    fn();
  }
  function cancelPending() {
    if (pending) clearTimeout(pending.timer);
    pending = null;
  }

  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++) {
      const s = document.createElement("div");
      s.className = "slot";
      s.style.cssText = `--r:${r};--c:${c}`;
      boardEl.append(s);
    }

  function place(tile) {
    tile.el.style.setProperty("--r", tile.r);
    tile.el.style.setProperty("--c", tile.c);
  }
  function paint(tile) {
    const v = tile.v;
    tile.el.className = "tile d" + Math.min(5, String(v).length);
    tile.el.firstChild.textContent = v;
    tile.el.firstChild.style.setProperty("--bg", COLORS[v] || "#3c3a32");
    tile.el.style.color = v <= 4 ? "#776e65" : "#f9f6f2";
  }
  function addTile(v, r, c, cls) {
    const el = document.createElement("div");
    el.append(document.createElement("i"));
    const tile = { id: nextId++, v, r, c, el };
    paint(tile);
    if (cls) el.classList.add(cls);
    place(tile);
    boardEl.append(el);
    tiles.push(tile);
    return tile;
  }
  function spawn() {
    const free = [];
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (!tiles.some((x) => x.r === r && x.c === c)) free.push([r, c]);
    if (!free.length) return;
    const [r, c] = free[Math.floor(Math.random() * free.length)];
    addTile(Math.random() < 0.9 ? 2 : 4, r, c, "new");
  }

  const snapshot = () => ({ tiles: tiles.map(({ v, r, c }) => ({ v, r, c })), score, won });
  function restore(s) {
    for (const x of tiles) x.el.remove();
    tiles = [];
    for (const x of s.tiles) addTile(x.v, x.r, x.c);
    score = s.score;
    won = s.won;
  }
  function save() {
    store.set(KEY, { game: snapshot(), best });
  }
  function renderScore() {
    if (score > best) best = score;
    document.getElementById("score").textContent = score;
    document.getElementById("best").textContent = best;
    document.getElementById("undo").disabled = !prev;
  }

  function newGame() {
    cancelPending();
    for (const x of tiles) x.el.remove();
    tiles = [];
    score = 0;
    won = false;
    prev = null;
    spawn();
    spawn();
    endEl.classList.remove("shown", "won");
    renderScore();
    save();
  }

  // dir: [dr, dc]. Each line is walked from the side the tiles move toward.
  function move(dr, dc) {
    settle();
    if (endEl.classList.contains("shown")) return;
    const before = snapshot();
    const at = (r, c) => tiles.find((x) => x.r === r && x.c === c && !x.gone);
    let moved = false;
    let gained = 0;
    const order = [...Array(N).keys()];
    const rows = dr > 0 ? order.slice().reverse() : order;
    const cols = dc > 0 ? order.slice().reverse() : order;
    const mergedInto = new Set();
    for (const r of rows)
      for (const c of cols) {
        const tile = at(r, c);
        if (!tile) continue;
        let nr = r;
        let nc = c;
        while (true) {
          const tr = nr + dr;
          const tc = nc + dc;
          if (tr < 0 || tc < 0 || tr >= N || tc >= N) break;
          const other = at(tr, tc);
          if (!other) {
            nr = tr;
            nc = tc;
            continue;
          }
          if (other.v === tile.v && !mergedInto.has(other)) {
            // Slide onto the other tile, then vanish; the other doubles
            tile.gone = true;
            other.v *= 2;
            gained += other.v;
            mergedInto.add(other);
            nr = tr;
            nc = tc;
          }
          break;
        }
        if (nr !== r || nc !== c) {
          moved = true;
          tile.r = nr;
          tile.c = nc;
          place(tile);
        }
      }
    if (!moved) return;
    prev = before;
    score += gained;
    renderScore();
    const finish = () => {
      for (const x of tiles.filter((x) => x.gone)) x.el.remove();
      tiles = tiles.filter((x) => !x.gone);
      for (const x of mergedInto) {
        paint(x);
        void x.el.offsetWidth; // restart the bump animation
        x.el.classList.add("merged");
      }
      for (const x of tiles) if (!mergedInto.has(x)) x.el.classList.remove("new", "merged");
      spawn();
      save();
      check();
    };
    pending = { timer: setTimeout(settle, 120), fn: finish };
  }

  function canMove() {
    if (tiles.length < N * N) return true;
    const v = (r, c) => tiles.find((x) => x.r === r && x.c === c)?.v;
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (v(r, c) === v(r, c + 1) || v(r, c) === v(r + 1, c)) return true;
    return false;
  }
  function check() {
    if (!won && tiles.some((x) => x.v >= 2048)) {
      won = true;
      save();
      show(t("game.won"), t("g2048.result", { n: score }), true);
    } else if (!canMove()) show(t("g2048.over"), t("g2048.result", { n: score }), false);
  }
  function show(title, text, isWin) {
    document.getElementById("endTitle").textContent = title;
    document.getElementById("endText").textContent = text;
    endEl.classList.toggle("won", isWin);
    endEl.classList.add("shown");
  }

  // Input: arrow keys / WASD, and swipes (pointer drag of 24px or more)
  const KEYS = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1], w: [-1, 0], s: [1, 0], a: [0, -1], d: [0, 1] };
  document.addEventListener("keydown", (e) => {
    const d = KEYS[e.key] || KEYS[e.key.toLowerCase?.()];
    if (!d || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    move(...d);
  });
  let start = null;
  document.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    start = [e.clientX, e.clientY];
  });
  document.addEventListener("pointerup", (e) => {
    if (!start) return;
    const dx = e.clientX - start[0];
    const dy = e.clientY - start[1];
    start = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    if (Math.abs(dx) > Math.abs(dy)) move(0, Math.sign(dx));
    else move(Math.sign(dy), 0);
  });

  document.getElementById("new").onclick = newGame;
  document.getElementById("again").onclick = newGame;
  document.getElementById("keep").onclick = () => endEl.classList.remove("shown", "won");
  document.getElementById("undo").onclick = () => {
    settle();
    if (!prev) return;
    restore(prev);
    prev = null;
    endEl.classList.remove("shown", "won");
    renderScore();
    save();
  };

  store.get(KEY, null).then((saved) => {
    best = Number.isFinite(saved?.best) ? saved.best : 0;
    const g = saved?.game;
    const ok = g && Array.isArray(g.tiles) && g.tiles.length > 0 &&
      g.tiles.every((x) => Number.isInteger(x.r) && Number.isInteger(x.c) && x.r >= 0 && x.c >= 0 && x.r < N && x.c < N && x.v >= 2);
    if (ok) {
      restore({ tiles: g.tiles, score: +g.score || 0, won: !!g.won });
      renderScore();
      if (!canMove()) check();
    } else newGame();
  });
})();
