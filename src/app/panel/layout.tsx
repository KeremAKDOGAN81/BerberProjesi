import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Salon paneli",
  robots: { index: false },
};

export default function PanelLayout({ children }: LayoutProps<"/panel">) {
  return (
    <main className="mx-auto w-full max-w-lg flex-1 px-5 pt-8 pb-16">
      {children}
    </main>
  );
}
