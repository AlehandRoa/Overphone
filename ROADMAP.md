# Yol Haritası

Bu belge Telefon'un nereden geldiğini ve nereye gittiğini gösterir. Öneriniz varsa bir
[issue](https://github.com/AlehandRoa/Telefon/issues/new/choose) açın.

Durum: ✅ tamamlandı · 🚧 sürüyor · 📋 planlandı · 💡 fikir aşamasında

## v0.1 – Temel ✅
- ✅ Manifest V3 iskeleti, `Alt+Shift+P` ile aç/kapat
- ✅ Sürüklenebilen telefon, konumun hatırlanması
- ✅ Ana ekran ve uygulama ızgarası, uygulamaların iframe içinde açılması
- ✅ `declarativeNetRequest` ile çerçeve başlıklarının kaldırılması ve mobil User-Agent
- ✅ Instagram ve YouTube girişlerinin iframe içinde çalışması

## v0.2 – Telefon deneyimi ✅
- ✅ Hareketle gezinme (alt çizgi, kenardan geri), dikey / yatay döndürme
- ✅ Ayarlar: duvar kağıdı, widget'lar (saat, takvim, pil, not), telefon boyutu
- ✅ Dock, squircle simgeler, güç tuşu ve küçük balon
- ✅ Telefonun sekmeden sekmeye geçmesi
- ✅ Masaüstü siteleri telefona sığdırma (WhatsApp Web, Spotify, TikTok)
- ✅ Kontrol merkezi, dinamik ada ve "Şimdi çalıyor" kartı
- ✅ Son uygulamalar ve uygulamalar arası hızlı geçiş

## v0.3 – Cilalama ✅
- ✅ Uygulama Arşivi, Spotlight araması, kilit ekranı
- ✅ Düzenleme modu: sürükleyerek sıralama, Dock ↔ ızgara taşıma
- ✅ Eklenti içi oyunlar: Solitaire, Mayın Tarlası
- ✅ "Liquid glass" cam paneller ve bombeli cam görünüm
- ✅ Kabuk sayfası (`shell.html`) ile uygulama mesajlarının yalıtılması
- ✅ Akıcılık iyileştirmeleri (kare başına olay işleme, transform tabanlı animasyonlar)
- ✅ Reels / Shorts / TikTok'ta tekerlekle tek video ilerleme

## v0.4 – Her yerde üstte 🚧
- 🚧 Document Picture-in-Picture ile YouTube **tam ekran** videonun üstünde çalışma
- 📋 PiP kullanılamadığında yedek yöntem: telefonu `document.fullscreenElement` içine taşıma
- 📋 Cam görünümde site gizleme davranışının ince ayarı

## v0.5 – Kişiselleştirme 📋
- 📋 Uygulama listesini `apps.js`'i düzenlemeden, Ayarlar içinden yönetme (ekle / kaldır / sırala)
- 📋 Arayüz sesleri (kilit, dokunma) – isteğe bağlı
- 📋 Ayarları dışa / içe aktarma
- 📋 Açık / koyu tema ve vurgu rengi seçimi

## v1.0 – Yayın 📋
- 📋 Eklenti simgeleri ve mağaza görselleri
- 📋 İngilizce arayüz (`_locales`, `chrome.i18n`)
- 📋 Gizlilik politikası sayfası
- 📋 Chrome Web Store ve Microsoft Edge Add-ons yayını
- 📋 Otomatik paketleme (GitHub Actions ile `.zip` sürüm dosyası)

## Fikirler 💡
- 💡 Bildirim merkezi (sekmelerdeki okunmamış sayılar)
- 💡 Daha fazla eklenti içi oyun ve araç (hesap makinesi, notlar, kronometre)
- 💡 Firefox desteğinin araştırılması
- 💡 Birden çok telefon "profili" (iş / kişisel uygulama setleri)
