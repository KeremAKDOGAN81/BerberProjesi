import { FreshForm } from "@/components/fresh-form";
import { Loading, Scene } from "@/components/motion";
import { Sign } from "@/components/sign";
import { requireOwner } from "@/lib/require-owner";
import { ServiceForm } from "../service-form";

export default function NewServicePage() {
  return (
    <Scene>
      <Sign title="Hizmet ekle" />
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
