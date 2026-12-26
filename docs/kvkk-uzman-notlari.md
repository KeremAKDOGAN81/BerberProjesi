# KVKK aydınlatma metni: uzman kontrolü için notlar

Durum: metin **taslaktır** ve bir hukukçu tarafından onaylanmamıştır. Gerçek müşteriye açılmadan önce kontrol edilmelidir.

Metnin kendisi `src/components/privacy.tsx` dosyasındadır. Müşteriye, telefonunu yazdığı iki formda gösterilir: randevu alma ve "Randevum". Köşeli parantezler henüz belli olmayan yerlerdir.

## Sistem gerçekte ne saklıyor?

| Veri | Nerede | Kim görür | Süre |
| --- | --- | --- | --- |
| Müşterinin adı, hizmet, çalışan, saat, durum | Randevu tablosu | Salon sahibi ve salonun bütün çalışanları | Şu anda süresiz |
| Randevunun fiyatı | Randevu tablosu | Yalnızca salon sahibi | Şu anda süresiz |
| Müşterinin cep numarası | Ayrı tablo | Salon sahibi ve randevunun çalışanı | Şu anda süresiz |
| SMS kodu (şifrelenmiş özet), numara, internet adresinin şifrelenmiş özeti | Kod tablosu | Hiçbir kullanıcı | Bir günü geçenler, sonraki kod istenince silinir |
| Numara doğrulama çerezi | Müşterinin tarayıcısı | Yalnızca sunucu okur | 15 dakika |
| Son seçilen hizmet ve çalışan (ad ve numara yok) | Müşterinin kendi tarayıcısı | O cihazı kullanan | Müşteri tarayıcı verisini silene kadar |
| Salon çalışanının adı ve cep numarası | Ekip ve giriş tabloları | Adı salon ekibi görür; numarayı salon sahibi ve site yöneticisi | Hesap durdukça |

Sunucu hataları: hatanın türü, hangi sayfada olduğu ve sayısı kaydedilir, 30 gün sonra silinir. Kayda ad, numara ya da ziyaretçinin gönderdiği bilgi yazılmaz.

SMS sayacı: hangi gün, hangi salon için, ne sebeple kaç SMS gittiği sayılır. Numara, ad ya da mesaj metni bu sayaçta tutulmaz.

Silme: müşteri isterse salon sahibi panelden onun adını ve numarasını o salonun bütün kayıtlarından siler. Yerine "Silinmiş müşteri" yazılır ve silme zamanı saklanır; randevunun günü, hizmeti, çalışanı, fiyatı ve durumu durur. Gelecek randevusu olan müşteri silinemez. Başka salonlardaki kayıtlar etkilenmez.

Müşteri geçmişi: salon sahibi takvimde, aynı numaranın o salondaki eski randevularından çıkarılan kısa bir özet görür (kaç kez geldi, en son ne yaptırdı, kaç kez gelmedi). Ad ya da numarayla arama yapınca gelecek randevularını ve iptal edilenler dahil son beş randevusunu da görür. Bu özet ayrıca saklanmaz; çalışanlar ve başka salonlar göremez. Sistem bu bilgiye göre kendiliğinden bir şey yapmaz, kimsenin randevusunu engellemez.

SMS bildirimleri: çalışana ve isteyen salon sahibine giden mesajda müşterinin adı, hizmet ve saat yazar; müşterinin numarası yazmaz. Müşteriye randevusu alınınca onay, bir gün önce akşam hatırlatma, salon iptal ederse haber gider; bu mesajlarda salonun adı, randevunun günü ve saati ile iptal sayfasının adresi yazar, müşterinin adı ve hizmet yazmaz.

Veritabanı Supabase üzerinde, AWS'nin Frankfurt (Almanya) bölgesindedir. Site Vercel'de yayınlanacaktır. SMS sağlayıcısı henüz seçilmedi.

## Uzmana sorulacaklar

1. Veri sorumlusunun salon, sitenin veri işleyen olması doğru mu? Salonla yazılı veri işleme sözleşmesi nasıl olmalı?
2. Verinin Almanya'daki sunucuda tutulması ve Vercel kullanılması Kanun'un 9. maddesine göre neye dayanmalı (standart sözleşme gibi) ve Kurum'a bildirim gerekir mi?
3. Seçilen hukuki sebepler (sözleşmenin kurulması ya da ifası, meşru menfaat) doğru mu? Açık rıza gereken bir işlem var mı?
   Salon sahibine gösterilen müşteri geçmişi özeti (özellikle gelmediği randevu sayısı) için meşru menfaat yeterli mi?
   Son seçilen hizmet ve çalışanın müşterinin tarayıcısında hatırlanması için çerez rızası gerekir mi?
4. Randevu kayıtları ne kadar saklanmalı? Sistemde şu anda kendiliğinden silme yok, yalnızca istek üzerine silme var; süre belli olunca eklenmeli.
5. Salon, müşteriyi telefonla ya da yüz yüze kaydederse aydınlatma nasıl yapılmalı?
6. Onay, hatırlatma, iptal ve doğrulama SMS'leri ticari ileti sayılır mı, İYS kaydı gerekir mi?
7. Salonların VERBİS'e kayıt yükümlülüğü var mı?
8. Panel kullanan salon sahibi ve çalışanlar için ayrı bir metin gerekir mi?
9. Yukarıda anlatılan silme yeterli mi? Ad ve numara silinirken gelir kaydı (gün, hizmet, çalışan, fiyat) kalabilir mi? Salon talebi ne kadar sürede yerine getirmeli?
