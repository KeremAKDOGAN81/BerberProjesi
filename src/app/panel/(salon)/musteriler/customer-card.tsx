import Link from "next/link";
import { CallLink } from "@/components/call-link";
import { Initials } from "@/components/icons";
import type { Customer, CustomerAppointment } from "@/lib/customers";
import { formatClock, formatDay, formatPastDay } from "@/lib/format";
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
        <div className="flex items-center gap-4">
          <Initials name={name} />
          <h2 className="min-w-0 font-display text-2xl leading-tight break-words">
            {name}
          </h2>
        </div>
        <p className="mt-3 flex flex-wrap gap-x-4 text-muted">
          <span>
            {visits > 0 ? `${visits} kez geldi` : "Henüz gelmiş randevusu yok"}
          </span>
          {noShows > 0 && (
            <strong className="font-semibold text-danger">
              {noShows} kez gelmedi
            </strong>
          )}
        </p>
        <div className="mt-3">
          {phone ? (
            <CallLink phone={phone} />
          ) : (
            <p className="text-muted">
              Numarası yazılı değil. Aynı addaki kayıtlar birlikte görünür.
            </p>
          )}
        </div>
      </div>

      <div className="mt-5 min-w-0 lg:mt-0">
        <section className="rounded-2xl bg-accent-soft p-4 lg:p-5">
          <h3 className="text-muted">
            {ahead.length === 0
              ? "Gelecek randevusu yok"
              : ahead.length === 1
                ? "Gelecek randevusu"
                : "Gelecek randevuları"}
          </h3>
          {ahead.length > 0 && (
            <ul className="mt-1 divide-y divide-foreground/10">
              {ahead.map((appointment) => (
                <li
                  key={appointment.id}
                  className="py-4 first:pt-0 last:pb-0 xl:flex xl:items-center xl:justify-between xl:gap-6"
                >
                  <div className="min-w-0">
                    <p className="text-lg font-bold">
                      {formatDay(istanbulDate(new Date(appointment.startsAt)))}{" "}
                      {formatClock(appointment.startsAt)}
                    </p>
                    <p className="break-words">{details(appointment)}</p>
                  </div>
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
        </section>

        <div className="mt-3 flex flex-wrap items-start gap-x-6 gap-y-1">
          {canAdd && (
            <Link
              href={`/panel/randevu-ekle?musteri=${anyId}`}
              transitionTypes={["forward"]}
              className="inline-flex min-h-12 items-center rounded-full bg-accent px-6 font-semibold text-white hover:bg-accent-strong"
            >
              Yeni randevu
            </Link>
          )}
          {before.length > 0 && (
            <details className="unfold group open:w-full">
              <summary className="inline-flex min-h-12 cursor-pointer list-none items-center font-semibold text-accent underline-offset-4 hover:underline [&::-webkit-details-marker]:hidden">
                Önceki randevuları&nbsp;
                <span className="group-open:hidden">göster</span>
                <span className="hidden group-open:inline">gizle</span>
              </summary>
              <ul className="space-y-3 pt-1 pb-2">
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
