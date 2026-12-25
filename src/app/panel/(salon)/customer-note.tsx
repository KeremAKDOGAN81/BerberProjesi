import type { CustomerHistory } from "@/lib/customer-history";
import { formatPastDay } from "@/lib/format";

/** Tells the owner whether this customer is new, a regular or unreliable. */
export function CustomerNote({
  history,
  now,
}: {
  history?: CustomerHistory;
  now: Date;
}) {
  if (!history) return null;
  const { visits, noShows, last } = history;
  return (
    <div className="mt-1 text-muted">
      {last ? (
        <p>
          {visits} kez geldi, en son {formatPastDay(last.startsAt, now)}:{" "}
          {last.serviceName}
        </p>
      ) : (
        !noShows && <p>İlk randevusu</p>
      )}
      {noShows > 0 && (
        <p className="font-semibold text-danger">
          Daha önce {noShows} kez gelmedi
        </p>
      )}
    </div>
  );
}
