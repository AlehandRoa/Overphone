// Shared helpers for the bundled apps (games/*.html).
// Talks to the phone through the shell like a website would: "__telefon" messages up,
// "__telefonCmd" commands down.
globalThis.OverphoneApp = (() => {
  const post = (type, extra = {}) => {
    try {
      parent.postMessage({ __telefon: type, ...extra }, "*");
    } catch {}
  };

  // The phone's back gesture: while canBack is on, it calls the handler instead of leaving the page
  let backFn = null;
  window.addEventListener("message", (e) => {
    if (e.source === parent && e.data?.__telefonCmd === "app-back") backFn?.();
  });

  // Saved data lives in chrome.storage.local (extension pages can use it directly)
  const store = {
    async get(key, fallback) {
      try {
        const r = await chrome.storage.local.get(key);
        return r[key] ?? fallback;
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      try {
        return chrome.storage.local.set({ [key]: value });
      } catch {}
    },
  };

  // Short synthesized tones (no audio files): [frequency, start s, length s]
  let ctx = null;
  function tones(list, volume = 0.18) {
    try {
      ctx ??= new AudioContext();
      const t0 = ctx.currentTime;
      for (const [f, at, len] of list) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "sine";
        o.frequency.value = f;
        g.gain.setValueAtTime(0, t0 + at);
        g.gain.linearRampToValueAtTime(volume, t0 + at + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + at + len);
        o.connect(g).connect(ctx.destination);
        o.start(t0 + at);
        o.stop(t0 + at + len + 0.05);
      }
    } catch {}
  }

  return {
    post,
    // Status bar / home bar strip colors
    colors: (top, bottom = top) => post("colors", { top, bottom }),
    onBack: (fn) => (backFn = fn),
    setCanBack: (can) => post("appback", { can: !!can }),
    store,
    tones,
    // A chime for timers: three rising notes, twice
    chime: () =>
      tones([
        [880, 0, 0.35], [1109, 0.15, 0.35], [1319, 0.3, 0.6],
        [880, 1, 0.35], [1109, 1.15, 0.35], [1319, 1.3, 0.6],
      ]),
    t: (k, v) => OverphoneI18n.t(k, v),
  };
})();
