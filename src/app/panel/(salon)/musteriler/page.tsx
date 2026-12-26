import { Suspense } from "react";
import { Scene } from "@/components/motion";
import { PanelHead } from "@/components/panel-head";
import { requireOwner } from "@/lib/require-owner";
import { CustomerSearch } from "./customer-search";

export default function CustomersPage() {
  return (
    <Scene>
      <Suspense
        fallback={
          <PanelHead title="Müşteriler">
            <p className="late mt-3 min-h-28 text-muted">Yükleniyor…</p>
          </PanelHead>
        }
      >
        <Content />
      </Suspense>
    </Scene>
  );
}

async function Content() {
  const { member } = await requireOwner();
  return <CustomerSearch canAdd={member.salon.subscriptionActive} />;
}
