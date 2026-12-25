import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";
import { primaryButton, secondaryButton } from "@/components/form";
import { Sign } from "@/components/sign";
import { Stage } from "@/components/stage";
import { istanbulDate } from "@/lib/istanbul-time";
import { findNextFreeTimes } from "@/lib/next-free-times";
import { createAdminClient } from "@/lib/supabase/admin";
import { BookingFlow } from "./booking-flow";
import { Contact } from "./contact";
import { getSalonPage } from "./get-salon-page";

export async function generateMetadata({
  params,
}: PageProps<"/[salon]">): Promise<Metadata> {
  const page = await getSalonPage((await params).salon);
  if (page.status === "not_found") return { title: "Salon bulunamadı" };
  const name = page.status === "open" ? page.salon.name : page.name;
  const description =
    page.status === "open"
      ? "Boş saatleri görün, randevunuzu telefonunuzdan alın."
      : "Salonun telefonu ve adresi.";
  return {
    title: `${name} randevu`,
    description,
    openGraph: { title: name, description, locale: "tr_TR", type: "website" },
  };
}

export default function SalonPage({ params }: PageProps<"/[salon]">) {
  return (
    <Suspense
      fallback={
        <Stage>
          <p className="text-muted">Yükleniyor…</p>
        </Stage>
      }
    >
      {params.then(({ salon }) => (
        <SalonContent slug={salon} />
      ))}
    </Suspense>
  );
}

async function SalonContent({ slug }: { slug: string }) {
  const page = await getSalonPage(slug);
  if (page.status === "not_found") notFound();

  if (page.status === "closed") {
    const { phone } = page.contact;
    return (
      <Stage aside={<Sign title={page.name} morphName="salon-name" />}>
        <p className="text-lg lg:text-2xl">
          Bu salon şu anda internetten randevu almıyor. Randevu için{" "}
          {phone ? "salonu arayın." : "salonla iletişime geçin."}
        </p>
        {phone && (
          <a
            href={`tel:${phone}`}
            className={`mt-6 flex items-center justify-center ${primaryButton}`}
          >
            Salonu ara
          </a>
        )}
        <Link
          href={`/${slug}/randevum`}
          transitionTypes={["forward"]}
          className={`${phone ? "mt-3" : "mt-6"} flex items-center justify-center ${secondaryButton}`}
        >
          Randevumu gör
        </Link>
        <Contact
          salonName={page.name}
          contact={page.contact}
          className="mt-12"
        />
      </Stage>
    );
  }

  // Not awaited: the page shows at once and the times follow. They are only an
  // extra, so the page works without them.
  const nextTimes = findNextFreeTimes(
    createAdminClient(),
    slug,
    page.salon,
  ).catch((cause) => {
    console.error("Could not find the next free times", cause);
    return {};
  });

  return (
    <BookingFlow
      slug={slug}
      salon={page.salon}
      today={istanbulDate(new Date())}
      nextTimes={nextTimes}
    />
  );
}
