# Güvenlik Politikası

## Desteklenen sürümler

Yalnızca `main` dalındaki en güncel sürüm güvenlik düzeltmeleri alır.

## Güvenlik açığı bildirme

Lütfen güvenlik açıklarını **herkese açık issue olarak bildirmeyin.**

GitHub'ın [özel güvenlik açığı bildirimi](https://github.com/AlehandRoa/Telefon/security/advisories/new)
özelliğini kullanın. Bildiriminizde şunlar olsun:

- Açığın açıklaması ve olası etkisi
- Yeniden üretme adımları (mümkünse küçük bir örnek sayfa)
- Etkilenen tarayıcı ve eklenti sürümü

Bildirimler en kısa sürede yanıtlanır; düzeltme yayınlandığında, isterseniz adınız teşekkürlerde belirtilir.

## Kapsam

Telefon geniş izinlerle (`<all_urls>`, `declarativeNetRequest`, `cookies`) çalıştığı için özellikle şu konular
önemlidir:

- Ağ kurallarının (çerçeve başlıklarının kaldırılması, User-Agent) telefonun iframe'leri dışına taşması
- Telefonun açık olduğu sayfanın, telefondaki sitelerin mesajlarını okuyabilmesi veya onlara komut gönderebilmesi
- iframe'den gelen verilerle (adres, renk, kapak resmi) kod çalıştırılabilmesi
- Çerez ayarlarının (`SameSite`) telefon kapandıktan sonra eski hâline dönmemesi
