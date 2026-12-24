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
        <p className="mt-2 text-muted">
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
    <div className="lg:grid lg:grid-cols-[22rem_1fr] lg:items-start lg:gap-12">
      <div>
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

      <Scene key={`${month} ${serviceId} ${staffId}`} className="lg:mt-6">
        <section aria-label="Toplam" className="slip px-5 py-6 lg:p-8">
          <p className="font-display text-4xl leading-none">
            {formatMoney(report.total)}
          </p>
          <p className="mt-2 text-lg text-muted">
            {report.visits > 0
              ? `${report.visits} randevudan`
              : "Bu seçimde henüz gelen randevu yok."}
          </p>
          <div className="lg:flex lg:gap-12">
            {!serviceId && (
              <Lines title="Hizmete göre" lines={report.byService} />
            )}
            {!staffId && report.staff.length > 1 && (
              <Lines title="Çalışana göre" lines={report.byStaff} />
            )}
          </div>
        </section>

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
  return (
    <div className="lg:flex-1">
      <h3 className="mt-5 border-t border-line pt-4 font-semibold text-accent">
        {title}
      </h3>
      <ul className="mt-2 space-y-3">
        {lines.map((line) => (
          <li key={line.id}>
            <PriceRow
              name={line.name}
              detail={`${line.visits} randevu`}
              amount={formatMoney(line.income)}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
