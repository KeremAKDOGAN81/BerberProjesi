import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/app/panel/actions";
import { Icon } from "@/components/icons";
import { Shell, ShellTitle } from "@/components/shell";
import { ShellLink, shellItem } from "@/components/shell-link";
import { openPanel } from "@/lib/open-panel";
import { settingsSections } from "./ayarlar/settings-sections";

export default function SalonPanelLayout({ children }: LayoutProps<"/panel">) {
  return (
    <Shell
      menu={
        <Suspense>
          <Menu />
        </Suspense>
      }
    >
      {children}
    </Shell>
  );
}

/** Only shows the way; every page checks for itself who may open it. */
async function Menu() {
  const { session } = await openPanel();
  const member = session?.member;
  if (!member) return null;
  const isOwner = member.role === "owner";
  return (
    <>
      <ShellTitle
        title={member.salon.name}
        who={`${member.name}, ${isOwner ? "salon sahibi" : "çalışan"}`}
      />
      <nav aria-label="Menü" className="space-y-1">
        <ShellLink
          href="/panel"
          icon="calendar"
          within={["/panel/randevu-ekle", "/panel/saat-kapat"]}
        >
          Takvim
        </ShellLink>
        {isOwner && (
          <>
            <ShellLink href="/panel/gelir" icon="income">
              Gelir
            </ShellLink>
            <ShellLink href="/panel/ayarlar" icon="settings">
              Ayarlar
            </ShellLink>
            <div className="space-y-1 pl-5">
              {settingsSections.map(({ href, title, icon }) => (
                <ShellLink key={href} href={href} icon={icon} within={[href]}>
                  {title}
                </ShellLink>
              ))}
            </div>
          </>
        )}
      </nav>
      <div className="mt-auto space-y-1 pt-8">
        <Link href={`/${member.salon.slug}`} className={shellItem}>
          <Icon name="shop" />
          Salon sayfası
        </Link>
        <form action={signOut}>
          <button type="submit" className={shellItem}>
            <Icon name="exit" />
            Çıkış yap
          </button>
        </form>
      </div>
    </>
  );
}
