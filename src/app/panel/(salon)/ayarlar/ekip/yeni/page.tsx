import { FreshForm } from "@/components/fresh-form";
import { Loading, Scene } from "@/components/motion";
import { Sign } from "@/components/sign";
import { requireOwner } from "@/lib/require-owner";
import { NewStaffForm } from "./new-staff-form";

export default function NewStaffPage() {
  return (
    <Scene>
      <Sign title="Çalışan ekle" />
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
