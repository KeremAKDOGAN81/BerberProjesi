import { FreshForm } from "@/components/fresh-form";
import { Loading, Scene } from "@/components/motion";
import { Section } from "@/components/section";
import { PanelHead } from "@/components/panel-head";
import { loadHoursSettings } from "@/lib/hours-settings";
import { istanbulDate } from "@/lib/istanbul-time";
import { loadMinNotice, noticeChoices } from "@/lib/min-notice";
import { requireOwner } from "@/lib/require-owner";
import { HoursSections } from "../hours-sections";
import { NoticeForm } from "./notice-form";
import { noticeText } from "./notice-text";

export default function SalonHoursPage() {
  return (
    <Scene>
      <PanelHead
        title="Salonun saatleri"
        back={{ href: "/panel/ayarlar", label: "Ayarlar" }}
      />
      <Loading>
        <Content />
      </Loading>
    </Scene>
  );
}

async function Content() {
  const { db, member } = await requireOwner();
  const [hours, notice] = await Promise.all([
    loadHoursSettings(db, member.salon.id, null),
    loadMinNotice(db, member.salon.id),
  ]);
  return (
    <>
      <p className="max-w-prose text-muted">
        Bütün çalışanlar için geçerlidir. Bir çalışanın saati farklıysa onu Ekip
        sayfasından ayarlayın.
      </p>
      <FreshForm>
        <div className="sheet mt-4">
          <HoursSections
            staffId={null}
            hours={hours}
            today={istanbulDate(new Date())}
          />
          <Section
            title="Son dakika randevuları"
            detail={
              notice
                ? `Müşteri en geç ${noticeText(notice)} önce alabilir`
                : "Müşteri boş saati son ana kadar alabilir"
            }
          >
            <NoticeForm minutes={notice} choices={noticeChoices} />
          </Section>
        </div>
      </FreshForm>
    </>
  );
}
