import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense, ViewTransition } from "react";
import { BackLink } from "@/components/back-link";
import { FreshForm } from "@/components/fresh-form";
import { Sign } from "@/components/sign";
import { Stage } from "@/components/stage";
import { getSalonPage } from "../get-salon-page";
import { OpeningHours } from "../welcome";
import { MyAppointments } from "./my-appointments";

export async function generateMetadata({
  params,
}: PageProps<"/[salon]/randevum">): Promise<Metadata> {
  const page = await getSalonPage((await params).salon);
  if (page.status === "not_found") return { title: "Salon bulunamadı" };
  const name = page.status === "open" ? page.salon.name : page.name;
  return { title: `Randevum, ${name}`, robots: { index: false } };
}

export default function MyAppointmentsPage({
  params,
}: PageProps<"/[salon]/randevum">) {
  return (
    <Suspense
      fallback={
        <Stage>
          <p className="late text-muted">Yükleniyor…</p>
        </Stage>
      }
    >
      {params.then(({ salon }) => (
        <Content slug={salon} />
      ))}
    </Suspense>
  );
}

async function Content({ slug }: { slug: string }) {
  const page = await getSalonPage(slug);
  if (page.status === "not_found") notFound();
  const isOpen = page.status === "open";
  const name = isOpen ? page.salon.name : page.name;
  return (
    <Stage
      center
      compact
      aside={
        <>
          <Sign title={name} morphName="salon-name" />
          <p className="mt-2 max-w-md text-muted lg:mt-6 lg:text-2xl">
            Gelemeyecekseniz randevunuzu buradan iptal edin. Saat hemen
            başkasına açılır.
          </p>
          {isOpen && (
            <OpeningHours
              hours={page.salon.hours}
              className="mt-auto hidden max-w-md pt-12 lg:block"
            />
          )}
        </>
      }
    >
      <ViewTransition enter="fade" default="none">
        <div>
          <FreshForm>
            <MyAppointments slug={slug} salonName={name} canBook={isOpen} />
          </FreshForm>
          <div className="mt-6">
            <BackLink href={`/${slug}`}>Salon sayfasına dön</BackLink>
          </div>
        </div>
      </ViewTransition>
    </Stage>
  );
}
