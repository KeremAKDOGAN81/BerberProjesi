import { formatDay, formatPhone } from "@/lib/format";
import { normalizePhone } from "@/lib/phone";
import { daysLeft } from "@/lib/subscription";

/** From this many days on the owner is told that the end is near. */
const WARNING_DAYS = 7;

/** Tells the owner that the subscription has ended or is about to. */
export function SubscriptionNotice({
  salon: { subscriptionActive, subscriptionEndsOn: endsOn },
  now,
}: {
  salon: { subscriptionActive: boolean; subscriptionEndsOn: string | null };
  now: Date;
}) {
  if (subscriptionActive && (!endsOn || daysLeft(endsOn, now) > WARNING_DAYS)) {
    return null;
  }
  // Shown only once a number for salon owners has been decided.
  const contact = normalizePhone(process.env.CONTACT_PHONE ?? "");
  return (
    <div
      className={`mb-5 rounded-xl bg-surface px-4 py-3 ring-1 ${subscriptionActive ? "ring-accent" : "text-danger ring-danger"}`}
    >
      <p>
        {subscriptionActive && endsOn ? (
          <>
            <strong>Aboneliğinizin son günü {formatDay(endsOn)}.</strong>{" "}
            Yenilenmezse ertesi gün yeni randevu alınmaz, kayıtlarınız durur.
          </>
        ) : (
          "Aboneliğiniz kapalı, yeni randevu alınmıyor. Kayıtlarınız duruyor."
        )}
      </p>
      {contact && (
        <a
          href={`tel:${contact}`}
          className="inline-flex min-h-12 items-center font-semibold text-accent underline underline-offset-4"
        >
          Yenilemek için arayın: {formatPhone(contact)}
        </a>
      )}
    </div>
  );
}
