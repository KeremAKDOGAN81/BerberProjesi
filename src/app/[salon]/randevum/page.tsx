import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { FreshForm } from "@/components/fresh-form";
import { Loading } from "@/components/motion";
import { Split } from "@/components/split";
import { Sign } from "@/components/sign";
import { getSalonPage } from "../get-salon-page";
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
    <main className="mx-auto w-full max-w-lg lg:max-w-5xl flex-1 px-5 pt-8 lg:pt-14 pb-16">
      <Loading>
        {params.then(({ salon }) => (
          <Content slug={salon} />
        ))}
      </Loading>
    </main>
  );
}

async function Content({ slug }: { slug: string }) {
  const page = await getSalonPage(slug);
  if (page.status === "not_found") notFound();
  const isOpen = page.status === "open";
  const name = isOpen ? page.salon.name : page.name;
  return (
    <Split aside={<Sign title={name} morphName="salon-name" />}>
      <FreshForm>
        <MyAppointments slug={slug} salonName={name} canBook={isOpen} />
      </FreshForm>
      <div className="mt-6">
        <BackLink href={`/${slug}`}>Salon sayfasına dön</BackLink>
      </div>
    </Split>
  );
}
