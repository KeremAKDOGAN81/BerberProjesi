import { formatPhone } from "@/lib/format";
import { Icon } from "./icons";

/** A customer's number, one tap away from calling. */
export function CallLink({ phone }: { phone: string }) {
  return (
    <a
      href={`tel:${phone}`}
      className="inline-flex min-h-12 items-center gap-2 rounded-full bg-surface pr-5 pl-4 font-semibold whitespace-nowrap text-accent ring-1 ring-line hover:ring-accent"
    >
      <Icon name="phone" className="size-5" />
      {formatPhone(phone)}
    </a>
  );
}
