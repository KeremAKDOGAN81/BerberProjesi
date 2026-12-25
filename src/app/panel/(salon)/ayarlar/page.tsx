import Link from "next/link";
import { Loading, Scene } from "@/components/motion";
import { Icon } from "@/components/icons";
import { SaveSwitch } from "@/components/save-switch";
import { Sign } from "@/components/sign";
import { requireOwner } from "@/lib/require-owner";
import { submitOwnerSms } from "./notification-actions";
import { settingsSections } from "./settings-sections";

export default function SettingsPage() {
  return (
    <Scene>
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
    .select("owner_sms, confirmation_sms, reminder_sms")
    .eq("id", member.salon.id)
    .single();
  if (error) throw new Error("Could not load settings");
  return (
    <>
      <ul className="stagger mt-5 grid gap-3 lg:mt-8 lg:grid-cols-3 lg:gap-5">
        {settingsSections.map(({ href, title, detail, icon }) => (
          <li key={href}>
            <Link
              href={href}
              transitionTypes={["forward"]}
              className="lift flex h-full items-center gap-4 rounded-3xl bg-surface p-4 ring-1 ring-line hover:ring-2 hover:ring-accent lg:block lg:p-7"
            >
              <span className="flex size-13 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent lg:mb-8">
                <Icon name={icon} className="draw size-7" />
              </span>
              <span>
                <span className="block text-lg font-semibold lg:font-display lg:text-2xl">
                  {title}
                </span>
                <span className="text-muted">{detail}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <h2 className="mt-10 font-display text-2xl lg:mt-12">Bildirimler</h2>
      <SaveSwitch
        isOn={data.owner_sms}
        label="Bana SMS gelsin"
        detail="Müşteri randevu alınca ya da iptal edince"
        save={submitOwnerSms}
      />
      <p className="mt-3 text-muted">
        Çalışanlara yalnızca kendi randevuları için SMS gider.
      </p>
      <h3 className="mt-6 text-lg font-semibold">Müşterinize giden SMS’ler</h3>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-muted">
        {data.confirmation_sms && <li>Randevusu alınınca onay</li>}
        {data.reminder_sms && <li>Bir gün önce akşam hatırlatma</li>}
        <li>Randevusunu siz iptal ederseniz haber</li>
      </ul>
      <p className="mt-2 text-muted">
        Randevuyu siz ekliyorsanız müşterinin numarasını da yazın; numarası
        olmayana SMS gidemez.
      </p>
    </>
  );
}
