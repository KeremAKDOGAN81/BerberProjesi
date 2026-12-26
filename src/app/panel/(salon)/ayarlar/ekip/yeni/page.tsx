import { FreshForm } from "@/components/fresh-form";
import { Loading, Scene } from "@/components/motion";
import { PanelHead } from "@/components/panel-head";
import { requireOwner } from "@/lib/require-owner";
import { NewStaffForm } from "./new-staff-form";

export default function NewStaffPage() {
  return (
    <Scene>
      <PanelHead
        title="Çalışan ekle"
        back={{ href: "/panel/ayarlar/ekip", label: "Ekip" }}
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
      <NewStaffForm />
    </FreshForm>
  );
}
