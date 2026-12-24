import { redirect } from "next/navigation";
import { PriceRow } from "@/components/price-row";
import { Loading, Scene } from "@/components/motion";
import { Sign } from "@/components/sign";
import { formatMoney, formatMonth } from "@/lib/format";
import { addMonths, isMonth, loadIncome, type IncomeLine } from "@/lib/income";
import { istanbulDate } from "@/lib/istanbul-time";
import { createAdminClient } from "@/lib/supabase/admin";
import { createSessionClient } from "@/lib/supabase/server";
import { PanelTabs } from "../panel-tabs";
import { PeriodNav } from "../period-nav";
import { IncomeFilters } from "./income-filters";

type Props = PageProps<"/panel/gelir">;

export default function IncomePage({ searchParams }: Props) {
  return (
    <Scene>
      <PanelTabs current="/panel/gelir" />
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
      <div className="lg:mt-10 lg:flex lg:flex-wrap lg:items-end lg:justify-between lg:gap-x-8 lg:gap-y-5">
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
          className="rounded-[28px] bg-accent-soft px-5 py-6 lg:grid lg:grid-cols-2 lg:items-start lg:gap-5 lg:rounded-none lg:bg-transparent lg:p-0"
        >
          <div className="lg:col-span-2 lg:rounded-3xl lg:bg-accent lg:p-8 lg:text-white">
            <p className="font-display text-4xl leading-none lg:text-7xl">
              {formatMoney(report.total)}
            </p>
            <p className="mt-2 text-lg text-muted lg:mt-4 lg:text-xl lg:text-white">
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
    <div className="lg:rounded-3xl lg:bg-surface lg:p-8 lg:ring-1 lg:ring-line lg:nth-2:last:col-span-2">
      <h3 className="mt-5 border-t border-line pt-4 font-semibold text-accent lg:mt-0 lg:border-0 lg:pt-0 lg:font-display lg:text-2xl lg:text-foreground">
        {title}
      </h3>
      <ul className="mt-2 space-y-3 lg:mt-5 lg:space-y-6">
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

/** How much of the total one line brings in, on a computer. */
function Share({ of }: { of: number }) {
  const percent = Math.round(of * 100);
  return (
    <span
      title={`Toplamın %${percent} kadarı`}
      className="mt-2 hidden items-center gap-3 lg:flex"
    >
      <span className="h-2 flex-1 rounded-r-sm bg-accent-soft">
        <span
          className="block h-full rounded-r-sm bg-accent"
          style={{ width: `${of * 100}%` }}
        />
      </span>
      <span className="w-11 text-right text-muted">%{percent}</span>
    </span>
  );
}
