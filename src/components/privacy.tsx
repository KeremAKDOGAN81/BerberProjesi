/** Sits under every customer form that asks for a phone number. */
export function PrivacyNote({ salonName }: { salonName: string }) {
  return (
    <details className="unfold group mt-6">
      <summary className="cursor-pointer list-none text-muted [&::-webkit-details-marker]:hidden">
        Bilgileriniz yalnızca randevunuz için kullanılır.{" "}
        <span className="inline-block py-2 font-semibold text-accent underline underline-offset-4">
          Aydınlatma metnini <span className="group-open:hidden">oku</span>
          <span className="hidden group-open:inline">kapat</span>
        </span>
      </summary>
      <div className="mt-2 border-t-2 border-foreground pt-5">
        <PrivacyText salonName={salonName} />
      </div>
    </details>
  );
}

/**
 * DRAFT, waiting for a lawyer: see docs/kvkk-uzman-notlari.md. Square brackets
 * mark what is still open. Keep it in step with what the site really stores.
 */
export function PrivacyText({ salonName }: { salonName: string }) {
  const heading = "mt-6 mb-1 font-bold";
  return (
    <div className="[&_li]:mt-1 [&_ul]:list-disc [&_ul]:pl-5">
      <p className="font-display text-xl">Aydınlatma metni</p>
      <p className="mt-2 text-muted">
        Taslak: Bu metin henüz uzman kontrolünden geçmedi.
      </p>
      <p className="mt-4">
        6698 sayılı Kişisel Verilerin Korunması Kanunu uyarınca kişisel
        verilerinizin veri sorumlusu {salonName} salonudur. [Salonun tam unvanı,
        adresi ve iletişim bilgisi] Bu site, verileri salon adına işler.
      </p>

      <h3 className={heading}>Hangi bilgiler, ne için?</h3>
      <ul>
        <li>
          Adınız, cep numaranız ve randevunuz (hizmet, çalışan, tarih, saat,
          fiyat ve durumu): randevuyu oluşturmak, yönetmek, iptal etmek, size
          haber vermek ve randevunuzu hatırlatmak için.
        </li>
        <li>
          Bu salondaki önceki randevularınız ve bunların özeti (kaç kez
          geldiğiniz, en son yaptırdığınız hizmet ve gelmediğiniz randevu
          sayısı): salon sahibinin size daha iyi hizmet vermesi ve boş kalan
          randevuları azaltması için.
        </li>
        <li>
          Cep numaranız ve SMS kodu: numaranın size ait olduğunu doğrulamak
          için.
        </li>
        <li>
          İnternet adresinizin geri çevrilemeyecek biçimde şifrelenmiş özeti:
          çok sayıda SMS istenmesini önlemek için.
        </li>
      </ul>

      <h3 className={heading}>Nasıl toplanır, hukuki sebebi nedir?</h3>
      <p>
        Bilgiler bu sitedeki formla ya da randevuyu salon yazıyorsa salonun
        kaydıyla, elektronik ortamda toplanır. Randevu bilgileri Kanun’un 5.
        maddesindeki “bir sözleşmenin kurulması veya ifasıyla doğrudan ilgili
        olma”, önceki randevularınızın özeti ile kötüye kullanımı önleyen
        kayıtlar “meşru menfaat” sebebine dayanır.
      </p>

      <h3 className={heading}>Kimler görür, kime aktarılır?</h3>
      <ul>
        <li>
          Salon sahibi bütün bilgileri görür. Salonun çalışanları adınızı ve
          randevu saatinizi, yalnızca sizinle ilgilenecek çalışan ayrıca cep
          numaranızı görür.
        </li>
        <li>
          Veriler, sitenin çalışması için barındırma ve SMS hizmeti veren
          şirketlere aktarılır. Veritabanı Almanya’daki bir sunucudadır. [SMS
          sağlayıcısı ve yurt dışına aktarımın Kanun’un 9. maddesine göre
          dayanağı]
        </li>
        <li>Bilgileriniz reklam için kullanılmaz ve satılmaz.</li>
      </ul>

      <h3 className={heading}>Ne kadar saklanır?</h3>
      <p>
        Randevu kayıtları [saklama süresi] saklanır. İsterseniz salon, geçmiş
        randevularınızdan adınızı ve numaranızı siler; randevunun günü, hizmeti
        ve fiyatı kime ait olduğu belli olmadan kalır. SMS kodu kayıtları kısa
        sürelidir; bir günü geçenler silinir. Numaranızı doğruladığınızda
        tarayıcınıza konan zorunlu çerez 15 dakika sonra geçersiz olur.
        Tarayıcınız, sonraki randevunuzda kolaylık olsun diye son seçtiğiniz
        hizmeti ve çalışanı hatırlar; adınız ve numaranız burada tutulmaz.
      </p>

      <h3 className={heading}>Haklarınız</h3>
      <p>
        Kanun’un 11. maddesine göre verilerinizin işlenip işlenmediğini ve
        kimlere aktarıldığını öğrenebilir, bilgi isteyebilir; eksik ya da yanlış
        verilerin düzeltilmesini, şartları oluştuğunda silinmesini isteyebilir,
        yalnızca otomatik sistemlerle yapılan analiz sonucu aleyhinize çıkan bir
        sonuca itiraz edebilir ve zararınızın giderilmesini talep edebilirsiniz.
        Başvurunuzu salona iletebilirsiniz. [Başvuru yolu]
      </p>
    </div>
  );
}
