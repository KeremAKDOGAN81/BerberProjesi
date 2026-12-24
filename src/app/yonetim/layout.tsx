import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Site yönetimi",
  robots: { index: false },
};

export default function AdminLayout({ children }: LayoutProps<"/yonetim">) {
  return (
    <main className="mx-auto w-full max-w-lg flex-1 px-5 pt-8 pb-16">
      {children}
    </main>
  );
}
