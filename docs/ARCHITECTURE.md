# Mimari

Telefon, derleme aracı olmayan bir Manifest V3 eklentisidir. Bu belge parçaların nasıl bir araya geldiğini
ve neden bu şekilde tasarlandığını açıklar.

## Genel akış

```
 Kısayol / simge
       │
       ▼
 background.js (service worker)
   ├─ apps.js'i yükler, alan adı listelerini çıkarır
   ├─ etkin sekmeye apps.js + home.js + phone.js enjekte eder (phone.css Shadow DOM içine yüklenir)
   ├─ declarativeNetRequest oturum kurallarını yönetir
   └─ telefonu sekmeler arasında taşır (release / receive)
       │
       ▼
 Sayfa ── content/phone.js (telefon katmanı, kapalı Shadow DOM içinde)
              │
              ▼
          <iframe name="telefon-app…" src="content/shell.html#t=<rastgele>">
              │   MessageChannel (özel kanal)
              ▼
          shell.js ── <iframe src="https://site…">
                           │
                           ▼
                     content/frame-mobile.js (MAIN world, document_start)
```

## Dosyalar

| Dosya | Görev |
| --- | --- |
| `manifest.json` | İzinler, kısayol, her çerçeveye yüklenen `frame-mobile.js` |
| `apps.js` | Uygulama listesi; hem service worker hem telefon katmanı tarafından okunur |
| `background.js` | Enjeksiyon, ağ kuralları, çerez ayarı, sekmeler arası geçiş |
| `content/phone.js` | Telefonun tüm arayüzü: hareketler, uygulama yaşam döngüsü, kontrol merkezi, ada, son uygulamalar, Spotlight |
| `content/home.js` | Ana ekran parçaları: duvar kağıtları, widget'lar, Ayarlar uygulaması |
| `content/phone.css` | Görünüm; cam efektleri `--lg-*`, simge maskesi `--squircle` değişkenleriyle |
| `content/shell.html/.js` | Siteyi yalıtan kabuk sayfası |
| `content/frame-mobile.js` | Telefondaki sitelerin içinde: mobil kimlik, dokunma öykünmesi, medya bildirimi, sığdırma |
| `games/` | Ağ gerektirmeyen eklenti içi oyunlar (`apps.js` → `local: true`) |

## Siteleri telefonda göstermek

Çoğu site `X-Frame-Options` veya CSP `frame-ancestors` ile çerçevelenmeyi engeller. `background.js`,
`declarativeNetRequest` **oturum kuralları** ile bu başlıkları kaldırır ve User-Agent'ı mobil bir tarayıcı
olarak değiştirir. `desktop: true` olan uygulamalar (WhatsApp Web, Spotify, TikTok) masaüstü kimliğiyle açılır
ve `frame-mobile.js` düzenlerini telefona uydurur; `minWidth` ve `zoom` bu sığdırmayı ayarlar.

`frame-mobile.js` her çerçeveye yüklenir ama yalnızca adı `telefon-app` ile başlayan çerçevede çalışır.
Yaptıkları:

1. `navigator.userAgent` vb. değerleri mobil tarayıcı gibi gösterir
2. Kaydırma çubuklarını gizler
3. Fare sürüklemesini dokunma hareketine çevirir (Reels / Shorts kaydırma), tekerleği tek video adımına çevirir
4. Telefona yükleme, sayfa içi gezinme ve medya durumunu bildirir
5. Tam ekran isteğini telefonun ekranıyla sınırlar
6. Masaüstü sitelerini dar ekrana uydurur, sayfanın üst / alt kenar rengini ölçer

## Güvenlik modeli

Eklenti güçlü izinler kullandığı için kurallar mümkün olan en dar kapsamda tutulur:

- **Sekme kapsamı:** Ağ kuralları yalnızca telefonun açık olduğu sekmelerde geçerlidir; `phone.js` durumunu
  `background.js`'e bildirir.
- **Alan adı kapsamı:** Kurallar yalnızca `apps.js`'teki alan adlarına ve giriş sitelerine (`LOGIN_DOMAINS`)
  yönelik **alt çerçeve** isteklerine uygulanır. Sayfanın kendi gömdüğü iframe'lere dokunulmaz.
- **Kabuk yalıtımı:** Uygulama iframe'i önce eklentinin `shell.html` sayfasını açar. Telefon ile kabuk, adresteki
  rastgele `#t=` anahtarıyla kurulan bir `MessageChannel` üzerinden konuşur. Böylece telefonun açık olduğu sayfa
  sitenin mesajlarını göremez ve siteye komut gönderemez. (`phone.js` başındaki `USE_SHELL = false` hata ayıklama
  için eski yönteme döndürür.)
- **Güvenilmeyen girdi:** iframe'den gelen adresler yalnızca http(s) veya eklenti sayfası ise kabul edilir
  (`safeUrl`); renk ve kapak resmi değerleri de denetlenir.
- **Çerezler:** `shareCookies: true` uygulamaların çerezleri yalnızca telefon ekrandayken `SameSite=None` yapılır,
  telefon kapanınca eski hâline döner.

## Durum ve depolama

Tüm durum `chrome.storage.local` içinde tutulur:

| Anahtar | İçerik |
| --- | --- |
| `telefonPosition` | Telefonun ve balonun ekrandaki konumu |
| `telefonHome` | Ana ekran / Dock düzeni |
| `telefonAppBg` | Uygulama başına kenar rengi (açılış animasyonu için) |
| Ayarlar | Duvar kağıdı, widget'lar, boyut, kilit ekranı, cam görünüm |

## Performans ilkeleri

- Sürükleme olayları kare başına bir kez işlenir (`perFrame`).
- İlerleme çubukları `width` yerine `transform` ile çizilir.
- Çok öğeli giriş animasyonlarında `filter: blur` kullanılmaz; yalnızca `opacity` ve `transform`.
