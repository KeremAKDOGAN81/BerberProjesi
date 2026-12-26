import { FreshForm } from "@/components/fresh-form";
import { Loading, Scene } from "@/components/motion";
import { PanelHead } from "@/components/panel-head";
import { requireOwner } from "@/lib/require-owner";
import { loadSalonInfo } from "@/lib/salon-info";
import { SalonInfoForm } from "./salon-info-form";

export default function SalonInfoPage() {
  return (
    <Scene>
      <PanelHead
        title="Salon bilgileri"
        back={{ href: "/panel/ayarlar", label: "Ayarlar" }}
      />
      <Loading>
        <Content />
      </Loading>
    </Scene>
  );
}

async function Content() {
  const { db, member } = await requireOwner();
  return (
    <>
      <p className="mb-4 max-w-prose text-muted">
        Müşteriler bunları randevu sayfanızda görür. Boş bıraktığınız bilgi
        sayfada yer almaz.
      </p>
      <FreshForm>
        <SalonInfoForm info={await loadSalonInfo(db, member.salon.id)} />
      </FreshForm>
    </>
  );
}
