import Link from "next/link";
import { Loading, Scene } from "@/components/motion";
import { Chevron, Icon } from "@/components/icons";
import { SaveSwitch } from "@/components/save-switch";
import { PanelHead } from "@/components/panel-head";
import { requireOwner } from "@/lib/require-owner";
import { submitOwnerSms } from "./notification-actions";
import { settingsSections } from "./settings-sections";

export default function SettingsPage() {
  return (
    <Scene>
      <PanelHead title="Ayarlar" />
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
    .select("owner_sms, confirmation_sms, reminder_sms")
    .eq("id", member.salon.id)
    .single();
  if (error) throw new Error("Could not load settings");
  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:items-start lg:gap-10">
      <ul className="sheet stagger">
        {settingsSections.map(({ href, title, detail, icon }) => (
          <li key={href}>
            <Link
              href={href}
              transitionTypes={["forward"]}
              className="slide-on flex items-center gap-4 p-4 hover:bg-accent-soft lg:gap-5 lg:px-6 lg:py-5"
            >
              <Icon name={icon} className="draw size-7 text-accent" />
              <span className="min-w-0 flex-1">
                <span className="block text-lg leading-snug font-semibold">
                  {title}
                </span>
                <span className="text-muted">{detail}</span>
              </span>
              <Chevron className="text-accent" />
            </Link>
          </li>
        ))}
      </ul>
      <section>
        <h2 className="mt-10 font-display text-2xl lg:mt-0">Bildirimler</h2>
        <SaveSwitch
          isOn={data.owner_sms}
          label="Bana SMS gelsin"
          detail="Müşteri randevu alınca ya da iptal edince"
          save={submitOwnerSms}
        />
        <p className="mt-3 text-muted">
          Çalışanlara yalnızca kendi randevuları için SMS gider.
        </p>
        <h3 className="mt-6 text-lg font-semibold">
          Müşterinize giden SMS’ler
        </h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-muted">
          {data.confirmation_sms && <li>Randevusu alınınca onay</li>}
          {data.reminder_sms && <li>Bir gün önce akşam hatırlatma</li>}
          <li>Randevusunu siz iptal ederseniz haber</li>
        </ul>
        <p className="mt-2 text-muted">
          Randevuyu siz ekliyorsanız müşterinin numarasını da yazın; numarası
          olmayana SMS gidemez.
        </p>
      </section>
    </div>
  );
}
