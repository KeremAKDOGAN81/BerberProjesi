/** A line of a price list. */
export function PriceRow({
  name,
  detail,
  amount,
}: {
  name: string;
  detail: string;
  amount: string;
}) {
  return (
    <span className="flex w-full items-center justify-between gap-4">
      <span className="min-w-0">
        <span className="block text-xl font-bold break-words">{name}</span>
        <span className="text-muted">{detail}</span>
      </span>
      <span className="text-xl font-bold whitespace-nowrap">
        {amount}
      </span>
    </span>
  );
}
