# Salon Randevu

Berberler ve kuaförler için çok salonlu randevu sistemi. Her salonun kendi sayfası olur; müşteri üye olmadan, uygulama indirmeden randevu alır. Sayfalar hem telefona hem bilgisayara göre düzenlenir.

> Deneme adresi: https://berber-projesi.vercel.app
>
> İlk sürümün bütün özellikleri çalışıyor. Gerçek müşteriye açılmadan önce SMS sağlayıcısı bağlanacak ve KVKK metni uzmana onaylatılacak.

| Salon sayfası | Gün ve saat | Onay |
| --- | --- | --- |
| <img src="docs/screenshots/hizmet.png" alt="Salon sayfasının açılışı" width="260"> | <img src="docs/screenshots/saat.png" alt="Boş saatler" width="260"> | <img src="docs/screenshots/onay.png" alt="Randevu onayı" width="260"> |

Görüntülerdeki salon ve kişiler uydurmadır.

## Özellikler

**Müşteri**

- Hizmet, çalışan, gün ve saat seçerek randevu alır; isterse çalışan için "fark etmez" der
- Numarasını SMS koduyla doğrular, randevusu anında kesinleşir
- Yaklaşan randevularını görür, saatine kadar iptal eder

**Salon sahibi**

- Günlük takvimi görür (bilgisayarda her çalışana bir sütun); randevu ekler, iptal eder, "gelmedi" işaretler, saat kapatır
- Hizmet, fiyat, ekip, çalışma saati, mola ve izinleri düzenler
- Aylık randevu gelirini hizmete ve çalışana göre inceler
- Yeni randevu ve iptallerde SMS alır; isterse kapatır

**Çalışan**

- Salonun takvimini görür, hiçbir şeyi değiştiremez
- Müşteri telefonunu yalnızca kendi randevularında görür
- Yalnızca kendi randevuları için SMS alır

**Site yöneticisi**

- Salon ekler, aboneliği açıp kapatır

SMS şimdilik gerçekten gönderilmez, sunucu kaydına yazılır. Telefon istenen müşteri formlarındaki KVKK aydınlatma metni taslaktır ([uzman notları](docs/kvkk-uzman-notlari.md)). Ayrıntılı ilerleme [GOREVLER.md](GOREVLER.md) dosyasında.

## Sayfalar

| Adres | İçerik |
| --- | --- |
| `/` | Salon sahiplerine tanıtım ve denenebilir örnek randevu |
| `/[salon]` | Salonun sayfası ve randevu alma |
| `/[salon]/randevum` | Müşterinin randevusunu görmesi ve iptali |
| `/panel` | Salon sahibi ve çalışan |
| `/yonetim` | Site yöneticisi |

## Nasıl çalışıyor?

- **Çakışma:** Randevular ve kapatılan saatler aynı tabloda durur. Bir Postgres exclusion constraint, aynı çalışan için kesişen iki kaydı reddeder; aynı anda gelen isteklerden yalnızca biri kabul edilir.
- **Yetki:** Tüm tablolarda Row Level Security açıktır. Çalışan, başkasının müşterisinin telefonunu veritabanına doğrudan sorguyla da okuyamaz.
- **SMS doğrulaması:** Kod sunucuda üretilir, veritabanında yalnızca anahtarlı özeti durur. 5 dakika geçerlidir; deneme ve gönderim sayısı sınırlıdır.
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
