import Link from "next/link";
import { redirect } from "next/navigation";
import { SaveSwitch } from "@/components/save-switch";
import { Section } from "@/components/section";
import { Icon } from "@/components/icons";
import { Loading, Scene } from "@/components/motion";
import { Sign } from "@/components/sign";
import { formatDay } from "@/lib/format";
import { istanbulDate } from "@/lib/istanbul-time";
import { loadProblems, loadSalons, type SalonRecord } from "@/lib/site-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { createSessionClient } from "@/lib/supabase/server";
import { submitCustomerSms } from "./actions";
import { daysLeft } from "@/lib/subscription";
import {
  OwnerPhoneForm,
  SubscriptionControls,
  SubscriptionEndForm,
} from "./salon-controls";

/** From this many days on a salon is listed among those about to end. */
const SOON_DAYS = 14;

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
  const clients = {
    session: await createSessionClient(),
    db: createAdminClient(),
  };
  const [salons, problems] = await Promise.all([
    loadSalons(clients),
    loadProblems(clients),
  ]);
  // Sends visitors on to the login page and salon staff to their calendar.
  if (!salons || !problems) redirect("/panel");
  const now = new Date();
  const open = salons.filter((s) => s.isOpen);
  const closed = salons.filter((s) => !s.isOpen);
  const left = (s: SalonRecord) =>
    s.subscriptionEndsOn ? daysLeft(s.subscriptionEndsOn, now) : Infinity;
  const ending = open
    .filter((s) => left(s) <= SOON_DAYS)
    .sort((a, b) => left(a) - left(b));
  const active = open.filter((s) => !ending.includes(s));

  return (
    <>
      <Link
        href="/yonetim/yeni"
        transitionTypes={["forward"]}
        className="hidden min-h-14 items-center justify-center gap-2 rounded-full bg-accent px-6 text-lg font-semibold text-white hover:bg-accent-strong lg:absolute lg:-top-1 lg:right-0 lg:flex"
      >
        <Icon name="plus" className="size-5" />
        Salon ekle
      </Link>
      {problems.length > 0 && (
        <Link
          href="/yonetim/hatalar"
          transitionTypes={["forward"]}
          className="slide-on mt-5 flex min-h-14 items-center justify-between gap-4 rounded-2xl bg-surface px-5 py-3 ring-1 ring-danger hover:ring-2 lg:mt-8"
        >
          <span className="font-semibold text-danger">
            Sitede {problems.length} hata kayıtlı.
          </span>
          <span className="shrink-0 font-semibold text-accent">Bak</span>
        </Link>
      )}
      <dl className="stagger mt-5 grid grid-cols-2 gap-3 lg:mt-8 lg:grid-cols-3 lg:gap-5">
        <Count label="Toplam" value={salons.length} isMain />
        <Count label="Randevu alan" value={open.length} />
        <Count label="Kapalı" value={closed.length} />
      </dl>
      {salons.length === 0 && (
        <p className="mt-8 text-lg">Henüz salon yok. İlk salonu ekleyin.</p>
      )}
      <SalonList title="Yakında bitiyor" salons={ending} now={now} />
      <SalonList title="Aboneliği açık" salons={active} now={now} />
      <SalonList title="Aboneliği kapalı" salons={closed} now={now} />
    </>
  );
}

function SalonList({
  title,
  salons,
  now,
}: {
  title: string;
  salons: SalonRecord[];
  now: Date;
}) {
  if (salons.length === 0) return null;
  return (
    <section className="mt-10">
      <h2 className="flex items-baseline justify-between font-display text-2xl">
        {title}
        <span className="font-plain text-lg text-muted">{salons.length}</span>
      </h2>
      <div className="sheet stagger mt-4 [--wait:0.15s]">
        {salons.map((salon) => (
          <Section
            key={salon.id}
            title={salon.name}
            detail={
              <>
                /{salon.slug}
                <EndNote endsOn={salon.subscriptionEndsOn} now={now} />
              </>
            }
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
            <div className="mb-8">
              <h3 className="text-lg font-semibold">Müşteriye giden SMS’ler</h3>
              <SaveSwitch
                isOn={salon.confirmationSms}
                label="Randevu onayı"
                detail="Randevu alınınca hemen gider"
                save={submitCustomerSms.bind(null, salon.id, "confirmation")}
              />
              <SaveSwitch
                isOn={salon.reminderSms}
                label="Hatırlatma"
                detail="Bir gün önce, akşam 18.00’den sonra gider"
                save={submitCustomerSms.bind(null, salon.id, "reminder")}
              />
            </div>
            <h3 className="text-lg font-semibold">Abonelik</h3>
            <SubscriptionEndForm
              salonId={salon.id}
              endsOn={salon.subscriptionEndsOn}
              today={istanbulDate(now)}
            />
            <SubscriptionControls
              salonId={salon.id}
              isActive={salon.subscriptionActive}
              isOver={
                !!salon.subscriptionEndsOn &&
                daysLeft(salon.subscriptionEndsOn, now) < 0
              }
            />
          </Section>
        ))}
      </div>
    </section>
  );
}

/** When the subscription ends, in red once that is near or past. */
function EndNote({ endsOn, now }: { endsOn: string | null; now: Date }) {
  if (!endsOn) return null;
  const left = daysLeft(endsOn, now);
  const day = dayWithYear(`${endsOn}T12:00:00Z`);
  const isNear = left <= SOON_DAYS;
  return (
    <span className={`block ${isNear ? "font-semibold text-danger" : ""}`}>
      {left < 0
        ? `Süresi doldu: ${day}`
        : `Son gün: ${day}${isNear ? ` (${left ? `${left} gün kaldı` : "bugün"})` : ""}`}
    </span>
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
      className={`rounded-3xl p-4 lg:p-6 ${isMain ? "col-span-2 bg-accent text-white lg:col-span-1" : "bg-surface ring-1 ring-line"}`}
    >
      <dt className={isMain ? "" : "text-muted"}>{label}</dt>
      <dd className="mt-1 font-display text-2xl leading-tight lg:text-4xl">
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
