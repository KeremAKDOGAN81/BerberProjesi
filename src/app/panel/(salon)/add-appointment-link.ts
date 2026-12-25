/** The form for a new appointment, with an empty hour already filled in. */
export function addAppointmentLink(
  date: string,
  staffId: string,
  time: string,
): string {
  return `/panel/randevu-ekle?${new URLSearchParams({
    gun: date,
    kisi: staffId,
    saat: time,
  })}`;
}
