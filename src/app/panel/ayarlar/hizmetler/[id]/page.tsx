import { redirect } from "next/navigation";
import { Suspense } from "react";
import { FreshForm } from "@/components/fresh-form";
import { requireOwner } from "@/lib/require-owner";
import { loadServices } from "@/lib/service-settings";
import { ServiceForm } from "../service-form";

type Props = PageProps<"/panel/ayarlar/hizmetler/[id]">;

export default function EditServicePage({ params }: Props) {
  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">Hizmeti düzenle</h1>
      <Suspense fallback={<p className="mt-8 text-muted">Yükleniyor…</p>}>
        <Content params={params} />
      </Suspense>
    </>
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
