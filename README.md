# Salon Randevu

Berberler ve kuaförler için çok salonlu randevu sistemi. Her salonun kendi sayfası olur; müşteri üye olmadan, uygulama indirmeden telefonundan randevu alır.

> İlk sürümün bütün özellikleri çalışıyor. Gerçek müşteriye açılmadan önce SMS sağlayıcısı bağlanacak ve KVKK metni uzmana onaylatılacak.

| Salon sayfası | Gün ve saat | Onay |
| --- | --- | --- |
| ![Salon sayfasının açılışı](docs/screenshots/hizmet.png) | ![Boş saatler](docs/screenshots/saat.png) | ![Randevu onayı](docs/screenshots/onay.png) |

Görüntülerdeki salon ve kişiler uydurmadır.

## Özellikler

- Hizmet, çalışan, gün ve saat seçerek randevu alma; isteyen "fark etmez" diyebilir
- Çalışma saati, mola, izin ve hizmet süresine göre boş saat hesabı
- Aynı çalışana üst üste randevu yazılmasını veritabanı düzeyinde engelleme
- Salonların verilerini birbirinden ayıran erişim kuralları
- Salon sahibi, çalışan ve site yöneticisi için telefon numarasıyla panele giriş
- Panelde günlük randevu takvimi; sahip için randevu ekleme, iptal, "gelmedi" işaretleme ve saat kapatma
- Sahip için ayarlar: hizmet ve fiyatlar, ekip, çalışma saatleri, mola ve izinler
- Aylık randevu geliri, hizmete ve çalışana göre
- Site yöneticisi için salon ekleme, abonelik açma ve kapatma
- Müşterinin, numarasını doğrulayıp yaklaşan randevularını görmesi ve iptal etmesi
- Yeni randevu ve iptallerde ilgili çalışana, isterse salon sahibine SMS bildirimi
- Randevu alırken, iptal ederken ve panele girerken tek kullanımlık SMS kodu (şimdilik gerçek SMS göndermez)
- Salon sahipleri için, randevu almanın sayfada denenebildiği tanıtım sayfası
- Telefon istenen formlarda KVKK aydınlatma metni (taslak; [uzman notları](docs/kvkk-uzman-notlari.md))

Ayrıntılı ilerleme [GOREVLER.md](GOREVLER.md) dosyasında.

## Nasıl çalışıyor?

- **Çakışma:** Randevular ve kapatılan saatler aynı tabloda durur. Bir Postgres exclusion constraint, aynı çalışan için kesişen iki kaydı reddeder; aynı anda gelen isteklerden yalnızca biri kabul edilir.
- **Yetki:** Tüm tablolarda Row Level Security açıktır. Çalışan, başkasının müşterisinin telefonunu veritabanına doğrudan sorguyla da okuyamaz.
- **Gizlilik:** Boş saat sorgusu yalnızca saatleri döndürür, müşteri bilgisi içermez.
- **Zaman:** Randevular UTC saklanır, Europe/Istanbul saatiyle gösterilir.

## Teknolojiler

Next.js (App Router), TypeScript, Tailwind CSS, Supabase (Postgres), Vitest

## Kurulum

Node.js 24 ve bir Supabase projesi gerekir. Testler ve deneme verisi veritabanına yazdığı için gerçek verinin bulunmadığı, yalnızca geliştirmeye ayrılmış bir proje kullanın.

1. Projeyi indirip paketleri kurun:

   ```bash
   git clone https://github.com/KeremAKDOGAN81/BerberProjesi.git
   cd BerberProjesi
   npm install
   ```

2. Ana dizinde `.env.local` dosyası oluşturun. Bu dosya git'e girmez:

   ```bash
   NEXT_PUBLIC_SUPABASE_URL=https://PROJE.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   SUPABASE_SECRET_KEY=sb_secret_...
   DATABASE_URL="postgresql://..."   # Session pooler adresi
   ```

3. Tabloları ve deneme verisini yükleyin:

   ```bash
   npm run db:push -- --include-seed
   ```

4. Siteyi başlatın ve http://localhost:3000/deneme-berber adresini açın:

   ```bash
   npm run dev
   ```

5. Panele girmek için bir numaraya yetki verin, sonra http://localhost:3000/panel adresini açın. Aşağıdaki kimlik, deneme verisindeki salon sahibinindir:

   ```bash
   npm run login:add -- 05000000011 --staff a0000000-0000-4000-8000-000000000011
   ```

Geliştirme sırasında SMS gönderilmez; mesajlar sunucunun terminaline yazılır.

## Yayına alma

Vercel'de GitHub deposundan yeni bir proje açın ve şu ortam değişkenlerini girin. `DATABASE_URL` yalnızca bilgisayarınızda gerekir, Vercel'e eklemeyin.

| Değişken | Değer |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | `.env.local` dosyasındakiyle aynı |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `.env.local` dosyasındakiyle aynı |
| `SUPABASE_SECRET_KEY` | `.env.local` dosyasındakiyle aynı; gizli değer olarak işaretleyin |
| `SMS_PROVIDER` | `fake` (mesajlar yalnızca Vercel'in sunucu kaydına yazılır) |
| `CONTACT_PHONE` | İsteğe bağlı; tanıtım sayfasında "Bizi arayın" düğmesini açar |

Sunucu, veritabanına yakın olması için [vercel.json](vercel.json) ile Frankfurt'ta çalışır.

Gerçek müşteriye açmadan önce:

- `src/lib/sms.ts` içine gerçek SMS sağlayıcısını ekleyin. `fake` ile kimseye kod ulaşmaz.
- KVKK metnini uzmana onaylatın: [uzman notları](docs/kvkk-uzman-notlari.md).
- Deneme verisi bulunmayan ayrı bir Supabase projesi açın ve orada e-posta ile üye olmayı kapatın.
- Vercel'in ücretli planına geçin; ücretsiz plan ticari kullanıma kapalıdır.

## Komutlar

| Komut | İşlevi |
| --- | --- |
| `npm run dev` | Geliştirme sunucusunu başlatır |
| `npm test` | Tüm testleri çalıştırır (`.env.local` içindeki veritabanını kullanır) |
| `npm run typecheck` | Tip kontrolü yapar |
| `npm run lint` | Kod kurallarını denetler |
| `npm run build` | Üretim sürümünü derler |
| `npm run login:add` | Bir numaraya panel yetkisi verir (`--staff <kimlik>` ya da `--admin`) |
| `npm run db:push` | Yeni tablo değişikliklerini veritabanına uygular |
