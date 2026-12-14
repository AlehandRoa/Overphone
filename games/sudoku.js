// Sudoku: every row, column and 3x3 box holds 1–9 once. Puzzles are generated here with a single
// solution (easy ~38 givens, medium ~31, hard as few as the generator manages, at least ~24).
// Tap a cell, then a number. Notes mode writes small pencil marks. Wrong numbers turn red and count
// as mistakes. Hint fills the selected (or a random) cell. Keyboard: 1–9, arrows, Backspace, N (notes).
(() => {
  OverphoneI18n.init();
  OverphoneApp.colors("rgb(27, 34, 48)", "rgb(17, 21, 30)");
  const { store, t } = OverphoneApp;
  const KEY = "telefonGameSudoku";
  const GIVENS = [38, 31, 24];

  const $ = (id) => document.getElementById(id);
  const boardEl = $("board");
  const padEl = $("pad");
  const cellEls = [];

  // --- Generator --------------------------------------------------------------------
  const ROW = (i) => Math.floor(i / 9);
  const COL = (i) => i % 9;
  const BOX = (i) => Math.floor(ROW(i) / 3) * 3 + Math.floor(COL(i) / 3);
  const PEERS = Array.from({ length: 81 }, (_, i) => {
    const s = new Set();
    for (let j = 0; j < 81; j++) if (j !== i && (ROW(j) === ROW(i) || COL(j) === COL(i) || BOX(j) === BOX(i))) s.add(j);
    return [...s];
  });
  const shuffle = (a) => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  // Counts solutions up to `limit` (bit masks per row / column / box; most constrained cell first)
  function countSolutions(grid, limit = 2) {
    const g = grid.slice();
    const rows = new Array(9).fill(0);
    const cols = new Array(9).fill(0);
    const boxes = new Array(9).fill(0);
    for (let i = 0; i < 81; i++)
      if (g[i]) {
        const b = 1 << g[i];
        rows[ROW(i)] |= b;
        cols[COL(i)] |= b;
        boxes[BOX(i)] |= b;
      }
    let count = 0;
    (function solve() {
      let best = -1;
      let bestMask = 0;
      let bestN = 10;
      for (let i = 0; i < 81; i++) {
        if (g[i]) continue;
        const mask = ~(rows[ROW(i)] | cols[COL(i)] | boxes[BOX(i)]) & 0x3fe;
        let n = 0;
        for (let m = mask; m; m &= m - 1) n++;
        if (n < bestN) {
          best = i;
          bestMask = mask;
          bestN = n;
          if (n <= 1) break;
        }
      }
      if (best < 0) return void count++;
      for (let v = 1; v <= 9 && count < limit; v++) {
        if (!(bestMask & (1 << v))) continue;
        const b = 1 << v;
        g[best] = v;
        rows[ROW(best)] |= b;
        cols[COL(best)] |= b;
        boxes[BOX(best)] |= b;
        solve();
        rows[ROW(best)] &= ~b;
        cols[COL(best)] &= ~b;
        boxes[BOX(best)] &= ~b;
        g[best] = 0;
      }
    })();
    return count;
  }

  function fullGrid() {
    const g = new Array(81).fill(0);
    (function fill(i) {
      if (i === 81) return true;
      for (const v of shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9])) {
        if (PEERS[i].some((p) => g[p] === v)) continue;
        g[i] = v;
        if (fill(i + 1)) return true;
      }
      g[i] = 0;
      return false;
    })(0);
    return g;
  }

  function makePuzzle(level) {
    const solution = fullGrid();
    const puzzle = solution.slice();
    let givens = 81;
    for (const i of shuffle([...Array(81).keys()])) {
      if (givens <= GIVENS[level]) break;
      const keep = puzzle[i];
      puzzle[i] = 0;
      if (countSolutions(puzzle) !== 1) puzzle[i] = keep;
      else givens--;
    }
    return { puzzle, solution };
  }

  // --- Game state ------------------------------------------------------------------------
  let G = null; // { level, puzzle, solution, values, marks (bit masks), mistakes, time, done }
  let sel = -1;
  let notesMode = false;
  let history = []; // [{ i, value, marks }]
  let timer = 0;
  let level = 0;

  function newGame(l = level) {
    level = l;
    const { puzzle, solution } = makePuzzle(level);
    G = { level, puzzle, solution, values: puzzle.slice(), marks: new Array(81).fill(0), mistakes: 0, time: 0, done: false };
    history = [];
    sel = -1;
    $("end").classList.remove("shown");
    save();
    render();
    startClock();
  }
  const save = () => store.set(KEY, G);

  function startClock() {
    clearInterval(timer);
    timer = setInterval(() => {
      if (G.done || document.hidden) return;
      G.time++;
      $("time").textContent = clock(G.time);
      if (G.time % 5 === 0) save();
    }, 1000);
  }
  const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  for (let i = 0; i < 81; i++) {
    const b = document.createElement("button");
    b.className = "cell";
    b.onpointerdown = () => select(i);
    boardEl.append(b);
    cellEls.push(b);
  }
  for (let v = 1; v <= 9; v++) {
    const b = document.createElement("button");
    b.textContent = v;
    b.onclick = () => input(v);
    padEl.append(b);
  }

  function select(i) {
    sel = i;
    render();
  }

  function setCell(i, value, marks) {
    history.push({ i, value: G.values[i], marks: G.marks[i] });
    if (history.length > 300) history.shift();
    G.values[i] = value;
    G.marks[i] = marks;
  }

  function input(v) {
    if (G.done || sel < 0 || G.puzzle[sel]) return;
    if (notesMode) {
      if (G.values[sel]) return;
      setCell(sel, 0, G.marks[sel] ^ (1 << v));
    } else {
      if (G.values[sel] === v) return;
      setCell(sel, v, 0);
      if (v !== G.solution[sel]) G.mistakes++;
      else for (const p of PEERS[sel]) G.marks[p] &= ~(1 << v); // pencil marks this number rules out
    }
    after(sel);
  }

  function after(i) {
    save();
    render();
    if (G.values.every((v, k) => v === G.solution[k])) {
      G.done = true;
      save();
      for (const el of cellEls) el.classList.add("flash");
      setTimeout(() => {
        $("endText").textContent = t("sudoku.result", { time: clock(G.time), n: G.mistakes });
        $("end").classList.add("shown");
      }, 600);
    } else if (i >= 0 && G.values[i] === G.solution[i]) {
      // A finished row, column or box flashes
      const groups = [ROW, COL, BOX].map((f) => [...Array(81).keys()].filter((k) => f(k) === f(i)));
      for (const g of groups)
        if (g.every((k) => G.values[k] === G.solution[k]))
          for (const k of g) {
            cellEls[k].classList.remove("flash");
            void cellEls[k].offsetWidth;
            cellEls[k].classList.add("flash");
          }
    }
  }

  function render() {
    const selVal = sel >= 0 ? G.values[sel] : 0;
    for (let i = 0; i < 81; i++) {
      const el = cellEls[i];
      const v = G.values[i];
      el.classList.toggle("given", !!G.puzzle[i]);
      el.classList.toggle("sel", i === sel);
      el.classList.toggle("peer", sel >= 0 && i !== sel && PEERS[sel].includes(i));
      el.classList.toggle("same", !!selVal && i !== sel && v === selVal);
      el.classList.toggle("wrong", !!v && v !== G.solution[i]);
      el.textContent = "";
      if (v) el.textContent = v;
      else if (G.marks[i]) {
        const m = document.createElement("div");
        m.className = "marks";
        for (let k = 1; k <= 9; k++) {
          const s = document.createElement("span");
          s.textContent = G.marks[i] & (1 << k) ? k : "";
          m.append(s);
        }
        el.append(m);
      }
    }
    // A number placed correctly 9 times is used up
    for (const b of padEl.children) {
      const v = +b.textContent;
      b.classList.toggle("used", G.values.filter((x, k) => x === v && x === G.solution[k]).length === 9);
    }
    $("mistakes").textContent = "✕ " + G.mistakes;
    $("time").textContent = clock(G.time);
    $("notes").classList.toggle("on", notesMode);
    document.body.classList.toggle("notes", notesMode);
    $("undo").disabled = !history.length;
    for (const b of $("level").children) b.classList.toggle("selected", +b.dataset.l === level);
  }

  $("undo").onclick = () => {
    const h = history.pop();
    if (!h || G.done) return;
    G.values[h.i] = h.value;
    G.marks[h.i] = h.marks;
    sel = h.i;
    save();
    render();
  };
  $("erase").onclick = () => {
    if (G.done || sel < 0 || G.puzzle[sel] || (!G.values[sel] && !G.marks[sel])) return;
    setCell(sel, 0, 0);
    save();
    render();
  };
  $("notes").onclick = () => {
    notesMode = !notesMode;
    render();
  };
  $("hint").onclick = () => {
    if (G.done) return;
    let i = sel >= 0 && G.values[sel] !== G.solution[sel] ? sel : -1;
    if (i < 0) {
      const open = [...Array(81).keys()].filter((k) => G.values[k] !== G.solution[k]);
      if (!open.length) return;
      i = open[Math.floor(Math.random() * open.length)];
    }
    sel = i;
    setCell(i, G.solution[i], 0);
    for (const p of PEERS[i]) G.marks[p] &= ~(1 << G.solution[i]);
    after(i);
  };
  for (const b of $("level").children) b.onclick = () => newGame(+b.dataset.l);
  $("new").onclick = () => newGame();
  $("again").onclick = () => newGame();

  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;
    if (/^[1-9]$/.test(k)) input(+k);
    else if (k === "Backspace" || k === "Delete" || k === "0") $("erase").click();
    else if (k === "n" || k === "N") $("notes").click();
    else if (k.startsWith("Arrow")) {
      if (sel < 0) sel = 40;
      else {
        const d = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }[k];
        const r = ROW(sel);
        const n = sel + d;
        if (n >= 0 && n < 81 && (Math.abs(d) === 9 || ROW(n) === r)) sel = n;
      }
      render();
    } else return;
    e.preventDefault();
  });

  // Saved game: taken over only if it is well-formed and consistent
  store.get(KEY, null).then((s) => {
    const arr = (a, max) => Array.isArray(a) && a.length === 81 && a.every((v) => Number.isInteger(v) && v >= 0 && v <= max);
    if (s && arr(s.puzzle, 9) && arr(s.solution, 9) && arr(s.values, 9) && arr(s.marks, 0x3fe) && s.solution.every((v) => v >= 1) &&
        s.puzzle.every((v, i) => !v || v === s.solution[i]) && !s.done) {
      level = [0, 1, 2].includes(s.level) ? s.level : 0;
      G = { level, puzzle: s.puzzle, solution: s.solution, values: s.values, marks: s.marks, mistakes: +s.mistakes || 0, time: +s.time || 0, done: false };
      render();
      startClock();
    } else newGame(0);
  });
})();
