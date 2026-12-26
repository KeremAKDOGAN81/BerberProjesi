# Salon Randevu Sitesi

Berber ve kuaförler için çok salonlu randevu sistemi. Ürün kararları @PLAN.md, görev sırası ve ilerleme @GOREVLER.md dosyasında.

## Çalışma şekli

- Kullanıcıyla Türkçe konuş. Arayüz metinleri Türkçe, kod ve değişken adları İngilizce.
- Tasarım kararları PLAN.md'de verildi; baştan sorma. Orada olmayan ya da "(Öneri)" yazan bir şey işi değiştiriyorsa sor.
- GOREVLER.md'deki sırayla, bir seferde tek görev yap. Bitince testleri çalıştır, sonucu göster ve sıradaki göreve geçmeden onay bekle. Onaylanan görevi `[x]` ile işaretle.
- PLAN.md'deki "İlk sürümde yok" listesinden hiçbir şey ekleme.

## Teknoloji

Next.js (App Router, TypeScript), Tailwind, Supabase (Postgres), Vercel.

## Değişmez kurallar

- Çakışan randevuyu veritabanı engeller (Postgres exclusion constraint). Yalnızca arayüz ya da uygulama kodundaki kontrole güvenme. İptal edilen randevu saati boşaltır. Kapatılan saatler de aynı kısıta girer.
- Her salon verisi bir salona bağlıdır ve tüm tablolarda Row Level Security açıktır.
- Çalışan hesabı hiçbir şeyi değiştiremez. Bunu veritabanı ve sunucu reddeder; düğmeyi gizlemek yetmez.
- Çalışan, başkasının randevusundaki müşteri telefonunu görmez. RLS satır bazlıdır, sütun gizlemez; telefonu sunucudan hiç gönderme. Çalışan tarayıcıdan Supabase'e doğrudan sorgu atabilir; bu yüzden telefonu randevu tablosunda değil, ayrı ve daha sıkı RLS'li bir tabloda tut.
- Herkese açık sayfa yalnızca boş saatleri alır; müşteri adı ya da telefonu asla dönmez.
- Aboneliği kapalı salona yeni randevu yazılamaz; bunu sunucu reddeder.
- Fiyat ve süre randevu kaydına kopyalanır.
- Zamanlar UTC saklanır, Europe/Istanbul saatiyle gösterilir.
- Panel girişi Supabase Auth ile, müşteri doğrulaması kendi SMS kodumuzla yapılır.
- SMS kodu sunucuda üretilir ve doğrulanır; süresi, deneme ve gönderim sayısı sınırlıdır.
- SMS gönderimi tek bir modülün arkasındadır. Geliştirmede sahte gönderici kullan, gerçek SMS atma. Sahte kodu ekranda ya da API yanıtında gösterme, yalnızca sunucu kaydına yaz.
- Gizli anahtarlar `.env.local` içindedir; commit edilmez, tarayıcıya gönderilmez. Supabase secret/service role anahtarı yalnızca sunucuda kullanılır.

## Mutlaka test edilecekler

- Aynı saate aynı anda gelen iki randevudan yalnızca biri kabul edilir; randevu ile saat kapatma çakışırsa da öyle.
- Bir salon başka salonun verisini okuyamaz.
- Çalışan yazma işlemi yapamaz ve başkasının müşterisinin telefonunu alamaz; Supabase'e doğrudan sorguyla da denenir.
- Randevu geliri iptal ve gelinmeyen randevuları saymaz.

## Tasarım

Önce telefon ekranı. Sade ve güven veren: bol boşluk, tek vurgu rengi, büyük düğmeler. Uydurma yorum, puan ya da müşteri sayısı koyma.

Arayüz işlerinde design-taste-frontend skill'ini kullan; çelişirse bu dosyadaki kurallar geçerlidir.
