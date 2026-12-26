import { Loading, Scene } from "@/components/motion";
import { PanelHead } from "@/components/panel-head";
import { siteUrl } from "@/lib/customer-sms";
import { requireOwner } from "@/lib/require-owner";
import { Poster } from "./poster";

export default function PosterPage() {
  return (
    <Scene>
      <PanelHead
        title="Afiş ve QR kod"
        back={{ href: "/panel/ayarlar", label: "Ayarlar" }}
      />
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
          <p className="max-w-2xl text-muted">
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
        <p className="text-lg">
          Sitenin adresi henüz belli olmadığı için afiş hazırlanamıyor.
        </p>
      )}
    </>
  );
}
