import Link from "next/link";
import { redirect } from "next/navigation";
import { signOut } from "@/app/panel/actions";
import { Section } from "@/components/section";
import { secondaryButton } from "@/components/form";
import { Icon } from "@/components/icons";
import { Loading, Scene } from "@/components/motion";
import { Sign } from "@/components/sign";
import { formatDay } from "@/lib/format";
import { istanbulDate } from "@/lib/istanbul-time";
import { loadSalons, type SalonRecord } from "@/lib/site-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { createSessionClient } from "@/lib/supabase/server";
import { OwnerPhoneForm, SubscriptionControls } from "./salon-controls";

export default function AdminPage() {
  return (
    <Scene className="relative">
      <Sign title="Salonlar" />
      <Loading>
        <Content />
      </Loading>
    </Scene>
  );
}

async function Content() {
  const salons = await loadSalons({
    session: await createSessionClient(),
    db: createAdminClient(),
  });
  // Sends visitors on to the login page and salon staff to their calendar.
  if (!salons) redirect("/panel");
  const active = salons.filter((s) => s.subscriptionActive);
  const closed = salons.filter((s) => !s.subscriptionActive);

  return (
    <>
      <Link
        href="/yonetim/yeni"
        transitionTypes={["forward"]}
        className="mt-6 flex min-h-14 items-center justify-center gap-2 rounded-full bg-accent px-6 text-lg font-semibold text-white hover:bg-accent-strong lg:absolute lg:-top-1 lg:right-0 lg:mt-0"
      >
        <Icon name="plus" className="hidden size-5 lg:block" />
        Salon ekle
      </Link>
      <dl className="mt-8 hidden grid-cols-3 gap-5 lg:grid">
        <Count label="Toplam" value={salons.length} isMain />
        <Count label="Randevu alan" value={active.length} />
        <Count label="Kapalı" value={closed.length} />
      </dl>
      {salons.length === 0 && (
        <p className="mt-8 text-lg">Henüz salon yok. İlk salonu ekleyin.</p>
      )}
      <SalonList title="Aboneliği açık" salons={active} />
      <SalonList title="Aboneliği kapalı" salons={closed} />
      <form action={signOut} className="mt-10 lg:hidden">
        <button type="submit" className={secondaryButton}>
          Çıkış yap
        </button>
      </form>
    </>
  );
}

function SalonList({
  title,
  salons,
}: {
  title: string;
  salons: SalonRecord[];
}) {
  if (salons.length === 0) return null;
  return (
    <section className="mt-10">
      <h2 className="flex items-baseline justify-between font-display text-2xl">
        {title}
        <span className="font-plain text-lg text-muted">{salons.length}</span>
      </h2>
      <div className="sheet mt-4">
        {salons.map((salon) => (
          <Section
            key={salon.id}
            title={salon.name}
            detail={`/${salon.slug}`}
            openLabel="Ayrıntılar"
            closeLabel="Gizle"
          >
            <dl className="mb-5 space-y-1 text-lg">
              <Fact label="Sahibi" value={salon.owner?.name ?? "Yok"} />
              <Fact label="Eklendi" value={dayWithYear(salon.createdAt)} />
            </dl>
            <Link
              href={`/${salon.slug}`}
              className="-ml-3 inline-flex min-h-12 items-center px-3 font-semibold text-accent underline-offset-4 hover:underline"
            >
              Salon sayfasını görün
            </Link>
            <OwnerPhoneForm
              salonId={salon.id}
              phone={salon.owner?.phone ?? null}
            />
            <SubscriptionControls
              salonId={salon.id}
              isActive={salon.subscriptionActive}
            />
          </Section>
        ))}
      </div>
    </section>
  );
}

function Count({
  label,
  value,
  isMain,
}: {
  label: string;
  value: number;
  isMain?: boolean;
}) {
  return (
    <div
      className={`rounded-3xl p-6 ${isMain ? "bg-accent text-white" : "bg-surface ring-1 ring-line"}`}
    >
      <dt className={isMain ? "" : "text-muted"}>{label}</dt>
      <dd className="mt-1 font-display text-4xl leading-tight">
        {value} salon
      </dd>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-semibold break-words">{value}</dd>
    </div>
  );
}

/** "24 Aralık 2026" */
function dayWithYear(time: string) {
  const day = istanbulDate(new Date(time));
  return `${formatDay(day).replace(/ \S+$/, "")} ${day.slice(0, 4)}`;
}
