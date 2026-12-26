import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { CountUp } from "@/components/count-up";
import { PeriodNav } from "@/components/period-nav";
import { PriceRow } from "@/components/price-row";
import { Share } from "@/components/share";
import { Scene } from "@/components/motion";
import { formatMoney, formatMonth } from "@/lib/format";
import { addMonths, isMonth, loadIncome, type IncomeLine } from "@/lib/income";
import { istanbulDate } from "@/lib/istanbul-time";
import { createAdminClient } from "@/lib/supabase/admin";
import { createSessionClient } from "@/lib/supabase/server";
import { IncomeFilters } from "./income-filters";

type Props = PageProps<"/panel/gelir">;

export default function IncomePage({ searchParams }: Props) {
  return (
    <Scene>
      <Suspense
        fallback={
          <Frame>
            <p className="late mt-6 min-h-32">Yükleniyor…</p>
          </Frame>
        }
      >
        <Content searchParams={searchParams} />
      </Suspense>
    </Scene>
  );
}

/** The blue part. The note belongs right under the title. */
function Frame({ children }: { children: ReactNode }) {
  return (
    <section
      aria-labelledby="income"
      className="slab slab-blue lg:mb-5 xl:p-10"
    >
      <h1
        id="income"
        className="font-display text-3xl leading-tight lg:text-4xl"
      >
        Randevu geliri
      </h1>
      <p className="mt-1 max-w-prose text-muted">
        Bu tutar kesin geliri belirtmez; yalnızca randevuyla gelen müşterilerden
        elde edilen kazancı gösterir.
      </p>
      {children}
    </section>
  );
}

async function Content({ searchParams }: Pick<Props, "searchParams">) {
  const [session, query] = await Promise.all([
    createSessionClient(),
    searchParams,
  ]);
  const now = new Date();
  const thisMonth = istanbulDate(now).slice(0, 7);
  const month =
    isMonth(query.ay) && query.ay < thisMonth ? query.ay : thisMonth;
  const text = (value: unknown) =>
    typeof value === "string" && value ? value : undefined;
  const serviceId = text(query.hizmet);
  const staffId = text(query.kisi);
  const report = await loadIncome(
    { session, db: createAdminClient() },
    month,
    { serviceId, staffId },
    now,
  );
  if (!report) redirect("/panel");

  const link = (to: string) =>
    `/panel/gelir?${new URLSearchParams({
      ay: to,
      ...(serviceId && { hizmet: serviceId }),
      ...(staffId && { kisi: staffId }),
    })}`;

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-start lg:gap-6 xl:gap-8">
      <div className="lg:sticky lg:top-10">
        <Frame>
          <div className="mt-5 lg:mt-10">
            <PeriodNav
              title={formatMonth(month)}
              detail={month === thisMonth ? "Bu ay" : undefined}
              unit="ay"
              previous={link(addMonths(month, -1))}
              next={month < thisMonth ? link(addMonths(month, 1)) : undefined}
            />
          </div>
          <p className="mt-5 font-display text-5xl leading-none lg:mt-10 xl:text-7xl">
            <CountUp
              key={`${month} ${serviceId} ${staffId}`}
              amount={report.total}
            />
          </p>
          <p className="mt-2 text-lg lg:mt-4 lg:text-xl">
            {report.visits > 0
              ? `${report.visits} randevudan`
              : "Bu seçimde henüz gelen randevu yok."}
          </p>
        </Frame>
        <IncomeFilters
          month={month}
          services={report.services}
          staff={report.staff}
          serviceId={serviceId}
          staffId={staffId}
        />
      </div>

      <Scene key={`${month} ${serviceId} ${staffId}`}>
        <div className="stagger grid gap-4 empty:hidden lg:gap-5">
          {!serviceId && (
            <Lines title="Hizmete göre" lines={report.byService} />
          )}
          {!staffId && report.staff.length > 1 && (
            <Lines title="Çalışana göre" lines={report.byStaff} />
          )}
        </div>
        <p className="mt-4 text-muted">
          {report.upcoming > 0 &&
            `Saati henüz geçmemiş ${report.upcoming} randevu toplama eklenmedi. `}
          İptal edilen ve gelinmeyen randevular sayılmaz.
        </p>
      </Scene>
    </div>
  );
}

function Lines({ title, lines }: { title: string; lines: IncomeLine[] }) {
  if (lines.length === 0) return null;
  const total = lines.reduce((sum, line) => sum + line.income, 0);
  return (
    <section className="rounded-3xl bg-surface p-6 ring-1 ring-line lg:p-8">
      <h2 className="font-display text-2xl">{title}</h2>
      <ul className="mt-4 space-y-5 lg:mt-5 lg:space-y-6">
        {lines.map((line) => (
          <li key={line.id}>
            <PriceRow
              name={line.name}
              detail={`${line.visits} randevu`}
              amount={formatMoney(line.income)}
            />
            {total > 0 && <Share of={line.income / total} />}
          </li>
        ))}
      </ul>
    </section>
  );
}
