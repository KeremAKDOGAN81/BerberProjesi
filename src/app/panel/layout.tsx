import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Salon paneli",
  robots: { index: false },
};

export default function PanelLayout({ children }: LayoutProps<"/panel">) {
  return children;
}
