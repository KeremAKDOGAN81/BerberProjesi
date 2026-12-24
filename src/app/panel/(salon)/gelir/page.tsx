import { redirect } from "next/navigation";
import { CountUp } from "@/components/count-up";
import { PriceRow } from "@/components/price-row";
import { Loading, Scene } from "@/components/motion";
import { Sign } from "@/components/sign";
import { formatMoney, formatMonth } from "@/lib/format";
import { addMonths, isMonth, loadIncome, type IncomeLine } from "@/lib/income";
import { istanbulDate } from "@/lib/istanbul-time";
import { createAdminClient } from "@/lib/supabase/admin";
import { createSessionClient } from "@/lib/supabase/server";
import { PeriodNav } from "../period-nav";
import { IncomeFilters } from "./income-filters";

type Props = PageProps<"/panel/gelir">;

export default function IncomePage({ searchParams }: Props) {
  return (
    <Scene>
      <Sign title="Randevu geliri">
        <p className="mt-2 max-w-prose text-muted">
          Bu tutar kesin geliri belirtmez; yalnızca randevuyla gelen
          müşterilerden elde edilen kazancı gösterir.
        </p>
      </Sign>
      <Loading>
        <Content searchParams={searchParams} />
      </Loading>
    </Scene>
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
    <>
      <div className="mt-6 lg:mt-10 lg:flex lg:flex-wrap lg:items-end lg:justify-between lg:gap-x-8 lg:gap-y-5">
        <PeriodNav
          title={formatMonth(month)}
          detail={month === thisMonth ? "Bu ay" : undefined}
          unit="ay"
          previous={link(addMonths(month, -1))}
          next={month < thisMonth ? link(addMonths(month, 1)) : undefined}
        />

        <IncomeFilters
          month={month}
          services={report.services}
          staff={report.staff}
          serviceId={serviceId}
          staffId={staffId}
        />
      </div>

      <Scene key={`${month} ${serviceId} ${staffId}`} className="lg:mt-8">
        <section
          aria-label="Toplam"
          className="stagger grid gap-4 lg:grid-cols-2 lg:items-start lg:gap-5"
        >
          <div className="rounded-3xl bg-accent p-6 text-white lg:col-span-2 lg:p-8">
            <p className="font-display text-5xl leading-none lg:text-7xl">
              <CountUp amount={report.total} />
            </p>
            <p className="mt-3 text-lg lg:mt-4 lg:text-xl">
              {report.visits > 0
                ? `${report.visits} randevudan`
                : "Bu seçimde henüz gelen randevu yok."}
            </p>
          </div>
          {!serviceId && (
            <Lines title="Hizmete göre" lines={report.byService} />
          )}
          {!staffId && report.staff.length > 1 && (
            <Lines title="Çalışana göre" lines={report.byStaff} />
          )}
        </section>

        <p className="mt-4 text-muted">
          {report.upcoming > 0 &&
            `Saati henüz geçmemiş ${report.upcoming} randevu toplama eklenmedi. `}
          İptal edilen ve gelinmeyen randevular sayılmaz.
        </p>
      </Scene>
    </>
  );
}

function Lines({ title, lines }: { title: string; lines: IncomeLine[] }) {
  if (lines.length === 0) return null;
  const total = lines.reduce((sum, line) => sum + line.income, 0);
  return (
    <div className="rounded-3xl bg-surface p-6 ring-1 ring-line lg:p-8 lg:nth-2:last:col-span-2">
      <h3 className="font-display text-2xl">{title}</h3>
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
    </div>
  );
}

/** How much of the total one line brings in. */
function Share({ of }: { of: number }) {
  const percent = Math.round(of * 100);
  return (
    <span
      title={`Toplamın %${percent} kadarı`}
      className="mt-2 flex items-center gap-3"
    >
      <span className="h-2 flex-1 rounded-r-sm bg-accent-soft">
        <span
          className="grow block h-full rounded-r-sm bg-accent"
          style={{ width: `${of * 100}%` }}
        />
      </span>
      <span className="w-11 text-right text-muted">%{percent}</span>
    </span>
  );
}
