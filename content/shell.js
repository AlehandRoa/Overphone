// Overphone – app shell (content/shell.html)
// Sites in the phone open inside this extension page, not directly in the page below.
// Messages the site sends to the phone (which page it is on, what is playing) arrive here and go
// only to phone.js's private channel (MessageChannel): the page the phone is open on can't
// see them, and can't send commands to the site in the phone either.
// The channel is set up with phone.js, which knows the random key in the "#t=" part of the address.
// The page can't know that key (the iframe is in a closed shadow DOM; another origin's address can't be read).
// With USE_SHELL = false in phone.js this page isn't used at all (the old way).

(() => {
  const token = new URLSearchParams(location.hash.slice(1)).get("t");
  const EXT = location.origin;
  let port = null;
  let inner = null;

  // Same as in phone.js: only http(s) and the extension's own pages (games)
  function safeUrl(raw) {
    try {
      const u = new URL(String(raw));
      if (u.protocol === "https:" || u.protocol === "http:" || u.origin === EXT) return u.href;
    } catch {}
    return null;
  }

  const COLOR = /^(rgb\([\d,\s]+\)|#[0-9a-f]{3,8})$/i;
  function setBg(c) {
    if (!COLOR.test(String(c))) return;
    document.body.style.backgroundColor = c;
    if (inner) inner.style.backgroundColor = c;
  }

  function open(cfg) {
    const url = safeUrl(cfg.url);
    if (!url) return;
    inner = document.createElement("iframe");
    setBg(cfg.bg); // the app's last known color: no white line at the edge while it opens
    // frame-mobile.js recognizes the phone's iframe by this name. Apps opened with a desktop
    // identity (e.g. WhatsApp Web) get "-desktop" added so it doesn't imitate a mobile browser.
    inner.name = cfg.desktop ? "telefon-app-desktop" : "telefon-app";
    inner.allow = "autoplay; fullscreen; encrypted-media; picture-in-picture; clipboard-write";
    // Some sites redirect the whole tab to themselves when they notice they are in an iframe.
    // "allow-top-navigation" isn't granted, so the page below stays where it is.
    inner.setAttribute(
      "sandbox",
      "allow-scripts allow-same-origin allow-forms allow-popups " +
        "allow-popups-to-escape-sandbox allow-modals allow-presentation " +
        "allow-storage-access-by-user-activation"
    );
    // Don't show the extension's address (chrome-extension://…) to the site as the referrer: TikTok then
    // opens Explore instead of the feed. The site also doesn't learn which page the phone is open on.
    inner.referrerPolicy = "no-referrer";
    inner.src = url; // Before adding it to the DOM: the first load doesn't add a history entry
    inner.addEventListener("load", () => port?.postMessage({ __telefon: "frameload" }));
    document.body.appendChild(inner);
  }

  window.addEventListener("message", (e) => {
    const d = e.data;
    // The phone's channel (if the key is right). If the shell reloads (e.g. when it moves to the
    // separate window) the phone sends a new channel.
    if (token && d && d.__telefonShell === token && e.ports[0]) {
      port?.close();
      port = e.ports[0];
      port.onmessage = (ev) => {
        const m = ev.data || {};
        if (typeof m.cmd !== "string") return;
        // The background takes the site's edge color: no white line around a shrinking card
        if (m.cmd === "shell-bg") return setBg(m.value);
        try {
          inner?.contentWindow?.postMessage({ __telefonCmd: m.cmd, value: m.value }, "*");
        } catch {}
      };
      if (!inner) open(d);
      return;
    }
    // Messages from the app (frame-mobile.js): only from our own iframe
    if (inner && e.source === inner.contentWindow && d && d.__telefon) port?.postMessage(d);
  });
})();
