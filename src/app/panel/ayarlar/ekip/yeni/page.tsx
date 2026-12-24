import { Suspense } from "react";
import { FreshForm } from "@/components/fresh-form";
import { requireOwner } from "@/lib/require-owner";
import { NewStaffForm } from "./new-staff-form";

export default function NewStaffPage() {
  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">Çalışan ekle</h1>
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
      <NewStaffForm />
    </FreshForm>
  );
}
