// Calculator. Portrait: the basic keys; landscape: scientific keys on the left too.
// Operator precedence like a phone (2 + 3 × 4 = 14). Works with the keyboard as well:
// digits, + - * / ^ . % Enter (=), Backspace, Escape (clear).
(() => {
  OverphoneI18n.init();
  OverphoneApp.colors("rgb(0, 0, 0)");

  const outEl = document.getElementById("out");
  const exprEl = document.getElementById("expr");
  const keysEl = document.getElementById("keys");

  // [label, action, class]; each row: 3 scientific keys, then 4 basic ones
  const ROWS = [
    [["x²", "sq", "sci"], ["√", "sqrt", "sci"], ["xʸ", "^", "sci"], ["AC", "clear", "fn"], ["±", "neg", "fn"], ["%", "pct", "fn"], ["÷", "/", "op"]],
    [["sin", "sin", "sci"], ["cos", "cos", "sci"], ["tan", "tan", "sci"], ["7", "7"], ["8", "8"], ["9", "9"], ["×", "*", "op"]],
    [["ln", "ln", "sci"], ["log", "log", "sci"], ["1/x", "inv", "sci"], ["4", "4"], ["5", "5"], ["6", "6"], ["−", "-", "op"]],
    [["π", "pi", "sci"], ["e", "e", "sci"], ["x!", "fact", "sci"], ["1", "1"], ["2", "2"], ["3", "3"], ["+", "+", "op"]],
    [["eˣ", "exp", "sci"], ["10ˣ", "p10", "sci"], ["Rand", "rand", "sci"], ["0", "0", "zero"], [".", "."], ["=", "=", "op"]],
  ];
  const SYM = { "+": "+", "-": "−", "*": "×", "/": "÷", "^": "^" };
  const PREC = { "+": 1, "-": 1, "*": 2, "/": 2, "^": 3 };

  let tokens = []; // finished numbers and operators: [2, "+", 3, "*"]
  let entry = "0"; // the number being typed
  let fresh = true; // the next digit starts a new number
  let justEquals = false;
  let lastOp = null; // pressing = again repeats the last operation: [op, number]

  const num = () => parseFloat(entry);

  function format(n) {
    if (!isFinite(n)) return OverphoneApp.t("calc.error");
    if (n === 0) return "0";
    const a = Math.abs(n);
    if (a >= 1e15 || a < 1e-9) return n.toExponential(6).replace(/\.?0+e/, "e");
    return String(parseFloat(n.toPrecision(12)));
  }

  // Display: the typed number with digit grouping; smaller text when it gets long
  function render() {
    let shown = entry;
    if (/^-?\d+(\.\d*)?$/.test(entry)) {
      const [i, d] = entry.split(".");
      shown = Number(i).toLocaleString(OverphoneI18n.locale()).replace(/^-?0$/, i) + (d !== undefined ? decimalSep() + d : "");
      if (i === "-0") shown = "-0" + (d !== undefined ? decimalSep() + d : "");
    }
    outEl.textContent = shown;
    const len = shown.length;
    outEl.style.fontSize = len > 9 ? `${Math.max(30, Math.floor(76 * 9 / len))}px` : "";
    exprEl.textContent = tokens.map((t) => (typeof t === "number" ? format(t) : SYM[t])).join(" ");
    // AC clears everything; C only the number being typed
    const clearKey = keysEl.querySelector('[data-a="clear"]');
    clearKey.textContent = !fresh && entry !== "0" ? "C" : "AC";
    for (const k of keysEl.querySelectorAll(".op")) k.classList.toggle("lit", fresh && tokens.at(-1) === k.dataset.a);
  }
  const decimalSep = () => (1.5).toLocaleString(OverphoneI18n.locale()).charAt(1);

  // Shunting-yard: numbers and operators with precedence (^ is right-associative)
  function evaluate(list) {
    const out = [];
    const ops = [];
    const apply = () => {
      const op = ops.pop();
      const b = out.pop();
      const a = out.pop();
      out.push(op === "+" ? a + b : op === "-" ? a - b : op === "*" ? a * b : op === "/" ? a / b : Math.pow(a, b));
    };
    for (const t of list) {
      if (typeof t === "number") out.push(t);
      else {
        while (ops.length && (PREC[ops.at(-1)] > PREC[t] || (PREC[ops.at(-1)] === PREC[t] && t !== "^"))) apply();
        ops.push(t);
      }
    }
    while (ops.length) apply();
    return out[0];
  }

  function setResult(n) {
    entry = format(n);
    if (!isFinite(n)) entry = OverphoneApp.t("calc.error");
    fresh = true;
  }

  const DEG = Math.PI / 180;
  const fact = (n) => {
    if (n < 0 || n > 170 || n !== Math.floor(n)) return NaN;
    let r = 1;
    for (let i = 2; i <= n; i++) r *= i;
    return r;
  };
  // Functions that change the number on screen right away (angles in degrees)
  const UNARY = {
    sq: (x) => x * x,
    sqrt: Math.sqrt,
    inv: (x) => 1 / x,
    sin: (x) => Math.round(Math.sin(x * DEG) * 1e12) / 1e12,
    cos: (x) => Math.round(Math.cos(x * DEG) * 1e12) / 1e12,
    tan: (x) => (Math.abs(((x % 180) + 180) % 180 - 90) < 1e-12 ? NaN : Math.round(Math.tan(x * DEG) * 1e12) / 1e12),
    ln: Math.log,
    log: Math.log10,
    fact,
    exp: Math.exp,
    p10: (x) => Math.pow(10, x),
  };

  function press(a) {
    if (entry === OverphoneApp.t("calc.error") && a !== "clear") press("clear");
    if (/^\d$/.test(a)) {
      if (justEquals) tokens = [];
      if (fresh) entry = a;
      else if (entry.replace(/[-.]/g, "").length < 15) entry = entry === "0" ? a : entry === "-0" ? "-" + a : entry + a;
      fresh = justEquals = false;
    } else if (a === ".") {
      if (justEquals) tokens = [];
      if (fresh) entry = "0.";
      else if (!entry.includes(".")) entry += ".";
      fresh = justEquals = false;
    } else if (a in PREC) {
      if (fresh && typeof tokens.at(-1) === "string" && !justEquals) tokens[tokens.length - 1] = a; // change the operator
      else {
        tokens.push(num());
        setResult(evaluateSoFar(a));
        tokens.push(a);
      }
      fresh = true;
      justEquals = false;
    } else if (a === "=") {
      if (justEquals && lastOp) {
        tokens = [];
        setResult(evaluate([num(), lastOp[0], lastOp[1]]));
      } else if (tokens.length) {
        const list = typeof tokens.at(-1) === "string" ? [...tokens, num()] : tokens;
        lastOp = [list.at(-2), list.at(-1)];
        tokens = [];
        setResult(evaluate(list));
      }
      justEquals = true;
    } else if (a === "clear") {
      if (!fresh && entry !== "0") entry = "0";
      else {
        tokens = [];
        entry = "0";
        lastOp = null;
        justEquals = false;
      }
      fresh = true;
    } else if (a === "neg") {
      entry = entry.startsWith("-") ? entry.slice(1) : "-" + entry;
    } else if (a === "pct") {
      // 50 + 10% = 55, like a phone; alone, 10% = 0.1
      const prev = tokens.at(-2);
      const op = tokens.at(-1);
      setResult(typeof prev === "number" && (op === "+" || op === "-") ? (evaluate(tokens.slice(0, -1)) * num()) / 100 : num() / 100);
    } else if (a === "back") {
      if (fresh) return;
      entry = entry.length > 1 && entry !== "-0" ? entry.slice(0, -1) : "0";
      if (entry === "-") entry = "0";
    } else if (a === "pi" || a === "e" || a === "rand") {
      if (justEquals) tokens = [];
      setResult(a === "pi" ? Math.PI : a === "e" ? Math.E : Math.random());
      justEquals = false;
    } else if (UNARY[a]) {
      setResult(UNARY[a](num()));
      justEquals = false;
    }
    render();
  }

  // The running result shown after an operator: only the part that is already final
  // (2 + 3 × → still 3, since × binds tighter)
  function evaluateSoFar(nextOp) {
    let i = tokens.length - 1;
    while (i > 0 && PREC[tokens[i - 1]] >= PREC[nextOp]) i -= 2;
    return evaluate(tokens.slice(Math.max(0, i)));
  }

  for (const row of ROWS)
    for (const [label, a = label, cls = ""] of row) {
      const b = document.createElement("button");
      b.className = "key " + cls;
      b.textContent = label;
      b.dataset.a = a;
      keysEl.appendChild(b);
    }
  keysEl.addEventListener("pointerdown", (e) => {
    const k = e.target.closest(".key");
    if (k) press(k.dataset.a);
  });

  const KEYMAP = { Enter: "=", "=": "=", Escape: "clear", Backspace: "back", Delete: "clear", ",": ".", x: "*", X: "*" };
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const a = e.key === "%" ? "pct" : KEYMAP[e.key] || e.key;
    if (/^[\d.]$/.test(a) || a in PREC || ["=", "clear", "back", "pct"].includes(a)) {
      press(a);
      e.preventDefault();
    }
  });

  OverphoneI18n.onChange(render);
  render();
})();
