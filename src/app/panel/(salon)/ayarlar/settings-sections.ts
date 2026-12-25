import type { IconName } from "@/components/icons";

export const settingsSections: {
  href: string;
  title: string;
  detail: string;
  icon: IconName;
}[] = [
  {
    href: "/panel/ayarlar/salon",
    title: "Salon bilgileri",
    detail: "Ad, telefon, adres ve Instagram",
    icon: "pin",
  },
  {
    href: "/panel/ayarlar/hizmetler",
    title: "Hizmetler",
    detail: "Ad, süre ve fiyat",
    icon: "scissors",
  },
  {
    href: "/panel/ayarlar/ekip",
    title: "Ekip",
    detail: "Çalışanlar, yaptıkları hizmetler, saatleri ve izinleri",
    icon: "team",
  },
  {
    href: "/panel/ayarlar/saatler",
    title: "Salonun saatleri",
    detail: "Açılış, kapanış, mola, tatil ve son dakika sınırı",
    icon: "clock",
  },
  {
    href: "/panel/ayarlar/afis",
    title: "Afiş ve QR kod",
    detail: "Dükkânın camına asın, müşteriler okutsun",
    icon: "code",
  },
];
