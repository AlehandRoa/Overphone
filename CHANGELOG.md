# Değişiklik Günlüğü

Bu projedeki önemli değişiklikler bu dosyada tutulur.
Biçim [Keep a Changelog](https://keepachangelog.com/tr-TR/1.1.0/) temellidir ve proje
[Anlamsal Sürümleme](https://semver.org/lang/tr/) kullanır.

## [Yayınlanmadı]

### Eklendi
- Açık kaynak belgeleri: README, LICENSE (MIT), ROADMAP, CONTRIBUTING, SECURITY, davranış kuralları
- Mimari belgesi (`docs/ARCHITECTURE.md`)
- GitHub issue / PR şablonları ve temel CI denetimi
- Sekme değişince oynayan video yeni sekmede kaldığı saniyeden devam ediyor

### Düzeltildi
- Telefon içi tam ekranda video (YouTube, X) yatay ekrana tam sığıyor
- Ayrı pencere (PiP) düğmesi: telefon pencerenin dışında kalıp görünmüyordu
- X'te tam ekran: video akışın ortasında kalmıyor, ekranı kaplıyor; telefon yan dönmüyor

## [0.3.0]

### Eklendi
- Uygulama Arşivi, Spotlight araması ve kilit ekranı
- Düzenleme modu: simgeleri sürükleyerek sıralama, Dock ile ızgara arasında taşıma
- Eklenti içi oyunlar: Solitaire ve Mayın Tarlası
- "Liquid glass" cam paneller ve bombeli cam görünüm
- Kabuk sayfası: uygulama mesajları özel `MessageChannel` üzerinden yalıtılır
- Reels / Shorts / TikTok'ta fare tekerleğiyle tek video ilerleme

### Değişti
- TikTok doğrudan video akışıyla açılıyor
- Geçişlerde beyaz parlama giderildi; son uygulama kartları sıçramadan büyüyüp küçülüyor
- X ana sayfasında kaydırma artık gönderiye oturmuyor

## [0.2.0]

### Eklendi
- Hareketle gezinme, döndürme, Ayarlar, widget'lar, Dock
- Kontrol merkezi, dinamik ada, "Şimdi çalıyor" kartı
- Son uygulamalar ve hızlı geçiş
- Telefonun sekmeden sekmeye geçmesi
- WhatsApp Web, Spotify ve TikTok için masaüstü kimliği ve sığdırma

## [0.1.0]

### Eklendi
- İlk sürüm: kısayolla açılan, sürüklenebilen telefon; ana ekran ve iframe uygulamaları
- Çerçeve başlıklarının kaldırılması ve mobil User-Agent
