const paths = {
  calendar:
    "M4 9.5h16M8 3v4m8-4v4M5.5 5h13A1.5 1.5 0 0 1 20 6.5v12a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5v-12A1.5 1.5 0 0 1 5.5 5Z",
  income: "M4 20h16M7 20v-6m5 6V5m5 15v-9",
  settings:
    "M4 7h9m5 0h2M4 17h2m5 0h9M15.5 4.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5Zm-7 10a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5Z",
  scissors:
    "M8.2 8 20 18M8.2 16 20 6M6 3.5a3 3 0 1 1 0 6 3 3 0 0 1 0-6Zm0 11a3 3 0 1 1 0 6 3 3 0 0 1 0-6Z",
  team: "M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5M9 4.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7ZM16 5a3 3 0 0 1 0 6m2 4c1.9.7 3 2.5 3 5",
  clock: "M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17ZM12 7.5V12l3 2",
  shop: "M4 10v9.5h16V10M3 9l2-5h14l2 5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0ZM10 19.5V14h4v5.5",
  plus: "M12 5v14M5 12h14",
  exit: "M14 4.5H6v15h8M10.5 12H21m-3.5-3.5L21 12l-3.5 3.5",
  check: "m5 12.5 4.5 4.5L19 7.5",
};
export type IconName = keyof typeof paths;

/** A line drawing beside a word that already says the same. */
export function Icon({
  name,
  className = "size-6",
}: {
  name: IconName;
  className?: string;
}) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 fill-none stroke-current stroke-2 ${className}`}
    >
      <path d={paths[name]} pathLength={1} />
    </svg>
  );
}

/** The first letters of a name, where there is no photo. */
export function Initials({ name }: { name: string }) {
  return (
    <span
      aria-hidden
      className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent-soft font-bold text-accent"
    >
      {name
        .split(/\s+/)
        .slice(0, 2)
        .map((word) => word.charAt(0).toLocaleUpperCase("tr"))
        .join("")}
    </span>
  );
}
