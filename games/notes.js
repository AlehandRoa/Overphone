// Notes: a list of notes with search; tap one to edit, the compose button adds one.
// The Home Screen's Note widget is the pinned note at the top (same text, both ways).
// Checklist button: turns the line under the cursor into "☐ ", then "☑ ", then plain text.
(() => {
  OverphoneI18n.init().then(() => renderList());
  OverphoneApp.colors("rgb(0, 0, 0)");
  const { store, t } = OverphoneApp;

  const NOTES_KEY = "telefonNotes"; // [{ id, text, updated }]
  const WIDGET_KEY = "telefonNote"; // the Note widget's text (a plain string)
  const MAX_NOTES = 200;
  const MAX_LEN = 20000;

  const itemsEl = document.getElementById("items");
  const searchEl = document.getElementById("search");
  const countEl = document.getElementById("count");
  const textEl = document.getElementById("text");
  const whenEl = document.getElementById("when");

  let notes = [];
  let widget = { text: "", updated: 0 };
  let open = null; // the note being edited (widget or an entry of notes)
  let saveTimer = 0;

  const lines = (s) => s.split("\n").map((l) => l.trim()).filter(Boolean);
  const title = (n) => lines(n.text)[0] || t("notes.empty");
  const preview = (n) => lines(n.text).slice(1).join(" ");

  function when(ms) {
    if (!ms) return "";
    const d = new Date(ms);
    const loc = OverphoneI18n.locale();
    return new Date().toDateString() === d.toDateString()
      ? OverphoneI18n.time(d)
      : d.toLocaleDateString(loc, { day: "numeric", month: "short", year: d.getFullYear() === new Date().getFullYear() ? undefined : "numeric" });
  }

  // Wraps the search term in <mark> (text is set through textContent / text nodes, never as HTML)
  function fill(el, text, q) {
    el.textContent = "";
    if (!q) return void (el.textContent = text);
    const low = text.toLocaleLowerCase();
    let i = 0;
    let j;
    while ((j = low.indexOf(q, i)) !== -1) {
      el.append(text.slice(i, j));
      const m = document.createElement("mark");
      m.textContent = text.slice(j, j + q.length);
      el.append(m);
      i = j + q.length;
    }
    el.append(text.slice(i));
  }

  function renderList() {
    const q = searchEl.value.trim().toLocaleLowerCase();
    itemsEl.textContent = "";
    itemsEl.dataset.empty = t(q ? "notes.noResults" : "notes.none");
    const all = [{ ...widget, widget: true }, ...notes.sort((a, b) => b.updated - a.updated)];
    for (const n of all) {
      if (q && !n.text.toLocaleLowerCase().includes(q)) continue;
      if (n.widget && !n.text.trim() && q) continue;
      const b = document.createElement("button");
      b.className = "note";
      const h = document.createElement("b");
      if (n.widget) {
        const pin = document.createElement("span");
        pin.className = "pin";
        pin.style.display = "inline";
        pin.textContent = "●";
        h.append(pin);
      }
      const ht = document.createElement("span");
      ht.style.display = "inline";
      ht.style.color = "inherit";
      ht.style.fontSize = "inherit";
      fill(ht, n.widget && !n.text.trim() ? t("notes.widget") : title(n), q);
      h.append(ht);
      const p = document.createElement("span");
      fill(p, [when(n.updated), preview(n) || (n.widget ? t("notes.widgetHint") : t("notes.noText"))].filter(Boolean).join("  "), q);
      b.append(h, p);
      b.onclick = () => edit(n.widget ? widget : notes.find((x) => x.id === n.id));
      itemsEl.append(b);
    }
    const n = notes.length + (widget.text.trim() ? 1 : 0); // the widget's note counts once it has text
    countEl.textContent = t(n === 1 ? "notes.countOne" : "notes.count", { n });
  }

  function edit(n) {
    open = n;
    textEl.value = n.text;
    whenEl.textContent = n === widget ? t("notes.widget") : when(n.updated);
    document.body.classList.add("editing");
    OverphoneApp.setCanBack(true);
    setTimeout(() => {
      textEl.focus();
      textEl.setSelectionRange(textEl.value.length, textEl.value.length);
    }, 360);
  }

  function close() {
    if (!open) return;
    saveNow();
    // An empty new note is thrown away
    if (open !== widget && !open.text.trim()) {
      notes = notes.filter((x) => x !== open);
      saveNotes();
    }
    open = null;
    textEl.blur();
    document.body.classList.remove("editing");
    OverphoneApp.setCanBack(false);
    renderList();
  }

  const saveNotes = () => store.set(NOTES_KEY, notes.map(({ id, text, updated }) => ({ id, text, updated })));
  function saveNow() {
    clearTimeout(saveTimer);
    if (!open) return;
    const text = textEl.value.slice(0, open === widget ? 5000 : MAX_LEN); // the widget's note: same limit as backups
    if (text === open.text) return;
    open.text = text;
    open.updated = Date.now();
    if (open === widget) store.set(WIDGET_KEY, text);
    else saveNotes();
  }

  textEl.addEventListener("input", () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 400);
  });

  document.getElementById("add").onclick = () => {
    if (notes.length >= MAX_NOTES) return;
    const n = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), text: "", updated: Date.now() };
    notes.push(n);
    edit(n);
  };
  document.getElementById("back").onclick = close;
  document.getElementById("done").onclick = close;
  OverphoneApp.onBack(close);
  // Delete: a regular note goes away; the widget's note is only emptied
  document.getElementById("del").onclick = () => {
    if (!open) return;
    if (open === widget) {
      textEl.value = "";
      saveNow();
    } else {
      clearTimeout(saveTimer);
      notes = notes.filter((x) => x !== open);
      saveNotes();
      open = null;
      document.body.classList.remove("editing");
      OverphoneApp.setCanBack(false);
      renderList();
      return;
    }
    close();
  };

  // ☐ / ☑ at the start of the line under the cursor
  document.getElementById("check").addEventListener("pointerdown", (e) => {
    e.preventDefault(); // keep the cursor in the text
    const v = textEl.value;
    const pos = textEl.selectionStart;
    const start = v.lastIndexOf("\n", pos - 1) + 1;
    const rest = v.slice(start);
    let next;
    let shift;
    if (rest.startsWith("☐ ")) (next = "☑ " + rest.slice(2)), (shift = 0);
    else if (rest.startsWith("☑ ")) (next = rest.slice(2)), (shift = -2);
    else (next = "☐ " + rest), (shift = 2);
    textEl.value = v.slice(0, start) + next;
    textEl.setSelectionRange(Math.max(start, pos + shift), Math.max(start, pos + shift));
    textEl.dispatchEvent(new Event("input"));
  });
  // Clicking a ☐ / ☑ box itself ticks it
  textEl.addEventListener("click", () => {
    const v = textEl.value;
    const pos = textEl.selectionStart;
    const start = v.lastIndexOf("\n", pos - 1) + 1;
    if (pos - start > 1 || !/^[☐☑] /.test(v.slice(start))) return;
    textEl.value = v.slice(0, start) + (v[start] === "☐" ? "☑" : "☐") + v.slice(start + 1);
    textEl.setSelectionRange(start + 2, start + 2);
    textEl.dispatchEvent(new Event("input"));
  });
  // Enter on a checklist line starts the next one with ☐; on an empty one it ends the list
  textEl.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || e.shiftKey) return;
    const v = textEl.value;
    const pos = textEl.selectionStart;
    const start = v.lastIndexOf("\n", pos - 1) + 1;
    const line = v.slice(start, pos);
    if (!/^[☐☑] /.test(line)) return;
    e.preventDefault();
    if (line.length === 2) {
      textEl.value = v.slice(0, start) + v.slice(pos);
      textEl.setSelectionRange(start, start);
    } else {
      textEl.value = v.slice(0, pos) + "\n☐ " + v.slice(pos);
      textEl.setSelectionRange(pos + 3, pos + 3);
    }
    textEl.dispatchEvent(new Event("input"));
  });

  searchEl.addEventListener("input", renderList);

  // The widget can change on the Home Screen while Notes is open (and the other way round)
  chrome.storage.onChanged.addListener((ch, area) => {
    if (area !== "local") return;
    if (WIDGET_KEY in ch && open !== widget) {
      widget.text = ch[WIDGET_KEY].newValue || "";
      widget.updated = Date.now();
      renderList();
    }
  });

  Promise.all([store.get(NOTES_KEY, []), store.get(WIDGET_KEY, "")]).then(([n, w]) => {
    notes = Array.isArray(n) ? n.filter((x) => x && typeof x.text === "string").map((x) => ({ id: String(x.id), text: x.text, updated: +x.updated || 0 })) : [];
    widget.text = typeof w === "string" ? w : "";
    renderList();
  });
  OverphoneI18n.onChange(renderList);
})();
