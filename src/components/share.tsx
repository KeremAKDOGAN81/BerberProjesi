/** How much of the total one line brings in. */
export function Share({ of }: { of: number }) {
  const percent = Math.round(of * 100);
  return (
    <span
      title={`Toplamın %${percent} kadarı`}
      className="mt-2 flex items-center gap-3"
    >
      <span className="h-2 flex-1 rounded-r-sm bg-accent-soft">
        <span
          className="grow block h-full rounded-r-sm bg-accent"
          style={{ width: `${of * 100}%` }}
        />
      </span>
      <span className="w-11 text-right text-muted">%{percent}</span>
    </span>
  );
}
