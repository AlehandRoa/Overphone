// Solitaire (Klondike, draw one). Drag a card or tap it: a tapped card moves by itself to the
// best place it can go (foundations first). Tap the stock: draw a card.
(() => {
  OverphoneI18n.init();
  const SUITS = ["♠", "♥", "♦", "♣"];
  const RANKS = ["", "A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
  const isRed = (c) => c.s === 1 || c.s === 2;

  const table = document.getElementById("table");
  const movesEl = document.getElementById("moves");
  const timeEl = document.getElementById("time");
  const undoBtn = document.getElementById("undo");
  const winEl = document.getElementById("win");

  // Color the phone's top / bottom bars like the game
  try {
    parent.postMessage({ __telefon: "colors", top: "rgb(23, 88, 65)", bottom: "rgb(11, 58, 43)" }, "*");
  } catch {}

  // --- Cards -------------------------------------------------------------------
  const cards = [];
  for (let s = 0; s < 4; s++)
    for (let r = 1; r <= 13; r++) {
      const el = document.createElement("div");
      el.className = "card" + (s === 1 || s === 2 ? " red" : "");
      el.innerHTML = `<span class="tl">${RANKS[r]}<i>${SUITS[s]}</i></span><span class="mid">${SUITS[s]}</span>`;
      const card = { s, r, up: false, el };
      el.card = card;
      cards.push(card);
    }

  // Piles: stock, waste, 4 foundations, 7 tableau piles
  let stock, waste, found, tab;
  let moves = 0;
  let started = 0;
  let timer = null;
  let history = [];

  const slots = {};
  function slot(key, cls, text = "") {
    const el = document.createElement("div");
    el.className = "slot " + cls;
    el.textContent = text;
    table.appendChild(el);
    slots[key] = el;
    return el;
  }
  slot("stock", "stock", "↻");
  for (let i = 0; i < 4; i++) slot("f" + i, "found", "A");
  for (let i = 0; i < 7; i++) slot("t" + i, "tab", "K");
  for (const c of cards) table.appendChild(c.el);

  function newGame() {
    const deck = cards.slice();
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    for (const c of deck) c.up = false;
    tab = [];
    for (let i = 0; i < 7; i++) {
      tab.push(deck.splice(0, i + 1));
      tab[i][i].up = true;
    }
    stock = deck;
    waste = [];
    found = [[], [], [], []];
    moves = 0;
    history = [];
    started = 0;
    clearInterval(timer);
    timer = null;
    timeEl.textContent = "0:00";
    winEl.classList.remove("shown");
    autoRunning = false;
    render();
  }

  // --- Layout -------------------------------------------------------------------
  let L = null; // { cw, ch, gap, x0, top, tabTop, upOff, downOff }

  function layout() {
    const W = table.clientWidth;
    const H = table.clientHeight;
    const gap = Math.max(4, Math.round(W * 0.016));
    let cw = (W - gap * 8) / 7;
    // In landscape the height is the limit: the top row and a few cards of the tableau must fit
    cw = Math.min(cw, (H - gap * 3) / 3.3 / 1.42, 110);
    const ch = cw * 1.42;
    const x0 = (W - (cw * 7 + gap * 6)) / 2;
    L = { W, H, cw, ch, gap, x0, top: gap, tabTop: gap * 2 + ch, downOff: ch * 0.13, upOff: ch * 0.27 };
    document.body.style.setProperty("--cw", cw + "px");
    document.body.style.setProperty("--ch", ch + "px");
  }

  const colX = (i) => L.x0 + i * (L.cw + L.gap);

  function place(el, x, y, z) {
    el.style.left = x + "px";
    el.style.top = y + "px";
    el.style.zIndex = z;
  }

  // Gap between the cards of a tableau pile (tightens when it doesn't fit)
  function offsets(pile) {
    const downs = pile.filter((c) => !c.up).length;
    const ups = pile.length - downs;
    let d = L.downOff;
    let u = L.upOff;
    const room = L.H - L.tabTop - L.ch - L.gap;
    const need = downs * d + Math.max(0, ups - 1) * u;
    if (need > room && need > 0) {
      const k = room / need;
      d *= k;
      u *= k;
    }
    return { d, u };
  }

  function render() {
    layout();
    const { cw, ch, top, tabTop } = L;
    for (const key in slots) {
      const el = slots[key];
      el.style.width = cw + "px";
      el.style.height = ch + "px";
    }
    place(slots.stock, colX(0), top, 0);
    for (let i = 0; i < 4; i++) place(slots["f" + i], colX(3 + i), top, 0);
    for (let i = 0; i < 7; i++) place(slots["t" + i], colX(i), tabTop, 0);

    let z = 1;
    stock.forEach((c, i) => {
      c.up = false;
      setCard(c, colX(0), top, z++);
    });
    // The last three waste cards are fanned slightly
    waste.forEach((c, i) => {
      const fromEnd = waste.length - 1 - i;
      const shift = Math.max(0, 2 - fromEnd) * cw * 0.22;
      c.up = true;
      setCard(c, colX(1) + (waste.length > 2 ? shift : i * cw * 0.22), top, z++);
    });
    found.forEach((p, f) => p.forEach((c) => setCard(c, colX(3 + f), top, z++)));
    tab.forEach((p, t) => {
      const { d, u } = offsets(p);
      let y = tabTop;
      p.forEach((c) => {
        setCard(c, colX(t), y, z++);
        y += c.up ? u : d;
      });
    });
    movesEl.textContent = moves;
    undoBtn.disabled = !history.length;
  }

  function setCard(c, x, y, z) {
    c.el.classList.toggle("down", !c.up);
    c.el.classList.remove("hint");
    place(c.el, x, y, z);
    c.x = x;
    c.y = y;
  }

  // --- Rules -------------------------------------------------------------------
  const top = (p) => p[p.length - 1];

  function canFound(c, f) {
    const p = found[f];
    if (!p.length) return c.r === 1;
    const t = top(p);
    return t.s === c.s && c.r === t.r + 1;
  }
  function canTab(c, t) {
    const p = tab[t];
    if (!p.length) return c.r === 13;
    const tt = top(p);
    return tt.up && isRed(tt) !== isRed(c) && tt.r === c.r + 1;
  }

  // Where a card is
  function where(c) {
    if (stock.includes(c)) return { pile: stock, kind: "stock" };
    if (waste.includes(c)) return { pile: waste, kind: "waste" };
    for (let f = 0; f < 4; f++) if (found[f].includes(c)) return { pile: found[f], kind: "found", i: f };
    for (let t = 0; t < 7; t++) if (tab[t].includes(c)) return { pile: tab[t], kind: "tab", i: t };
    return null;
  }

  function snapshot() {
    const ids = (p) => p.map((c) => [cards.indexOf(c), c.up]);
    return JSON.stringify({ stock: ids(stock), waste: ids(waste), found: found.map(ids), tab: tab.map(ids), moves });
  }
  function restore(json) {
    const o = JSON.parse(json);
    const back = (arr) => arr.map(([i, up]) => ((cards[i].up = up), cards[i]));
    stock = back(o.stock);
    waste = back(o.waste);
    found = o.found.map(back);
    tab = o.tab.map(back);
    moves = o.moves;
  }

  function startClock() {
    if (started) return;
    started = Date.now();
    timer = setInterval(() => {
      const s = Math.floor((Date.now() - started) / 1000);
      timeEl.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
    }, 1000);
  }

  // group: cards being moved (bottom to top), to: target pile
  function move(group, from, to) {
    history.push(snapshot());
    if (history.length > 200) history.shift();
    from.splice(from.length - group.length, group.length);
    to.push(...group);
    const t = top(from);
    if (t && !t.up && tab.includes(from)) t.up = true;
    moves++;
    startClock();
    render();
    checkWin();
  }

  function draw() {
    history.push(snapshot());
    if (stock.length) {
      const c = stock.pop();
      c.up = true;
      waste.push(c);
    } else if (waste.length) {
      stock = waste.reverse();
      for (const c of stock) c.up = false;
      waste = [];
    } else {
      history.pop();
      return;
    }
    moves++;
    startClock();
    render();
  }

  // On tap: a foundation first, then a suitable tableau pile
  function autoMove(c) {
    const w = where(c);
    if (!w) return false;
    const group = w.pile.slice(w.pile.indexOf(c));
    if (group.length === 1 && w.kind !== "found") {
      for (let f = 0; f < 4; f++) if (canFound(c, f)) return move(group, w.pile, found[f]), true;
    }
    const order = [...Array(7).keys()].sort((a, b) => (tab[b].length > 0) - (tab[a].length > 0));
    for (const t of order) {
      if (tab[t] === w.pile) continue;
      // Don't move a king that already sits at the bottom of an empty pile
      if (!tab[t].length && w.kind === "tab" && w.pile.indexOf(c) === 0) continue;
      if (canTab(c, t)) return move(group, w.pile, tab[t]), true;
    }
    return false;
  }

  let autoRunning = false;
  function checkWin() {
    if (found.every((p) => p.length === 13)) {
      clearInterval(timer);
      document.getElementById("winText").textContent = OverphoneI18n.t("sol.result", { moves, time: timeEl.textContent });
      setTimeout(() => winEl.classList.add("shown"), 300);
      return;
    }
    // When every card is face up, finish the game automatically
    if (!autoRunning && !stock.length && !waste.length && tab.every((p) => p.every((c) => c.up))) {
      autoRunning = true;
      const step = () => {
        for (let t = 0; t < 7; t++) {
          const c = top(tab[t]);
          if (!c) continue;
          for (let f = 0; f < 4; f++)
            if (canFound(c, f)) {
              move([c], tab[t], found[f]);
              if (!found.every((p) => p.length === 13)) setTimeout(step, 90);
              return;
            }
        }
        autoRunning = false;
      };
      setTimeout(step, 200);
    }
  }

  // --- Dragging and tapping ---------------------------------------------------------
  let drag = null;

  table.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || autoRunning) return;
    const el = e.target.closest(".card");
    if (!el) {
      if (e.target === slots.stock) draw();
      return;
    }
    const c = el.card;
    const w = where(c);
    if (w.kind === "stock") return draw();
    if (!c.up) return;
    if (w.kind !== "tab" && c !== top(w.pile)) return;
    const group = w.pile.slice(w.pile.indexOf(c));
    table.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, group, from: w, x0: e.clientX, y0: e.clientY, moved: false };
  });

  table.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x0;
    const dy = e.clientY - drag.y0;
    if (!drag.moved && Math.hypot(dx, dy) < 5) return;
    drag.moved = true;
    drag.group.forEach((c, i) => {
      c.el.classList.add("dragging");
      place(c.el, c.x + dx, c.y + dy, 1000 + i);
    });
  });

  function dropTarget(e) {
    const r = table.getBoundingClientRect();
    const px = e.clientX - r.left;
    const py = e.clientY - r.top;
    const c = drag.group[0];
    const inCol = (i) => px >= colX(i) - L.gap / 2 && px <= colX(i) + L.cw + L.gap / 2;
    if (py < L.tabTop - L.gap / 2) {
      for (let f = 0; f < 4; f++) if (inCol(3 + f) && drag.group.length === 1 && canFound(c, f)) return found[f];
      return null;
    }
    for (let t = 0; t < 7; t++) if (inCol(t) && tab[t] !== drag.from.pile && canTab(c, t)) return tab[t];
    return null;
  }

  function endDrag(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    for (const c of d.group) c.el.classList.remove("dragging");
    if (!d.moved) {
      if (!autoMove(d.group[0])) shake(d.group[0]);
      return;
    }
    drag = d;
    const to = e.type === "pointerup" ? dropTarget(e) : null;
    drag = null;
    if (to) move(d.group, d.from.pile, to);
    else render();
  }
  table.addEventListener("pointerup", endDrag);
  table.addEventListener("pointercancel", endDrag);

  function shake(c) {
    c.el.animate(
      [{ transform: "translateX(0)" }, { transform: "translateX(-4px)" }, { transform: "translateX(4px)" }, { transform: "translateX(0)" }],
      { duration: 220 }
    );
  }

  undoBtn.addEventListener("click", () => {
    if (!history.length) return;
    restore(history.pop());
    render();
  });
  document.getElementById("new").addEventListener("click", newGame);
  document.getElementById("again").addEventListener("click", newGame);
  addEventListener("resize", () => render());

  newGame();
})();
