# Katkıda Bulunma Rehberi

Telefon'a katkıda bulunmak istediğiniz için teşekkürler! 🎉

## Nasıl katkıda bulunabilirim?

- **Hata bildirin:** [Hata bildirimi şablonu](https://github.com/AlehandRoa/Telefon/issues/new?template=bug_report.md) ile.
  Tarayıcı ve sürümünü, hangi uygulamada olduğunu ve adımları yazın.
- **Özellik önerin:** [Özellik isteği şablonu](https://github.com/AlehandRoa/Telefon/issues/new?template=feature_request.md) ile.
  Büyük değişikliklerden önce bir issue açıp tartışmak boşa emeği önler.
- **Kod gönderin:** Aşağıdaki adımlarla bir pull request açın.
- **Belgeleri iyileştirin:** Yazım hataları ve eksik açıklamalar da değerli katkılardır.

## Geliştirme ortamı

Derleme adımı yoktur; dosyaları düzenleyip eklentiyi yenilemeniz yeterli.

1. Depoyu fork'layın ve klonlayın:
   ```bash
   git clone https://github.com/<kullanici-adiniz>/Telefon.git
   cd Telefon
   ```
2. `chrome://extensions` (veya `edge://extensions`) → **Geliştirici modu** → **Paketlenmemiş öğe yükle** → depo klasörü.
3. Değişiklik yapın, eklentiler sayfasında ↻ düğmesine basın ve test ettiğiniz sekmeyi yenileyin.
4. Hata ayıklama:
   - Telefon katmanı (`content/phone.js`): sayfanın geliştirici araçları → Console
   - Service worker (`background.js`): eklentiler sayfasında **service worker** bağlantısı
   - Telefondaki site (`content/frame-mobile.js`): Console'da çerçeve seçiciden `telefon-app` iframe'i

İsteğe bağlı sözdizimi denetimi (Node.js 18+ kuruluysa):

```bash
for f in *.js content/*.js games/*.js; do node --check "$f"; done
node -e "JSON.parse(require('fs').readFileSync('manifest.json','utf8'))"
```

## Kod kuralları

- **Bağımlılık yok:** Framework, paket yöneticisi veya derleme aracı eklemeyin. Düz HTML / CSS / JavaScript.
- **Biçim:** 2 boşluk girinti, UTF-8, LF satır sonu (`.editorconfig` dosyasına bakın).
- **Yorumlar ve arayüz metinleri Türkçe.** Değişken / fonksiyon adları İngilizce olabilir.
- **Uygulama listesi tek yerde:** Yeni uygulamalar yalnızca `apps.js`'e eklenir.
- **Güvenlik:** iframe'den gelen hiçbir veriye güvenmeyin; adresleri `safeUrl` ile denetleyin.
  Ağ kurallarını telefonun iframe'leri dışına genişletmeyin. Ayrıntı: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
- **Akıcılık:** Animasyonlarda `transform` ve `opacity` kullanın; sürükleme işleyicilerini kare başına bir kez çalıştırın.
- **Telif:** Apple, Rockstar / GTA veya başka markaların görsellerini, simgelerini, duvar kağıtlarını eklemeyin.
  Uygulama logoları yalnızca ilgili siteyi göstermek için kullanılır.

## Commit ve pull request

- Her PR tek bir konuya odaklansın.
- Commit mesajları kısa, açıklayıcı ve Türkçe olsun; ne değiştiğini anlatsın:
  `Spotlight: Esc ile kapanma eklendi`
- PR açıklamasında neyi, neden değiştirdiğinizi ve **nasıl test edilebileceğini** yazın;
  arayüz değişikliklerinde ekran görüntüsü ya da kısa bir video ekleyin.
- Kullanıcıya görünen değişiklikleri `CHANGELOG.md` dosyasında **Yayınlanmadı** başlığına ekleyin.

## Davranış kuralları

Bu projeye katılan herkes [Davranış Kuralları](CODE_OF_CONDUCT.md)'na uymayı kabul eder.
