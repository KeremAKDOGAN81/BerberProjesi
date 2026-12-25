import { BackLink } from "@/components/back-link";
import { Loading, Scene } from "@/components/motion";
import { Sign } from "@/components/sign";
import { siteUrl } from "@/lib/customer-sms";
import { requireOwner } from "@/lib/require-owner";
import { Poster } from "./poster";

export default function PosterPage() {
  return (
    <Scene>
      <Sign title="Afiş ve QR kod" />
      <Loading>
        <Content />
      </Loading>
    </Scene>
  );
}

async function Content() {
  const { member } = await requireOwner();
  const { name, slug } = member.salon;
  const site = siteUrl();
  return (
    <>
      {site ? (
        <>
          <p className="mt-6 max-w-2xl text-muted">
            Dükkânın camına ya da aynanın yanına asın. Müşteri kodu telefonunun
            kamerasıyla okutunca randevu sayfanız açılır.
          </p>
          <Poster
            // The picture is drawn from these.
            key={name}
            slug={slug}
            address={`${site}/${slug}`.replace(/^https?:\/\//, "")}
          />
        </>
      ) : (
        <p className="mt-6 text-lg">
          Sitenin adresi henüz belli olmadığı için afiş hazırlanamıyor.
        </p>
      )}
      <BackLink href="/panel/ayarlar">Ayarlara dön</BackLink>
    </>
  );
}
