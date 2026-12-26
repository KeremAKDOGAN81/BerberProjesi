import Link from "next/link";
import type { Customer, CustomerAppointment } from "@/lib/customers";
import {
  formatClock,
  formatDay,
  formatPastDay,
  formatPhone,
} from "@/lib/format";
import { istanbulDate } from "@/lib/istanbul-time";
import { EntryActions } from "../entry-actions";
import { RemoveCustomer } from "./remove-customer";

/** One customer: how to reach them, what is ahead and what was before. */
export function CustomerCard({
  customer: { name, phone, visits, noShows, ahead, before },
  canAdd,
  now,
  onChanged,
  onRemoved,
}: {
  customer: Customer;
  /** False while the salon takes no new appointments. */
  canAdd: boolean;
  now: Date;
  onChanged: () => void;
  onRemoved: () => void;
}) {
  const { id: anyId } = ahead[0] ?? before[0];
  const details = (a: CustomerAppointment) =>
    [
      a.serviceName,
      a.staffName,
      // A child on the parent's number, for example.
      a.customerName !== name && a.customerName,
    ]
      .filter(Boolean)
      .join(", ");

  return (
    <article className="rounded-3xl bg-surface p-5 ring-1 ring-line lg:grid lg:grid-cols-[17rem_1fr] lg:gap-8 lg:p-7">
      <div>
        <h2 className="font-display text-2xl leading-tight break-words">
          {name}
        </h2>
        {phone ? (
          <a
            href={`tel:${phone}`}
            className="-ml-2 inline-flex min-h-12 items-center px-2 text-lg font-semibold text-accent underline underline-offset-4"
          >
            {formatPhone(phone)}
          </a>
        ) : (
          <p className="mt-1 text-muted">
            Numarası yazılı değil. Aynı addaki kayıtlar birlikte görünür.
          </p>
        )}
        <p className="text-muted">
          {visits > 0 ? `${visits} kez geldi` : "Henüz gelmiş randevusu yok"}
        </p>
        {noShows > 0 && (
          <p className="font-semibold text-danger">{noShows} kez gelmedi</p>
        )}
      </div>

      <div className="mt-5 min-w-0 border-t border-line pt-5 lg:mt-0 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
        <h3 className="font-semibold">
          {ahead.length === 0
            ? "Gelecek randevusu yok"
            : ahead.length === 1
              ? "Gelecek randevusu"
              : "Gelecek randevuları"}
        </h3>
        {ahead.length > 0 && (
          <ul className="mt-2 space-y-5">
            {ahead.map((appointment) => (
              <li key={appointment.id}>
                <p className="text-lg font-semibold">
                  {formatDay(istanbulDate(new Date(appointment.startsAt)))}{" "}
                  {formatClock(appointment.startsAt)}
                </p>
                <p className="break-words">{details(appointment)}</p>
                <EntryActions
                  entry={{ ...appointment, kind: "appointment" }}
                  now={now}
                  from="musteriler"
                  onChanged={onChanged}
                />
              </li>
            ))}
          </ul>
        )}

        {canAdd && (
          <Link
            href={`/panel/randevu-ekle?musteri=${anyId}`}
            transitionTypes={["forward"]}
            className="mt-4 inline-flex min-h-12 items-center rounded-full bg-accent-soft px-5 font-semibold text-accent hover:ring-1 hover:ring-accent"
          >
            Yeni randevu
          </Link>
        )}

        {before.length > 0 && (
          <details className="unfold group mt-3">
            <summary className="inline-flex min-h-12 cursor-pointer list-none items-center font-semibold text-accent underline-offset-4 hover:underline [&::-webkit-details-marker]:hidden">
              Önceki randevuları&nbsp;
              <span className="group-open:hidden">göster</span>
              <span className="hidden group-open:inline">gizle</span>
            </summary>
            <ul className="space-y-3 pt-1">
              {before.map((appointment) => (
                <li key={appointment.id}>
                  <p className="font-semibold">
                    {formatPastDay(appointment.startsAt, now)}{" "}
                    {formatClock(appointment.startsAt)}
                    {appointment.status !== "booked" && (
                      <span
                        className={
                          appointment.status === "no_show"
                            ? "text-danger"
                            : "text-muted"
                        }
                      >
                        {appointment.status === "no_show"
                          ? ", gelmedi"
                          : ", iptal edildi"}
                      </span>
                    )}
                  </p>
                  <p className="break-words text-muted">
                    {details(appointment)}
                  </p>
                </li>
              ))}
            </ul>
          </details>
        )}
        <div className="mt-1">
          <RemoveCustomer
            appointmentId={anyId}
            hasUpcoming={ahead.length > 0}
            hasPhone={!!phone}
            onRemoved={onRemoved}
          />
        </div>
      </div>
    </article>
  );
}
