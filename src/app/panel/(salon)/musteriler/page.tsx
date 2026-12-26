import { Loading, Scene } from "@/components/motion";
import { Sign } from "@/components/sign";
import { requireOwner } from "@/lib/require-owner";
import { CustomerSearch } from "./customer-search";

export default function CustomersPage() {
  return (
    <Scene>
      <Sign title="Müşteriler">
        <p className="mt-2 max-w-prose text-muted">
          Arayan müşterinin randevusunu günlere bakmadan bulun.
        </p>
      </Sign>
      <Loading>
        <Content />
      </Loading>
    </Scene>
  );
}

async function Content() {
  const { member } = await requireOwner();
  return <CustomerSearch canAdd={member.salon.subscriptionActive} />;
}
