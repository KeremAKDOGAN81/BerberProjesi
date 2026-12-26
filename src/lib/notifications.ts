import type { SupabaseClient } from "@supabase/supabase-js";
import {
  cancelledText,
  confirmationText,
  movedText,
  shorten,
} from "./customer-sms";
import { formatClock, formatDay } from "./format";
import { istanbulDate } from "./istanbul-time";
import { loadOwnedSalonId } from "./panel-session";
import type { OwnerClients } from "./owner-schedule";
import { refuse, type SettingsResult } from "./settings-result";
import { reportProblem } from "./site-errors";
import { sendSms } from "./sms";
import { sendCountedSms, type SmsKind, smsProblem } from "./sms-usage";

export type AppointmentNews = {
  event: "booked" | "cancelled" | "moved";
  /** Nobody is told about what they did themselves. */
  by: "customer" | "owner";
  /** One person has one booked appointment at a time, so this names it too. */
  appointment: { id: string } | { staffId: string; startsAt: string };
  /** How it was before it moved. */
  from?: { staffId: string; startsAt: string };
};

type Person = {
  id: string;
  name: string;
  role: "owner" | "employee";
  is_active: boolean;
  user_id: string | null;
};
/** By phone number. */
type Messages = Map<string, { text: string; kind: SmsKind }>;

type Row = {
  staff_id: string;
  starts_at: string;
  customer_name: string;
  services: { name: string };
  salons: {
    id: string;
    name: string;
    slug: string;
    owner_sms: boolean;
    confirmation_sms: boolean;
    staff: Person[];
  };
  appointment_contacts: { phone: string }[];
};

/**
 * Tells the people concerned about an upcoming appointment: the employee it is
 * with, the owner if they want to know, and the customer when they are booked
 * or the salon moves or cancels it. Needs server rights. Never throws: the
 * appointment itself is already saved and must not seem to have failed.
 */
export async function notifyAppointment(
  db: SupabaseClient,
  news: AppointmentNews,
  { now = new Date(), send = sendSms } = {},
): Promise<void> {
  try {
    const { salonId, messages } = await prepare(db, news, now);
    const results = await Promise.allSettled(
      [...messages].map(([phone, { text, kind }]) =>
        sendCountedSms(db, { salonId, kind, now }, phone, text, send),
      ),
    );
    const missed = results.find((result) => result.status === "rejected");
    if (missed) {
      // The provider's error may quote the message, so keep it out of the log.
      await failed(db, "Notification SMS could not be sent", missed.reason);
    }
  } catch (cause) {
    await failed(db, "Notification could not be prepared", cause);
  }
}

async function failed(db: SupabaseClient, message: string, cause: unknown) {
  console.error(message);
  await reportProblem(db, {
    place: "sms-notification",
    ...smsProblem(cause, message),
  });
}

async function prepare(
  db: SupabaseClient,
  { event, by, appointment, from }: AppointmentNews,
  now: Date,
): Promise<{ salonId: string | null; messages: Messages }> {
  const messages: Messages = new Map();
  const query = db
    .from("appointments")
    .select(
      `staff_id, starts_at, customer_name, services(name),
       salons(id, name, slug, owner_sms, confirmation_sms,
         staff(id, name, role, is_active, user_id)),
       appointment_contacts(phone)`,
    )
    .eq("kind", "appointment")
    .eq("status", event === "cancelled" ? "cancelled" : "booked")
    .gt("starts_at", now.toISOString());
  const { data: row, error } = await (
    "id" in appointment
      ? query.eq("id", appointment.id)
      : query
          .eq("staff_id", appointment.staffId)
          .eq("starts_at", appointment.startsAt)
  ).maybeSingle<Row>();
  if (error) throw new Error("Could not load appointment");
  if (!row) return { salonId: null, messages };

  const { salons: salon } = row;
  const salonId = salon.id;
  const isNewTime =
    from && Date.parse(from.startsAt) !== Date.parse(row.starts_at);
  const isNewPerson = from && from.staffId !== row.staff_id;
  if (from && !isNewTime && !isNewPerson) return { salonId, messages };
  const assigned = salon.staff.find(({ id }) => id === row.staff_id);
  const recipients = salon.staff.filter(
    (person) =>
      person.is_active &&
      person.user_id &&
      (person.role === "owner"
        ? by === "customer" && salon.owner_sms
        : person.id === row.staff_id || person.id === from?.staffId),
  );
  const accounts = await db
    .from("panel_accounts")
    .select("user_id, phone")
    .in(
      "user_id",
      recipients.map((person) => person.user_id),
    );
  if (accounts.error) throw new Error("Could not load phone numbers");

  const when = (startsAt: string) =>
    `${formatDay(istanbulDate(new Date(startsAt)))} ${formatClock(startsAt)}`;
  const titleFor = (person: Person) => {
    if (event === "cancelled") return "Randevu iptal edildi";
    if (!from) return "Yeni randevu";
    if (person.id !== row.staff_id) return "Randevu başka çalışana geçti";
    return isNewPerson ? "Yeni randevu" : "Randevu saati değişti";
  };
  for (const person of recipients) {
    const phone = accounts.data.find(
      (a) => a.user_id === person.user_id,
    )?.phone;
    if (!phone) continue;
    const isAssigned = person.id === row.staff_id;
    const details = [
      // Whoever loses it knows it by its old time.
      when(from && !isAssigned ? from.startsAt : row.starts_at),
      row.services.name,
      shorten(row.customer_name, 30),
    ];
    if (assigned && !isAssigned) details.push(`çalışan ${assigned.name}`);
    if (from && isAssigned && !isNewPerson) {
      details.push(`eski saati ${when(from.startsAt)}`);
    }
    messages.set(phone, {
      text: `${titleFor(person)}: ${details.join(", ")}`,
      kind: "team",
    });
  }

  const customerPhone = row.appointment_contacts[0]?.phone;
  if (customerPhone && event === "booked" && salon.confirmation_sms) {
    messages.set(customerPhone, {
      text: confirmationText(salon, row.starts_at),
      kind: "confirmation",
    });
  }
  if (customerPhone && from) {
    messages.set(customerPhone, {
      text: movedText(salon, from.startsAt, {
        startsAt: row.starts_at,
        staffName: isNewPerson ? assigned?.name : undefined,
      }),
      kind: "change",
    });
  }
  if (customerPhone && event === "cancelled" && by === "owner") {
    messages.set(customerPhone, {
      text: cancelledText(salon, row.starts_at),
      kind: "change",
    });
  }
  return { salonId, messages };
}

/** Turns the owner's own SMS on or off. */
export async function setOwnerSms(
  { session, db }: OwnerClients,
  on: boolean,
): Promise<SettingsResult> {
  const salonId = await loadOwnedSalonId(session);
  if (!salonId) return refuse("not_allowed");
  if (typeof on !== "boolean") return refuse("invalid_request");
  const { error } = await db
    .from("salons")
    .update({ owner_sms: on })
    .eq("id", salonId);
  if (error) throw new Error(`Could not save setting (${error.code})`);
  return { ok: true };
}
