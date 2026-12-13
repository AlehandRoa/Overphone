// Overphone – uygulama kabuğu (content/shell.html)
// Telefondaki siteler doğrudan alttaki sayfaya değil, bu eklenti sayfasının içine açılır.
// Sitenin telefona gönderdiği mesajlar (hangi sayfada, ne çalıyor) buraya gelir ve buradan
// yalnızca phone.js'in özel kanalına (MessageChannel) iletilir: telefonun açık olduğu sayfa
// bunları göremez, telefondaki siteye komut da gönderemez.
// Kanal, adresin "#t=" kısmındaki rastgele anahtarı bilen phone.js ile kurulur. Sayfa bu
// anahtarı bilemez (iframe kapalı shadow DOM'da; başka kökenden adresi okunamaz).
// phone.js'te USE_SHELL = false yapılırsa bu sayfa hiç kullanılmaz (eski yöntem).

(() => {
  const token = new URLSearchParams(location.hash.slice(1)).get("t");
  const EXT = location.origin;
  let port = null;
  let inner = null;

  // phone.js'teki ile aynı: yalnızca http(s) ve eklentinin kendi sayfaları (oyunlar)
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
    setBg(cfg.bg); // uygulamanın son bilinen rengi: açılırken kenarda beyaz çizgi kalmasın
    // frame-mobile.js bu adla telefonun iframe'ini tanır. Masaüstü kimliğiyle açılan
    // uygulamalarda (ör. WhatsApp Web) mobil taklidi yapmaması için ada "-desktop" eklenir.
    inner.name = cfg.desktop ? "telefon-app-desktop" : "telefon-app";
    inner.allow = "autoplay; fullscreen; encrypted-media; picture-in-picture; clipboard-write";
    // Bazı siteler iframe içinde olduklarını fark edince tüm sekmeyi kendilerine yönlendirir.
    // "allow-top-navigation" verilmediği için alttaki sayfa yerinde kalır.
    inner.setAttribute(
      "sandbox",
      "allow-scripts allow-same-origin allow-forms allow-popups " +
        "allow-popups-to-escape-sandbox allow-modals allow-presentation " +
        "allow-storage-access-by-user-activation"
    );
    // Site, eklentinin adresini (chrome-extension://…) yönlendiren olarak görmesin: TikTok o zaman
    // akış yerine keşfet sayfasını açıyor. Ayrıca site telefonun hangi sayfada açıldığını öğrenmez.
    inner.referrerPolicy = "no-referrer";
    inner.src = url; // DOM'a eklemeden önce: ilk yükleme geçmişe kayıt eklemez
    inner.addEventListener("load", () => port?.postMessage({ __telefon: "frameload" }));
    document.body.appendChild(inner);
  }

  window.addEventListener("message", (e) => {
    const d = e.data;
    // Telefonun kanalı (anahtar doğruysa). Kabuk yeniden yüklenirse (ör. ayrı pencereye
    // taşınınca) telefon yeni bir kanal gönderir.
    if (token && d && d.__telefonShell === token && e.ports[0]) {
      port?.close();
      port = e.ports[0];
      port.onmessage = (ev) => {
        const m = ev.data || {};
        if (typeof m.cmd !== "string") return;
        // Zemin sitenin kenar rengini alır: küçülen kartın kenarında beyaz çizgi kalmasın
        if (m.cmd === "shell-bg") return setBg(m.value);
        try {
          inner?.contentWindow?.postMessage({ __telefonCmd: m.cmd, value: m.value }, "*");
        } catch {}
      };
      if (!inner) open(d);
      return;
    }
    // Uygulamadan (frame-mobile.js) gelen mesajlar: yalnızca kendi iframe'imizden
    if (inner && e.source === inner.contentWindow && d && d.__telefon) port?.postMessage(d);
  });
})();
