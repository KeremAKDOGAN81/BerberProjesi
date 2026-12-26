import type { Metadata } from "next";
import { signOut } from "@/app/panel/actions";
import { AccountMenu } from "@/components/account-menu";
import { Icon } from "@/components/icons";
import { Shell, ShellHead, ShellTabs, ShellTitle } from "@/components/shell";
import {
  drawerItem,
  ShellLink,
  shellItem,
  ShellTab,
} from "@/components/shell-link";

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
            <ShellLink href="/yonetim/sms" icon="message">
              SMS
            </ShellLink>
            <ShellLink href="/yonetim/hatalar" icon="alert">
              Hatalar
            </ShellLink>
          </nav>
          <div className="mt-auto pt-8">
            <SignOut className={shellItem} />
          </div>
        </>
      }
      head={
        <ShellHead
          title="Site yönetimi"
          who="Salon Randevu"
          account={
            <AccountMenu name="Site yöneticisi" role="Salon Randevu">
              <SignOut className={drawerItem} />
            </AccountMenu>
          }
        />
      }
      tabs={
        <ShellTabs>
          <ShellTab href="/yonetim" icon="shop">
            Salonlar
          </ShellTab>
          <ShellTab href="/yonetim/yeni" icon="plus">
            Salon ekle
          </ShellTab>
          <ShellTab href="/yonetim/sms" icon="message">
            SMS
          </ShellTab>
          <ShellTab href="/yonetim/hatalar" icon="alert">
            Hatalar
          </ShellTab>
        </ShellTabs>
      }
    >
      {children}
    </Shell>
  );
}

function SignOut({ className }: { className: string }) {
  return (
    <form action={signOut}>
      <button type="submit" className={className}>
        <Icon name="exit" />
        Çıkış yap
      </button>
    </form>
  );
}
