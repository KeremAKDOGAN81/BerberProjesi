import { Icon, type IconName } from "@/components/icons";
import { formatPhone } from "@/lib/format";
import {
  directionsUrl,
  instagramUrl,
  type SalonContact,
} from "@/lib/salon-contact";

/** Where the shop is and how to reach it. */
export function Contact({
  salonName,
  contact: { phone, address, instagram },
  className,
}: {
  salonName: string;
  contact: SalonContact;
  className?: string;
}) {
  if (!phone && !address && !instagram) return null;
  return (
    <section className={className}>
      <h2 className="font-display text-2xl">Bize ulaşın</h2>
      <ul className="mt-2 divide-y divide-line">
        {phone && (
          <Way
            icon="phone"
            href={`tel:${phone}`}
            title={formatPhone(phone)}
            detail="Salonu ara"
          />
        )}
        {address && (
          <Way
            icon="pin"
            href={directionsUrl(salonName, address)}
            title={address}
            detail="Yol tarifi al"
          />
        )}
        {instagram && (
          <Way
            icon="camera"
            href={instagramUrl(instagram)}
            title={`@${instagram}`}
            detail="Instagram"
          />
        )}
      </ul>
    </section>
  );
}

function Way({
  icon,
  href,
  title,
  detail,
}: {
  icon: IconName;
  href: string;
  title: string;
  detail: string;
}) {
  return (
    <li>
      <a
        href={href}
        // The booking form stays open behind another site.
        {...(!href.startsWith("tel:") && {
          target: "_blank",
          rel: "noreferrer",
        })}
        className="slide-on flex items-center gap-4 py-3 hover:text-accent"
      >
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent">
          <Icon name={icon} />
        </span>
        <span className="min-w-0">
          <span className="block text-lg leading-snug font-semibold break-words">
            {title}
          </span>
          <span className="text-muted">{detail}</span>
        </span>
      </a>
    </li>
  );
}
