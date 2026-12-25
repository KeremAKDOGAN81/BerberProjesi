import { BackLink } from "@/components/back-link";
import { FreshForm } from "@/components/fresh-form";
import { Loading, Scene } from "@/components/motion";
import { Sign } from "@/components/sign";
import { requireOwner } from "@/lib/require-owner";
import { loadSalonInfo } from "@/lib/salon-info";
import { SalonInfoForm } from "./salon-info-form";

export default function SalonInfoPage() {
  return (
    <Scene>
      <Sign title="Salon bilgileri" />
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
      <p className="mt-6 text-muted">
        Müşteriler bunları randevu sayfanızda görür. Boş bıraktığınız bilgi
        sayfada yer almaz.
      </p>
      <FreshForm>
        <SalonInfoForm info={await loadSalonInfo(db, member.salon.id)} />
      </FreshForm>
      <BackLink href="/panel/ayarlar">Ayarlara dön</BackLink>
    </>
  );
}
