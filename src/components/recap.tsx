/** What a form is about to do, filled in while it is being written. */
export function Recap({
  label,
  title,
  before,
  lines,
  isWideOnly = false,
}: {
  label: string;
  /** The time, or what is still missing for it. */
  title: string;
  /** What this takes the place of. */
  before?: string;
  lines: (string | false | undefined)[];
  /** On a phone the form itself is still in sight; its button should be too. */
  isWideOnly?: boolean;
}) {
  return (
    <section
      aria-label={label}
      className={`slip mb-5 px-5 py-4 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mb-0 lg:self-start lg:p-7 ${isWideOnly ? "max-lg:hidden" : ""}`}
    >
      {/* On a phone the old time takes the label's line, so nothing moves. */}
      <h2
        className={`font-semibold text-muted ${before ? "max-lg:sr-only" : ""}`}
      >
        {label}
      </h2>
      {before && (
        <p className="text-muted line-through decoration-1 lg:mt-1">{before}</p>
      )}
      {/* A new time comes in anew, so the eye finds what has changed. */}
      <p
        key={title}
        className="arrive mt-1 font-display text-xl leading-tight text-balance lg:text-3xl"
      >
        {title}
      </p>
      <ul className="mt-1 lg:mt-2">
        {lines.filter(Boolean).map((line) => (
          <li key={String(line)} className="break-words">
            {line}
          </li>
        ))}
      </ul>
    </section>
  );
}
