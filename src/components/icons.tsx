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
  phone:
    "M7.5 4H5a1.5 1.5 0 0 0-1.5 1.6A16 16 0 0 0 18.4 20.5a1.5 1.5 0 0 0 1.6-1.5v-2.6a1.5 1.5 0 0 0-1.1-1.4l-2.7-.8a1.5 1.5 0 0 0-1.5.4l-1 1a12.5 12.5 0 0 1-5.3-5.3l1-1a1.5 1.5 0 0 0 .4-1.5L9 5.1A1.5 1.5 0 0 0 7.5 4Z",
  pin: "M12 21c4.5-4.3 7-7.7 7-11a7 7 0 1 0-14 0c0 3.3 2.5 6.7 7 11Zm0-13.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5Z",
  camera:
    "M8 4h8a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4Zm4 4.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7ZM16.5 7.5h.01",
  code: "M4 4h6v6H4ZM14 4h6v6h-6ZM4 14h6v6H4ZM14 14h2.5v2.5M20 14v2.5M14 20h2.5M20 20h.01",
  search: "M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14Zm5 12 4.5 4.5",
  plus: "M12 5v14M5 12h14",
  play: "M8 5.5v13L18.5 12Z",
  exit: "M14 4.5H6v15h8M10.5 12H21m-3.5-3.5L21 12l-3.5 3.5",
  message:
    "M5.5 4.5h13A1.5 1.5 0 0 1 20 6v9a1.5 1.5 0 0 1-1.5 1.5H11L7 20v-3.5H5.5A1.5 1.5 0 0 1 4 15V6a1.5 1.5 0 0 1 1.5-1.5Z",
  alert: "M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17ZM12 8v4.5M12 16h.01",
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

/** Points on; turned round it points back, turned down it opens something. */
export function Chevron({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 10 16"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`h-3.5 w-2.5 shrink-0 fill-none stroke-current stroke-2 ${className}`}
    >
      <path d="m2 2 6 6-6 6" />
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
