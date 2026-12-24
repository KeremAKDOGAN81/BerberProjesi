import type { HoursSettings } from "@/lib/hours-settings";
import { BreaksEditor } from "./breaks-editor";
import { Section } from "@/components/section";
import { TimeOffEditor } from "./time-off-editor";
import { WeekHoursForm } from "./week-hours-form";

/** Hours, breaks and days off of one person, or of the salon. */
export function HoursSections({
  staffId,
  hours: { week, breaks, timeOff },
  today,
}: {
  staffId: string | null;
  hours: HoursSettings;
  today: string;
}) {
  const openDays = week.filter((day) => day.mode === "open").length;
  const hoursDetail = !staffId
    ? openDays
      ? `Haftada ${openDays} gün açık`
      : "Hiçbir gün açık değil, randevu alınamaz"
    : week.every((day) => day.mode === "default")
      ? "Salonun saatleriyle aynı"
      : "Kendine özel saatleri var";
  return (
    <>
      <Section title="Çalışma saatleri" detail={hoursDetail}>
        <WeekHoursForm staffId={staffId} week={week} />
      </Section>
      <Section
        title="Molalar"
        detail={
          breaks.length
            ? breaks.map((b) => `${b.from} - ${b.to}`).join(", ")
            : staffId
              ? "Salonun molaları dışında mola yok"
              : "Mola yok"
        }
      >
        <BreaksEditor staffId={staffId} breaks={breaks} />
      </Section>
      <Section
        title={staffId ? "İzinler" : "Tatil günleri"}
        detail={
          timeOff.length
            ? `${timeOff.length} kayıt var`
            : staffId
              ? "Yaklaşan izin yok"
              : "Yaklaşan tatil yok"
        }
      >
        <TimeOffEditor staffId={staffId} timeOff={timeOff} today={today} />
      </Section>
    </>
  );
}
