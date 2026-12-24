import { Suspense } from "react";
import { MenuOn, SettingsMenu, SettingsTabs, TabsOn } from "./settings-nav";

/** On a computer the list of settings stays beside the one that is open. */
export default function SettingsLayout({
  children,
}: LayoutProps<"/panel/ayarlar">) {
  return (
    <>
      <Suspense fallback={<TabsOn isFirstPage={false} />}>
        <SettingsTabs />
      </Suspense>
      <div className="lg:mt-10 lg:grid lg:grid-cols-[17rem_1fr] lg:items-start lg:gap-14">
        <nav
          aria-label="Ayarlar"
          className="hidden lg:sticky lg:top-10 lg:block"
        >
          <Suspense fallback={<MenuOn />}>
            <SettingsMenu />
          </Suspense>
        </nav>
        <div className="min-w-0 lg:max-w-2xl">{children}</div>
      </div>
    </>
  );
}
