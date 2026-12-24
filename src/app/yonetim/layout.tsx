import type { Metadata } from "next";
import { signOut } from "@/app/panel/actions";
import { Icon } from "@/components/icons";
import { Shell, ShellTitle } from "@/components/shell";
import { ShellLink, shellItem } from "@/components/shell-link";

export const metadata: Metadata = {
  title: "Site yönetimi",
  robots: { index: false },
};

export default function AdminLayout({ children }: LayoutProps<"/yonetim">) {
  return (
    <Shell
      menu={
        <>
          <ShellTitle title="Site yönetimi" who="Salon Randevu" />
          <nav aria-label="Menü" className="space-y-1">
            <ShellLink href="/yonetim" icon="shop">
              Salonlar
            </ShellLink>
            <ShellLink href="/yonetim/yeni" icon="plus">
              Salon ekle
            </ShellLink>
          </nav>
          <form action={signOut} className="mt-auto pt-8">
            <button type="submit" className={shellItem}>
              <Icon name="exit" />
              Çıkış yap
            </button>
          </form>
        </>
      }
    >
      {children}
    </Shell>
  );
}
