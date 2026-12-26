# Salon Randevu Sitesi: İlk Sürüm (MVP) Planı

Durum: tasarım kullanıcı tarafından konuşulup netleştirildi (23 Aralık 2026). "(Öneri)" ile işaretli maddeler kesin karar değildir, değiştirilebilir.

## Amaç ve kapsam

Düzce'deki berber ve kadın kuaförlerine aylık abonelikle satılacak, tek ortak bir randevu sistemi. Her salonun kendi sayfası olur; salonlar arasındaki fark yalnızca ayarlardadır.

- **İlk sürümde yok:** mobil uygulama, online ödeme, salon arama rehberi, kasa ve stok takibi.
- **Başarısızlık sayılır:** aynı saate iki randevu düşmesi ya da salonun kullanmayı bırakıp deftere dönmesi.

## Sayfalar (öneri)

| Adres | İçerik |
| --- | --- |
| `/` | Salon sahiplerine ürün tanıtımı |
| `/[salon]` | Salon sayfası ve randevu alma |
| `/[salon]/randevum` | Müşterinin randevusunu görmesi ve iptali |
| `/panel` | Salon sahibi ve çalışan girişi |
| `/yonetim` | Site yöneticisi: salon ekleme, abonelik açma/kapatma, SMS sayısı ve sınırı, hatalar |

`panel` ve `yonetim` gibi sitenin kendi adresleri salon adresi olarak alınamaz.

## Müşteri (üyelik ve uygulama yok)

1. Salonun sayfasını açar.
2. Hizmeti seçer (ör. saç + sakal).
3. Çalışanı seçer ya da "fark etmez" der.
4. Boş gün ve saatlerden birini seçer.
5. Adını ve cep numarasını yazar, SMS kodunu girer. Randevu **anında kesinleşir**; salon onayı beklenmez.

Müşteri aynı cihazdan yeniden gelirse "Geçen seferki gibi" düğmesi hizmeti ve çalışanı seçili getirir; yalnızca saat seçmesi kalır.

İptal: "Randevum" bölümüne numarasını ve yeni SMS kodunu girer. Randevu saatine kadar istediği zaman iptal edebilir; saat yeniden boşa çıkar.

Salon sayfasında salonun telefonu, adresi (yol tarifiyle) ve Instagram hesabı da görünür; sahip bunları panelden yazar. Aboneliği kapalı salonun sayfasında da dururlar. Paylaşılan bağlantı salonun adını taşıyan bir görselle açılır; sahip, sayfasını açan QR kodlu A4 afişi panelden yazdırır.

## Yetkiler

| İş | Salon sahibi | Çalışan |
| --- | --- | --- |
| Salonun tüm randevu saatlerini görme | Evet | Evet |
| Kendi randevusunda müşterinin telefonunu görme | Evet | Evet |
| Başkasının randevusunda müşterinin telefonunu görme | Evet | Hayır |
| Müşterinin o salondaki geçmişini görme (kaç kez geldi, en son ne yaptırdı, kaç kez gelmedi) | Evet | Hayır |
| Müşteriyi ad ya da numarayla arama | Evet | Hayır |
| Randevu ekleme, taşıma, iptal, saat kapatma | Evet | Hayır |
| Müşteri isteyince adını ve numarasını silme | Evet | Hayır |
| Salon bilgileri, ekip, hizmet, süre, fiyat, saat, mola düzenleme | Evet | Hayır |
| Randevu geliri istatistikleri | Evet | Hayır |

- Herkes kendi hesabıyla girer. Cep numarası + SMS kodu ile giriş (öneri).
- Panel girişinde (sahip, çalışan, site yöneticisi) Supabase Auth, müşteri doğrulamasında kendi SMS kodumuz kullanılır.
- Site yöneticisi de aynı yöntemle girer; yetkisi veritabanında elle verilir, siteden alınamaz.
- Çalışan hiçbir şeyi değiştiremez.
- Site yöneticisi salon ekler, aboneliği açıp kapatır, son gününü yazar. Ödeme başta elden ya da havaleyle alınır.

## Bildirimler

- Yeni randevuda ve iptalde bildirim gider.
- Çalışan yalnızca **kendisine alınan** randevular ve onların iptalleri için bildirim alır.
- Sahip randevuyu başka saate ya da çalışana taşırsa müşteriye ve ilgili çalışanlara yeni hâli gider. Fiyat ve süre değişmez.
- Müşteriye randevusu alınınca onay SMS'i gider; randevuyu sahip eklerse de, numara yazılmışsa gider.
- Müşteriye bir gün önce akşam (18.00-20.00 arası) hatırlatma SMS'i gider. Randevuyu aynı gün alan kişiye gitmez, çünkü onayı yeni almıştır.
- Onay ve hatırlatma SMS'ini site yöneticisi salon salon açıp kapatır (SMS masrafını o öder).
- Salon sahibine giden SMS ayarlardan açılıp kapatılabilir (öneri, SMS masrafını azaltmak için).

## Randevu geliri

- Yalnızca salon sahibi görür. Aylık toplam ve hizmete göre (sakal, saç + sakal gibi) filtrelenir. Çalışana göre filtre (öneri).
- Randevu alındığı andaki fiyatla hesaplanır; sonradan değişen fiyat eski kayıtları etkilemez.
- İptal edilen ve gelinmeyen randevular sayılmaz.
- Başlık "Randevu geliri" olur ve altında şu not durur: "Bu tutar kesin geliri belirtmez; yalnızca randevuyla gelen müşterilerden elde edilen kazancı gösterir."

## Kurallar

- **Çakışma yok:** aynı çalışana üst üste binen iki randevuyu veritabanı reddeder.
- **Salonlar ayrı:** bir salon başka salonun verisini göremez.
- **Kapatılan saatler:** aynı çakışma engeline girer; kapalı saate randevu, dolu saate kapatma düşemez.
- **İzin ve tatil:** izin verilince o güne alınmış randevular silinmez; sahip bunları listede görür, taşır ya da iptal eder. Bütün gün izin, takvimdeki "Saat kapat" sayfasından da verilir.
- **Boş saatler:** hizmet süresi, çalışma saati, izin ve molalara göre hesaplanır; 30 dakikada bir gösterilir.
- **Son dakika sınırı:** müşterinin en geç ne kadar önce randevu alabileceğini sahip seçer (sınır yok, 30 dakika, 1, 2, 3 saat ya da 1 gün). Sahibin kendisi her saate ekleyebilir.
- **Çalışma saatleri:** varsayılan salonun saatleridir; çalışana özel saat tanımlanabilir.
- **Hizmet ve çalışan:** hangi çalışanın hangi hizmeti yaptığını sahip seçer. Müşteri yalnızca o hizmeti yapan çalışanları görür.
- **Aktif randevu sınırı:** bir numara aynı salonda en fazla 2 aktif (saati geçmemiş, iptal edilmemiş) randevu tutabilir.
- **SMS kötüye kullanımı:** numara ve internet adresi başına kod sayısı sınırlanır. Adres sınırında yalnızca girilmeyen kodlar sayılır, çünkü mobil hatta çok kişi aynı adresi paylaşabilir; kodun süresi ve deneme hakkı da sınırlıdır.
- **Günlük SMS sınırı:** bütün sitenin bir günde gönderebileceği SMS sayısını site yöneticisi yazar (başta 300). Sınır dolunca o gün SMS gitmez, panele giriş kodu yine gider. Müşteri kodları sınırın en çok yarısını kullanır. Site yöneticisi hangi salonun ayda kaç SMS harcadığını görür.
- **Abonelik süresi:** site yöneticisi son günü yazar (boşsa süresizdir). Son gün geçince salon kendiliğinden yeni randevu almaz; sahip son 7 gün panelde uyarı görür.
- **Google:** aboneliği açık ve adresi yazılı salonların sayfaları site haritasıyla Google'a bildirilir.
- **Abonelik kapanırsa:** sayfa yeni randevu almaz, eski kayıtlar silinmez.
- **Hata haberi:** sunucuda bir hata olunca site yöneticisi bunu `/yonetim/hatalar` sayfasında görür; liste boşken gelen ilk hatada bir SMS alır. Kayda müşteri bilgisi yazılmaz.
- **Müşteri bilgisini silme:** müşteri isterse sahip onun adını ve numarasını siler. Randevunun günü, hizmeti ve fiyatı kimin olduğu belli olmadan durur; gelir değişmez. Gelecek randevusu varken silinemez. Eski kayıtlar kendiliğinden silinmez; süresine uzmanla karar verilir.
- **Kişisel veri:** KVKK aydınlatma metni gerekir (uzmana kontrol ettirilecek) ve telefonun istendiği formda gösterilir. Verinin yurt dışındaki sunucuda tutulması da uzmana sorulur.
- **Öneri:** randevu en fazla 30 gün ileriye alınır; "fark etmez" seçilirse o hizmeti yapan ve o saatte boş olan bir çalışan atanır.

## Araçlar (öneri)

Next.js + Tailwind, Supabase (Postgres), Vercel, Türkiye'deki ücretli bir SMS sağlayıcısı (Netgsm, İleti Merkezi, Verimor gibi).

## Aşamalar

1. Randevu alma: hizmet, çalışan, saat (SMS'siz deneme).
2. Salon paneli ve randevu geliri istatistikleri.
3. SMS doğrulama, müşterinin siteden iptali ve bildirimler.
4. MVP'yi bitir, projeyi GitHub'a koy.
5. Düzce'de salonlarla konuş: bir salonda ücretsiz deneme, sonra ücretli satış.

## Açık konular

- Aylık ücret ve SMS masrafının ücrete dahil olup olmadığı
- SMS sağlayıcısı seçimi
- Site adı ve alan adı
- Satıştan önce Vercel'in ücretli planına geçiş (ücretsiz plan ticari kullanıma kapalı)
