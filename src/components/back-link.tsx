import Link from "next/link";

export function BackLink({
  href,
  children,
}: {
  href: string;
  children: string;
}) {
  return (
    <Link
      href={href}
      transitionTypes={["back"]}
      className="mt-3 flex min-h-12 items-center justify-center font-semibold lg:mt-0 lg:justify-start text-accent underline-offset-4 hover:underline"
    >
      {children}
    </Link>
  );
}
