"use client";

import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { PanelTabs } from "../panel-tabs";
import { settingsSections } from "./settings-sections";

/** On a phone the pages below the first one have a way back instead. */
export function SettingsTabs() {
  return <TabsOn isFirstPage={useSelectedLayoutSegment() === null} />;
}

export function TabsOn({ isFirstPage }: { isFirstPage: boolean }) {
  return (
    <div className={isFirstPage ? undefined : "hidden lg:block"}>
      <PanelTabs current="/panel/ayarlar" />
    </div>
  );
}

/** Beside the open setting, on a computer. */
export function SettingsMenu() {
  return <MenuOn segment={useSelectedLayoutSegment()} />;
}

export function MenuOn({ segment }: { segment?: string | null }) {
  return (
    <ul className="space-y-1">
      {[
        { segment: null, href: "/panel/ayarlar", title: "Bildirimler" },
        ...settingsSections,
      ].map((item) => (
        <li key={item.href}>
          <Link
            href={item.href}
            aria-current={item.segment === segment ? "page" : undefined}
            className="flex min-h-12 items-center rounded-xl px-4 text-lg font-semibold text-muted hover:text-accent aria-[current]:bg-accent-soft aria-[current]:text-accent"
          >
            {item.title}
          </Link>
        </li>
      ))}
    </ul>
  );
}
