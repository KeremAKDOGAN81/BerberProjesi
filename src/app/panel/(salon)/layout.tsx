import Link from "next/link";
import { signOut } from "@/app/panel/actions";
import { AccountMenu } from "@/components/account-menu";
import { Icon, type IconName } from "@/components/icons";
import { Shell, ShellHead, ShellTabs, ShellTitle } from "@/components/shell";
import {
  drawerItem,
  ShellLink,
  shellItem,
  ShellTab,
} from "@/components/shell-link";
import { openPanel } from "@/lib/open-panel";
import { settingsSections } from "./ayarlar/settings-sections";

export default function SalonPanelLayout({ children }: LayoutProps<"/panel">) {
  return (
    <Shell menu={<Menu />} head={<Head />} tabs={<Tabs />}>
      {children}
    </Shell>
  );
}

// These only show the way; every page checks for itself who may open it.

const calendar: { href: string; icon: IconName; within: string[] } = {
  href: "/panel",
  icon: "calendar",
  within: [
    "/panel/randevu-ekle",
    "/panel/randevu-tasi",
    "/panel/saat-kapat",
    "/panel/izinli-randevular",
  ],
};

async function loadViewer() {
  const { session } = await openPanel();
  const member = session?.member;
  if (!member) return null;
  const isOwner = member.role === "owner";
  return { ...member, isOwner, job: isOwner ? "Salon sahibi" : "Çalışan" };
}

async function Menu() {
  const viewer = await loadViewer();
  if (!viewer) return null;
  return (
    <>
      <ShellTitle
        title={viewer.salon.name}
        who={`${viewer.name}, ${viewer.job.toLocaleLowerCase("tr")}`}
      />
      <nav aria-label="Menü" className="space-y-1">
        <ShellLink {...calendar}>Takvim</ShellLink>
        {viewer.isOwner && (
          <>
            <ShellLink href="/panel/musteriler" icon="search">
              Müşteriler
            </ShellLink>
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
        <AccountLinks slug={viewer.salon.slug} className={shellItem} />
      </div>
    </>
  );
}

async function Head() {
  const viewer = await loadViewer();
  if (!viewer) return null;
  return (
    <ShellHead
      title={viewer.salon.name}
      who={`${viewer.name}, ${viewer.job.toLocaleLowerCase("tr")}`}
      account={
        <AccountMenu
          name={viewer.name}
          role={`${viewer.job}, ${viewer.salon.name}`}
        >
          <AccountLinks slug={viewer.salon.slug} className={drawerItem} />
        </AccountMenu>
      }
    />
  );
}

/** Employees have the calendar only, so nothing to switch between. */
async function Tabs() {
  const viewer = await loadViewer();
  if (!viewer?.isOwner) return null;
  return (
    <ShellTabs>
      <ShellTab {...calendar}>Takvim</ShellTab>
      <ShellTab href="/panel/musteriler" icon="search">
        Müşteriler
      </ShellTab>
      <ShellTab href="/panel/gelir" icon="income">
        Gelir
      </ShellTab>
      <ShellTab
        href="/panel/ayarlar"
        icon="settings"
        within={["/panel/ayarlar"]}
      >
        Ayarlar
      </ShellTab>
    </ShellTabs>
  );
}

function AccountLinks({
  slug,
  className,
}: {
  slug: string;
  className: string;
}) {
  return (
    <>
      <Link href={`/${slug}`} className={className}>
        <Icon name="shop" />
        Salon sayfası
      </Link>
      <form action={signOut}>
        <button type="submit" className={className}>
          <Icon name="exit" />
          Çıkış yap
        </button>
      </form>
    </>
  );
}
