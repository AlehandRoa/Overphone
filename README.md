<div align="center">

# 📱 Telefon

**Tarayıcınızın üstünde açılan, sürüklenebilen sanal bir telefon.**

Instagram, YouTube, TikTok, X, WhatsApp Web, Spotify ve daha fazlasını, gezindiğiniz sayfadan ayrılmadan
mobil arayüzüyle kullanın.

[![Manifest V3](https://img.shields.io/badge/Manifest-V3-4285F4?logo=googlechrome&logoColor=white)](https://developer.chrome.com/docs/extensions/develop/migrate/what-is-mv3)
[![Chrome](https://img.shields.io/badge/Chrome-destekleniyor-34A853?logo=googlechrome&logoColor=white)](#kurulum)
[![Edge](https://img.shields.io/badge/Edge-destekleniyor-0078D7?logo=microsoftedge&logoColor=white)](#kurulum)
[![Lisans: MIT](https://img.shields.io/badge/Lisans-MIT-yellow.svg)](LICENSE)
[![CI](https://github.com/AlehandRoa/Telefon/actions/workflows/ci.yml/badge.svg)](https://github.com/AlehandRoa/Telefon/actions/workflows/ci.yml)

</div>

---

Telefon, oyunlardaki oyun içi telefonlardan esinlenen bir **Chrome / Edge eklentisidir**. Bir kısayolla
sayfanın üstünde gerçekçi bir telefon belirir; uygulamaları telefonun ekranında, sitelerin mobil sürümüyle açar.
Derleme aracı, framework veya `npm` bağımlılığı yoktur: düz HTML, CSS ve JavaScript.

## İçindekiler

- [Özellikler](#özellikler)
- [Kurulum](#kurulum)
- [Kullanım](#kullanım)
- [Uygulama ekleme / düzenleme](#uygulama-ekleme--düzenleme)
- [Proje yapısı](#proje-yapısı)
- [İzinler ve gizlilik](#i̇zinler-ve-gizlilik)
- [Bilinen sınırlamalar](#bilinen-sınırlamalar)
- [Yol haritası](#yol-haritası)
- [Katkıda bulunma](#katkıda-bulunma)
- [Lisans](#lisans)

## Özellikler

**Telefon**
- `Alt+Shift+P` ile aç/kapat; serbestçe sürüklenir, konumu hatırlanır
- Sekmeden sekmeye geçer, kaldığınız uygulamadan devam eder (oynayan video kaldığı saniyeden sürer)
- Dikey / yatay döndürme (yatay uygulamalarda kendiliğinden döner)
- Güç tuşu: telefon iner, köşede küçük bir balon kalır

**Arayüz**
- Ana ekran, Dock, squircle simgeler, kilit ekranı
- Uygulama Arşivi (kategori klasörleri, arama) ve Spotlight araması (`Ctrl+K`)
- Kontrol merkezi: medya kontrolü, parlaklık, ses, hızlı düğmeler
- Dinamik ada: “Şimdi çalıyor” kartı
- Son uygulamalar (en fazla 4 uygulama arkada açık kalır)
- Hareketle gezinme: alt çizgi, kenardan geri kaydırma
- “Liquid glass” cam paneller ve isteğe bağlı **cam görünüm** (fare ayrılınca telefon buzlu cama döner)
- Düzenleme modu: simgeleri sürükleyip sıralama, Dock ile ızgara arasında taşıma

**Uygulamalar**
- Siteler mobil kimlikle (User-Agent) açılır; Reels / Shorts / TikTok’ta tekerlek tek video ilerler
- WhatsApp Web, Spotify gibi masaüstü siteler telefona sığdırılır
- Spotify arka planda çalmaya devam eder
- Eklentiyle gelen çevrimdışı oyunlar: **Solitaire** ve **Mayın Tarlası**

**Ayarlar**
- Duvar kağıtları (özgün SVG çizimler veya kendi resminiz), widget’lar (saat, takvim, pil, not)
- Telefon boyutu, kilit ekranı, cam görünüm süresi ve saydamlığı

## Kurulum

Eklenti henüz mağazada yayınlanmadı; geliştirici modunda yüklenir.

1. Depoyu indirin:
   ```bash
   git clone https://github.com/AlehandRoa/Telefon.git
   ```
   veya **Code → Download ZIP** ile indirip bir klasöre çıkarın.
2. Tarayıcıda eklentiler sayfasını açın:
   - Chrome: `chrome://extensions`
   - Edge: `edge://extensions`
3. **Geliştirici modu**nu açın.
4. **Paketlenmemiş öğe yükle** (*Load unpacked*) düğmesine basın ve depo klasörünü (`manifest.json` dosyasının
   bulunduğu klasör) seçin.
5. Herhangi bir web sayfasında `Alt+Shift+P` tuşlarına basın ya da araç çubuğundaki eklenti simgesine tıklayın.

> **Güncelleme:** `git pull` sonrasında eklentiler sayfasında Telefon kartındaki ↻ (yenile) düğmesine basın ve
> açık sekmeleri yenileyin.

**Gereksinimler:** Chromium tabanlı güncel bir tarayıcı (Chrome 116+ / Edge 116+).

## Kullanım

| İşlem | Nasıl |
| --- | --- |
| Telefonu aç / kapat | `Alt+Shift+P` veya araç çubuğu simgesi |
| Ana ekrana dön | Alt çizgiyi yukarı kaydır |
| Son uygulamalar | Alt çizgiyi yukarı çekip bekle |
| Uygulamalar arası hızlı geçiş | Alt çizgiyi yana kaydır |
| Geri | Sol kenardan sağa kaydır |
| Kontrol merkezi | Üst kenardan aşağı çek |
| Spotlight araması | Ana ekranda aşağı kaydır veya `Ctrl+K` |
| Uygulama Arşivi | Ana ekranda sola kaydır |
| Düzenleme modu | Ana ekranda bir simgeye basılı tut |
| Telefonu taşı | Çerçeveden tutup sürükle |

Kısayolu değiştirmek için: `chrome://extensions/shortcuts` (Edge’de `edge://extensions/shortcuts`).

## Uygulama ekleme / düzenleme

Bütün uygulama listesi tek bir dosyadadır: [`apps.js`](apps.js). Yeni bir uygulama eklemek için listeye bir nesne
ekleyip eklentiyi yenilemeniz yeterli:

```js
{
  name: "Wikipedia",
  url: "https://tr.m.wikipedia.org/",
  icon: "W",            // logo yoksa simgede görünen yazı / emoji
  color: "#fff",        // simge arka planı (CSS rengi veya gradyan)
  category: "Bilgi",    // Uygulama Arşivi klasörü
},
```

Desteklenen isteğe bağlı alanlar: `logo`, `glyph`, `desktop`, `minWidth`, `zoom`, `background`,
`shareCookies`, `landscape`, `local`. Her birinin açıklaması `apps.js` dosyasının başındaki yorumdadır.
İlk dört uygulama Dock’ta durur.

## Proje yapısı

```
Telefon/
├── manifest.json          # Eklenti tanımı (Manifest V3)
├── apps.js                # Uygulama listesi (tek yapılandırma dosyası)
├── background.js          # Service worker: enjeksiyon, ağ kuralları, sekmeler arası geçiş
├── content/
│   ├── phone.js           # Sayfaya eklenen telefon katmanı (arayüz, hareketler, uygulama yönetimi)
│   ├── phone.css          # Telefonun bütün görünümü
│   ├── home.js            # Ana ekran parçaları: duvar kağıdı, widget'lar, Ayarlar
│   ├── frame-mobile.js    # Telefondaki sitelerin içinde çalışan betik (mobil uyum, dokunma, medya)
│   └── shell.html/.js     # Uygulamaları yalıtan kabuk sayfası
└── games/                 # Eklentiyle gelen oyunlar (Solitaire, Mayın Tarlası)
```

Mimari ayrıntılar için: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## İzinler ve gizlilik

Telefon **hiçbir veri toplamaz, hiçbir sunucuya veri göndermez.** Ayarlar yalnızca tarayıcınızda
(`chrome.storage.local`) saklanır.

| İzin | Neden gerekli |
| --- | --- |
| `scripting`, `activeTab` | Telefonu etkin sekmeye eklemek |
| `declarativeNetRequest` | Telefon ekranındaki iframe’lerin açılabilmesi için `X-Frame-Options` / `frame-ancestors` başlıklarını ve User-Agent’ı **yalnızca telefonun iframe isteklerinde** değiştirmek |
| `cookies` | Oturumunuzun telefonun içinde de açık kalması (yalnızca telefon ekrandayken) |
| `storage` | Konum, ana ekran düzeni ve ayarları saklamak |
| `<all_urls>` | Telefonun her sayfada açılabilmesi |

Ağ kuralları yalnızca telefonun açık olduğu sekmelerde ve yalnızca `apps.js`’teki alan adlarına yönelik
iframe isteklerinde geçerlidir; sitelerin kendi gömdüğü iframe’lere dokunulmaz. Güvenlik modeli için
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#güvenlik-modeli) ve [SECURITY.md](SECURITY.md).

## Bilinen sınırlamalar

- Bazı siteler iframe içinde girişe izin vermeyebilir; önce sitenin kendi sekmesinde oturum açmak çoğu zaman sorunu çözer.
- YouTube **tam ekran** videonun üstünde görünme (Document Picture-in-Picture) henüz tamamlanmadı.
- Sitelerin arayüzleri değiştikçe mobil uyum düzeltmeleri (`frame-mobile.js`) güncelleme gerektirebilir.
- Firefox desteklenmiyor (Manifest V3 `world: "MAIN"` ve DNR farklılıkları).

## Yol haritası

Tamamlananlar ve planlananlar: [ROADMAP.md](ROADMAP.md). Sürüm notları: [CHANGELOG.md](CHANGELOG.md).

## Katkıda bulunma

Hata bildirimleri, öneriler ve pull request’ler memnuniyetle karşılanır. Başlamadan önce
[CONTRIBUTING.md](CONTRIBUTING.md) dosyasını okuyun. Topluluk kuralları: [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).

## Lisans

[MIT](LICENSE)

---

<sub>Telefon bağımsız bir açık kaynak projedir; Apple, Rockstar Games, Instagram, YouTube, X, TikTok, WhatsApp,
Spotify, Google veya başka herhangi bir şirketle bağlantılı değildir ve bu şirketler tarafından desteklenmez.
Uygulama logoları ve markalar sahiplerine aittir; yalnızca ilgili siteyi tanıtmak amacıyla kullanılır.</sub>
