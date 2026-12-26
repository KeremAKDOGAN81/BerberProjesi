import { redirect } from "next/navigation";
import { Loading, Scene } from "@/components/motion";
import { PeriodNav } from "@/components/period-nav";
import { PriceRow } from "@/components/price-row";
import { Share } from "@/components/share";
import { PanelHead } from "@/components/panel-head";
import { formatCount, formatMonth } from "@/lib/format";
import { addMonths, isMonth } from "@/lib/income";
import { istanbulDate } from "@/lib/istanbul-time";
import { isFakeSms } from "@/lib/sms";
import { loadSmsReport, type SmsCounts } from "@/lib/sms-report";
import { createAdminClient } from "@/lib/supabase/admin";
import { createSessionClient } from "@/lib/supabase/server";
import { LimitForm } from "./limit-form";

type Props = PageProps<"/yonetim/sms">;

export default function SmsPage({ searchParams }: Props) {
  return (
    <Scene>
      <PanelHead title="SMS" />
      <Loading>
        <Content searchParams={searchParams} />
      </Loading>
    </Scene>
  );
}

async function Content({ searchParams }: Pick<Props, "searchParams">) {
  const [session, { ay }] = await Promise.all([
    createSessionClient(),
    searchParams,
  ]);
  const thisMonth = istanbulDate(new Date()).slice(0, 7);
  const month = isMonth(ay) && ay < thisMonth ? ay : thisMonth;
  const report = await loadSmsReport(
    { session, db: createAdminClient() },
    month,
  );
  if (!report) redirect("/panel");
  const { today, total, salons, site } = report;
  const link = (to: string) => `/yonetim/sms?ay=${to}`;

  return (
    <>
      {isFakeSms() && (
        <p className="mb-5 max-w-prose rounded-2xl bg-surface px-4 py-3 ring-1 ring-accent">
          <strong>Deneme sürümü:</strong> SMS firması henüz bağlı değil.
          Buradaki SMS’ler sayılır ama kimseye gitmez.
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-[1fr_24rem] lg:items-start lg:gap-5">
        <section className="rounded-3xl bg-surface p-6 ring-1 ring-line lg:order-last lg:p-8">
          <h2 className="font-display text-2xl">Bugün</h2>
          <p className="mt-2 text-lg">
            <strong>{formatCount(today.sent)}</strong> /{" "}
            {formatCount(today.limit)} SMS
          </p>
          <span
            aria-hidden
            className="mt-2 block h-2 rounded-r-sm bg-accent-soft"
          >
            <span
              className={`grow block h-full rounded-r-sm ${isNearly(today) ? "bg-danger" : "bg-accent"}`}
              style={{
                width: `${Math.min(today.sent / Math.max(today.limit, 1), 1) * 100}%`,
              }}
            />
          </span>
          {today.sent >= today.limit && (
            <p className="mt-3 font-semibold text-danger">
              Günlük sınır doldu. Müşterilere bugün başka SMS gitmiyor.
            </p>
          )}
          <LimitForm
            // Starts over once another limit has been saved.
            key={today.limit}
            limit={today.limit}
          />
          <p className="mt-4 text-muted">
            Sınır dolunca o gün müşterilere ve ekiplere SMS gitmez. Panele giriş
            kodu yine gider. Müşteri kodları sınırın en çok yarısını kullanır;
            biri durmadan kod istese bile hatırlatmalara yer kalır.
          </p>
        </section>

        <div className="min-w-0">
          <PeriodNav
            title={formatMonth(month)}
            detail={month === thisMonth ? "Bu ay" : undefined}
            unit="ay"
            previous={link(addMonths(month, -1))}
            next={month < thisMonth ? link(addMonths(month, 1)) : undefined}
          />
          <Scene key={month} className="mt-4 lg:mt-5">
            <div className="rounded-3xl bg-accent p-6 text-white lg:p-8">
              <p className="font-display text-5xl leading-none lg:text-7xl">
                {formatCount(total)} SMS
              </p>
              <p className="mt-3 text-lg">
                {total > 0 ? "Bütün salonlar ve site" : "Bu ay SMS gitmedi."}
              </p>
            </div>
            {total > 0 && (
              <section className="mt-4 rounded-3xl bg-surface p-6 ring-1 ring-line lg:mt-5 lg:p-8">
                <h2 className="font-display text-2xl">Salona göre</h2>
                <ul className="stagger mt-4 space-y-5 lg:mt-5 lg:space-y-6">
                  {[
                    ...salons,
                    ...(site.total > 0
                      ? [{ id: "site", name: "Site", ...site }]
                      : []),
                  ].map((line) => (
                    <li key={line.id}>
                      <PriceRow
                        name={line.name}
                        detail={inWords(line.counts)}
                        amount={`${formatCount(line.total)} SMS`}
                      />
                      <Share of={line.total / total} />
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </Scene>
          <p className="mt-4 text-muted">
            Uzun bir mesaj birden fazla SMS sayılabilir. Gönderilemeyenler
            sayılmaz.
          </p>
        </div>
      </div>
    </>
  );
}

const isNearly = ({ sent, limit }: { sent: number; limit: number }) =>
  sent >= limit * 0.8;

const kinds: [keyof SmsCounts, string][] = [
  ["code", "müşteri kodu"],
  ["confirmation", "onay"],
  ["reminder", "hatırlatma"],
  ["change", "değişiklik"],
  ["team", "ekibe haber"],
  ["panel_code", "panele giriş kodu"],
  ["alert", "hata haberi"],
];

/** "12 müşteri kodu, 9 onay" */
const inWords = (counts: SmsCounts) =>
  kinds
    .filter(([kind]) => counts[kind])
    .map(([kind, name]) => `${formatCount(counts[kind]!)} ${name}`)
    .join(", ");
