import { Loading, Scene } from "@/components/motion";
import { PanelHead } from "@/components/panel-head";
import { formatDay } from "@/lib/format";
import { istanbulDate } from "@/lib/istanbul-time";
import { loadLeaveClashes } from "@/lib/leave-clashes";
import { requireOwner } from "@/lib/require-owner";
import { DayList } from "../day-list";
import { CancelAll } from "./cancel-all";

export default function LeaveClashesPage() {
  return (
    <Scene>
      <PanelHead
        title="İzne denk gelen randevular"
        back={{ href: "/panel", label: "Takvim" }}
      />
      <Loading>
        <Content />
      </Loading>
    </Scene>
  );
}

async function Content() {
  const { db, member } = await requireOwner();
  const now = new Date();
  const { staff, entries } = await loadLeaveClashes(db, member.salon.id, now);
  const days = Map.groupBy(entries, (entry) =>
    istanbulDate(new Date(entry.startsAt)),
  );
  return (
    <>
      {entries.length === 0 ? (
        <p className="text-lg">
          İzinli ya da kapalı bir güne kalan randevu yok.
        </p>
      ) : (
        <>
          <p className="max-w-2xl text-muted">
            Bu randevular duruyor ama çalışanı o gün yok. Başka bir güne ya da
            çalışana taşıyın, iptal edin ya da yerinde bırakın.
          </p>
          {[...days].map(([date, onDay]) => (
            <section key={date} className="mt-8 max-w-2xl">
              <h2 className="mb-3 font-display text-2xl">{formatDay(date)}</h2>
              <DayList
                schedule={{ staff, entries: onDay }}
                showStaff
                canEdit
                isLeaveList
                now={now}
              />
            </section>
          ))}
          <CancelAll
            ids={entries.map((entry) => entry.id)}
            withPhone={entries.filter((entry) => entry.phone).length}
          />
        </>
      )}
    </>
  );
}
