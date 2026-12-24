import Link from "next/link";
import { Loading, Scene } from "@/components/motion";
import { Sign } from "@/components/sign";
import { requireOwner } from "@/lib/require-owner";
import { PanelTabs } from "../panel-tabs";
import { OwnerSmsSwitch } from "./owner-sms-switch";

const sections = [
  {
    href: "/panel/ayarlar/hizmetler",
    title: "Hizmetler",
    detail: "Ad, süre ve fiyat",
  },
  {
    href: "/panel/ayarlar/ekip",
    title: "Ekip",
    detail: "Çalışanlar, yaptıkları hizmetler, saatleri ve izinleri",
  },
  {
    href: "/panel/ayarlar/saatler",
    title: "Salonun saatleri",
    detail: "Açılış, kapanış, mola ve tatil günleri",
  },
];

export default function SettingsPage() {
  return (
    <Scene>
      <PanelTabs current="/panel/ayarlar" />
      <Sign title="Ayarlar" />
      <Loading>
        <Content />
      </Loading>
    </Scene>
  );
}

async function Content() {
  const { db, member } = await requireOwner();
  const { data, error } = await db
    .from("salons")
    .select("owner_sms")
    .eq("id", member.salon.id)
    .single();
  if (error) throw new Error("Could not load settings");
  return (
    <>
      <ul className="sheet mt-6">
        {sections.map(({ href, title, detail }) => (
          <li key={href}>
            <Link
              href={href}
              transitionTypes={["forward"]}
              className="block px-4 py-4 hover:bg-accent-soft"
            >
              <span className="block text-lg font-semibold">{title}</span>
              <span className="text-muted">{detail}</span>
            </Link>
          </li>
        ))}
      </ul>
      <h2 className="mt-10 font-display text-2xl">Bildirimler</h2>
      <OwnerSmsSwitch isOn={data.owner_sms} />
      <p className="mt-3 text-muted">
        Çalışanlara yalnızca kendi randevuları için SMS gider. Siz bir randevuyu
        iptal ederseniz numarası kayıtlı müşteriye de haber verilir.
      </p>
    </>
  );
}
