import { redirect } from "next/navigation";
import { FreshForm } from "@/components/fresh-form";
import { Loading, Scene } from "@/components/motion";
import { PanelHead } from "@/components/panel-head";
import { requireOwner } from "@/lib/require-owner";
import { loadServices } from "@/lib/service-settings";
import { ServiceForm } from "../service-form";

type Props = PageProps<"/panel/ayarlar/hizmetler/[id]">;

export default function EditServicePage({ params }: Props) {
  return (
    <Scene>
      <PanelHead
        title="Hizmeti düzenle"
        back={{ href: "/panel/ayarlar/hizmetler", label: "Hizmetler" }}
      />
      <Loading>
        <Content params={params} />
      </Loading>
    </Scene>
  );
}

async function Content({ params }: Pick<Props, "params">) {
  const { db, member } = await requireOwner();
  const [{ id }, services] = await Promise.all([
    params,
    loadServices(db, member.salon.id),
  ]);
  const service = services.find((s) => s.id === id);
  if (!service) redirect("/panel/ayarlar/hizmetler");
  return (
    <FreshForm>
      <ServiceForm service={service} />
    </FreshForm>
  );
}
