import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache, Suspense } from "react";
import { istanbulDate } from "@/lib/istanbul-time";
import { loadSalonPage } from "@/lib/salon-page";
import { createAdminClient } from "@/lib/supabase/admin";
import { BookingFlow } from "./booking-flow";

const getSalonPage = cache((slug: string) =>
  loadSalonPage(createAdminClient(), slug),
);

export async function generateMetadata({
  params,
}: PageProps<"/[salon]">): Promise<Metadata> {
  const page = await getSalonPage((await params).salon);
  if (page.status === "not_found") return { title: "Salon bulunamadı" };
  const name = page.status === "open" ? page.salon.name : page.name;
  return { title: `${name} randevu`, description: `${name} için randevu alın.` };
}

export default function SalonPage({ params }: PageProps<"/[salon]">) {
  return (
    <main className="mx-auto w-full max-w-lg flex-1 px-5 pt-8 pb-16">
      <Suspense fallback={<p className="text-muted">Yükleniyor…</p>}>
        {params.then(({ salon }) => (
          <SalonContent slug={salon} />
        ))}
      </Suspense>
    </main>
  );
}

async function SalonContent({ slug }: { slug: string }) {
  const page = await getSalonPage(slug);
  if (page.status === "not_found") notFound();

  if (page.status === "closed") {
    return (
      <>
        <h1 className="text-3xl font-bold">{page.name}</h1>
        <p className="mt-4 text-lg">
          Bu salon şu anda internetten randevu almıyor. Randevu için salonla
          iletişime geçin.
        </p>
      </>
    );
  }

  return (
    <BookingFlow
      slug={slug}
      salon={page.salon}
      today={istanbulDate(new Date())}
    />
  );
}
