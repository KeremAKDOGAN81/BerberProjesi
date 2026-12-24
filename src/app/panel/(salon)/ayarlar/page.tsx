import Link from "next/link";
import { Loading, Scene } from "@/components/motion";
import { Icon } from "@/components/icons";
import { Sign } from "@/components/sign";
import { requireOwner } from "@/lib/require-owner";
import { PanelTabs } from "../panel-tabs";
import { OwnerSmsSwitch } from "./owner-sms-switch";
import { settingsSections } from "./settings-sections";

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
      <ul className="mt-6 divide-y divide-line overflow-clip rounded-[20px] ring-1 ring-line lg:mt-8 lg:grid lg:grid-cols-3 lg:gap-5 lg:divide-y-0 lg:overflow-visible lg:rounded-none lg:ring-0">
        {settingsSections.map(({ href, title, detail, icon }) => (
          <li key={href}>
            <Link
              href={href}
              transitionTypes={["forward"]}
              className="block px-4 py-4 hover:bg-accent-soft lg:h-full lg:rounded-3xl lg:bg-surface lg:p-7 lg:ring-1 lg:ring-line lg:hover:bg-surface lg:hover:ring-2 lg:hover:ring-accent"
            >
              <span className="mb-8 hidden size-13 items-center justify-center rounded-2xl bg-accent-soft text-accent lg:flex">
                <Icon name={icon} className="size-7" />
              </span>
              <span className="block text-lg font-semibold lg:font-display lg:text-2xl">
                {title}
              </span>
              <span className="text-muted">{detail}</span>
            </Link>
          </li>
        ))}
      </ul>
      <h2 className="mt-10 font-display text-2xl lg:mt-12">Bildirimler</h2>
      <OwnerSmsSwitch isOn={data.owner_sms} />
      <p className="mt-3 text-muted">
        Çalışanlara yalnızca kendi randevuları için SMS gider. Siz bir randevuyu
        iptal ederseniz numarası kayıtlı müşteriye de haber verilir.
      </p>
    </>
  );
}
