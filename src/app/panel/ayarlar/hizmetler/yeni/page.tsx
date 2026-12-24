import { Suspense } from "react";
import { FreshForm } from "@/components/fresh-form";
import { requireOwner } from "@/lib/require-owner";
import { ServiceForm } from "../service-form";

export default function NewServicePage() {
  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">Hizmet ekle</h1>
      <Suspense fallback={<p className="mt-8 text-muted">Yükleniyor…</p>}>
        <Content />
      </Suspense>
    </>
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
