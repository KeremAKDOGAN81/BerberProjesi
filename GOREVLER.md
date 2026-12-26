# MVP Görev Listesi

Ürün kararları PLAN.md'de, çalışma kuralları CLAUDE.md'de. Bir seferde tek görev yapılır; bitince testler çalıştırılır, sonuç gösterilir ve sıradaki göreve geçmeden onay beklenir. Onaylanan görev `[x]` ile işaretlenir.

SMS kodu altyapısı (sahte göndericiyle) panelden önce yapılır, çünkü panele giriş de SMS koduyla yapılıyor.

**Kalın** yazılan ölçütler CLAUDE.md'deki "Mutlaka test edilecekler" listesindendir.

## Aşama 1: Randevu alma (SMS'siz deneme)

- [x] **Görev 1.** Proje kurulumu: Next.js, Tailwind, test aracı, yerel git
  - Bitti: Boş sayfa açılıyor, örnek test geçiyor.
- [x] **Görev 2.** Salon (abonelik durumu dahil), ekip, hizmet, çalışan-hizmet eşleşmesi, çalışma saati (salon varsayılanı ve çalışana özel), mola ve izin tabloları; Supabase Auth kullanıcılarına bağlı roller, RLS ve deneme verisi
  - Bitti: **Bir salon başka salonun verisini okuyamıyor**; `panel` ve `yonetim` salon adresi olamıyor.
- [x] **Görev 3.** Randevu tablosu: kapatılan saatleri de kapsayan çakışma engeli, fiyat ve süre kopyası, iptal ve gelmedi durumları; müşteri telefonu için ayrı, sıkı RLS'li tablo
  - Bitti: **Aynı anda gelen iki randevudan yalnızca biri kabul ediliyor**; randevu ile saat kapatma çakışamıyor; iptal saati boşaltıyor; çalışan başkasının müşterisinin telefonunu doğrudan sorguyla da okuyamıyor.
- [x] **Görev 4.** Boş saat hesabı: 30 dakikalık aralık, süre, hizmeti yapan çalışanlar, çalışma saati, mola, izin, 30 gün sınırı, İstanbul saati
  - Bitti: Sınır durumlarının testleri geçiyor.
- [x] **Görev 5.** Sunucuda randevu oluşturma, "fark etmez" ataması, abonelik kontrolü ve numara başına 2 aktif randevu sınırı
  - Bitti: Dolu saat, aboneliği kapalı salon ve 3. aktif randevu reddediliyor; müşteri bilgisi dışarı dönmüyor.
- [x] **Görev 6.** `/[salon]` sayfası: hizmet, çalışan, saat, ad ve telefon
  - Bitti: Telefon ekranında baştan sona randevu alınıyor.

## Aşama 2: Salon paneli

- [x] **Görev 7.** SMS modülü (sahte gönderici) ve kod üretme/doğrulama
  - Bitti: Süre, deneme ve gönderim sınırları testli.
- [x] **Görev 8.** Supabase Auth ile panele giriş (kod SMS modülünden gider); sahip, çalışan ve site yöneticisi yetkileri
  - Bitti: **Çalışanın her yazma denemesi reddediliyor.**
- [x] **Görev 9.** Günlük randevu takvimi
  - Bitti: **Çalışana başkasının müşterisinin telefonu hiç gönderilmiyor.**
- [x] **Görev 10.** Sahip: randevu ekleme, iptal, "gelmedi" işaretleme, saat kapatma
  - Bitti: Değişiklikler boş saatlere yansıyor.
- [x] **Görev 11.** Sahip: hizmet, fiyat ve süre ayarları
  - Bitti: Fiyat değişince eski randevular aynı kalıyor.
- [x] **Görev 12.** Sahip: ekip, çalışanın yaptığı hizmetler, çalışma saati (salon ve çalışana özel), mola ve izin ayarları
  - Bitti: Boş saatler ayarlara uyuyor.
- [x] **Görev 13.** Randevu geliri: aylık toplam, hizmet ve çalışan filtresi, uyarı notu
  - Bitti: **İptal edilen ve gelinmeyen randevular sayılmıyor.**
- [x] **Görev 14.** `/yonetim`: salon ekleme, abonelik açma/kapatma
  - Bitti: Yalnızca site yöneticisi girebiliyor; kapatılan salon yeni randevu almıyor, eski kayıtları duruyor.

## Aşama 3: SMS, iptal ve bildirim

- [x] **Görev 15.** Randevu alırken SMS doğrulaması
  - Bitti: Doğrulanmamış numarayla randevu alınamıyor.
- [x] **Görev 16.** `/[salon]/randevum`: randevuyu görme ve iptal
  - Bitti: Müşteri yalnızca kendi randevusunu görüp iptal edebiliyor.
- [x] **Görev 17.** Yeni randevu ve iptal bildirimleri, sahip için SMS ayarı
  - Bitti: Çalışana yalnızca kendi randevularının bildirimi gidiyor.

## Aşama 4: Bitirme

- [x] **Görev 18.** `/` tanıtım sayfası, KVKK metni taslağı ve metnin randevu formunda gösterilmesi
  - Bitti: Taslak uzman kontrolüne hazır; formda metne ulaşılıyor.
- [x] **Görev 19.** Güvenlik kontrolü, tüm testler, GitHub ve Vercel
  - Bitti: Deneme adresi çalışıyor; sahte SMS kodları ekranda ya da API yanıtında görünmüyor.

## Aşama 5: İlk salondan önce

- [x] **Görev 20.** Takvimde boş saate dokunup randevu eklemek
  - Bitti: Form çalışan, gün ve saatle dolu açılıyor; telefonda boş saatler çalışan çalışan görünüyor.
- [x] **Görev 21.** Randevuyu başka saate ya da çalışana taşımak
  - Bitti: İptal edip yeniden yazmadan taşınıyor; dolu saate taşınamıyor; müşteriye "iptal" değil yeni saat haber veriliyor.
- [x] **Görev 22.** Salon sayfasında telefon, adres, yol tarifi ve Instagram; sahip panelden düzenler
  - Bitti: Aboneliği kapalı salonun sayfasında da telefon görünüyor.
- [x] **Görev 23.** Paylaşılan bağlantının görseli, sekme ikonu ve cama asılacak QR kodlu afiş
  - Bitti: Bağlantı görselle açılıyor; afiş panelden yazdırılıyor ve QR kod salonun sayfasını açıyor.
- [x] **Görev 24.** "Bugün gelemiyorum": izin verilince çakışan randevuların listesi ve oradan iptali
  - Bitti: Hangi randevuların durduğu görülüyor ve aynı ekrandan iptal ediliyor.
- [x] **Görev 25.** Son dakika sınırı: müşteri en geç ne kadar önce randevu alabilir, sahip seçer
  - Bitti: Sınırın altındaki saat müşteriye gösterilmiyor ve sunucu da reddediyor; sahip yine ekleyebiliyor.
- [x] **Görev 26.** Müşteriye SMS: randevu alınınca onay, bir gün önce akşam hatırlatma; site yöneticisi salon salon açıp kapatır
  - Bitti: Aynı randevu için iki kez hatırlatma gitmiyor; iptal edilen randevuya hatırlatma gitmiyor; müşteri numaralarını veritabanından yalnızca sunucu alabiliyor.
- [x] **Görev 27.** Müşteri geçmişi: takvimdeki randevuda müşterinin kaç kez geldiği, en son ne yaptırdığı ve kaç kez gelmediği
  - Bitti: Yalnızca salon sahibi görüyor; başka salonun kaydı karışmıyor; KVKK metni güncel.
- [x] **Görev 28.** Müşterinin aynı randevuyu tek dokunuşla yeniden alması
  - Bitti: Hizmet ve çalışan seçili geliyor, müşteri yalnızca saat seçiyor; kaldırılmış hizmet ya da ayrılmış çalışan sorun çıkarmıyor.
- [x] **Görev 29.** Abonelik bitiş tarihi: site yöneticisi tarih yazar
  - Bitti: Tarihi geçen salon kendiliğinden yeni randevu almıyor; sahip bitmeden önce panelde uyarı görüyor.
- [x] **Görev 30.** Hata ekranı ve hata haberi
  - Bitti: Hata olunca anlaşılır bir ekran çıkıyor; site yöneticisi hatayı `/yonetim` sayfasında görüyor; kayıtta müşteri bilgisi yok.

## Aşama 6: İnceleme sonrası

- [x] **Görev 31.** Müşteri arama: sahip ad ya da numarayla müşteriyi ve randevularını bulur
  - Bitti: Arama sonucundan arama, taşıma, iptal ve yeni randevu yapılıyor; çalışan ve başka salon arayamıyor; ad ve numara sayfa adresine yazılmıyor.
- [x] **Görev 32.** SMS sayacı ve günlük üst sınır
  - Bitti: Site yöneticisi hangi salonun ayda kaç SMS harcadığını görüyor; sınır dolunca SMS gitmiyor, panele giriş kodu yine gidiyor.
- [x] **Görev 33.** Müşteri isteyince bilgilerini silmek
  - Bitti: Ad ve numara siliniyor, gelir toplamı değişmiyor; gelecek randevusu olan müşteri silinemiyor; çalışan silemiyor.
- [x] **Görev 34.** Küçük düzeltmeler: site haritası, ekran okuyucu etiketleri, aboneliği kapalı salonda "Randevu ekle" düğmesi, ortak internet adresinde kod sınırı
  - Bitti: Erişilebilirlik taramasında panel sayfaları temiz; numarasını doğrulayan müşteriler ortak adresin sınırını doldurmuyor.

## Notlar

- **Görev 2'den önce:** Bilgisayarda Docker yok, bu yüzden Supabase yerelde çalışmaz. Öneri: kullanıcı yalnızca geliştirme için ücretsiz bir Supabase projesi açar ve anahtarları `.env.local` dosyasına kendisi yazar. Anahtarlar sohbete yazılmaz.
- **Gerçek müşteriye açılmadan önce:** Gerçek SMS sağlayıcısı seçilip SMS modülüne ayrı bir iş olarak eklenir; KVKK metni uzmana onaylatılır.
- **Hatırlatma SMS'i için:** Vercel'de `CRON_SECRET` ayarı olmalı; yoksa hatırlatma gitmez. Zamanlama `vercel.json` içindedir ve UTC'dir. SMS sağlayıcısı bağlanırken onay ve hatırlatma için kod (OTP) paketi değil, normal SMS paketi gerekir.
- **Afiş bastırmadan önce:** Alan adı kesinleşmeli. QR kod o günkü site adresini açar; adres değişirse eski afişler çalışmaz.
- **Satıştan önce:** Vercel'in ücretli planına geçilir; ücretsiz plan ticari kullanıma kapalı.
