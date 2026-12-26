import { FreshForm } from "@/components/fresh-form";
import { Loading, Scene } from "@/components/motion";
import { PanelHead } from "@/components/panel-head";
import { requireOwner } from "@/lib/require-owner";
import { ServiceForm } from "../service-form";

export default function NewServicePage() {
  return (
    <Scene>
      <PanelHead
        title="Hizmet ekle"
        back={{ href: "/panel/ayarlar/hizmetler", label: "Hizmetler" }}
      />
      <Loading>
        <Content />
      </Loading>
    </Scene>
  );
}

async function Content() {
  await requireOwner();
  return (
    <FreshForm>
      <ServiceForm />
    </FreshForm>
  );
}
