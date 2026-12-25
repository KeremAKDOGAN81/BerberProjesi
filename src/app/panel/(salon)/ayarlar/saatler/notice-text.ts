export function noticeText(minutes: number): string {
  if (minutes === 0) return "Sınır yok";
  if (minutes < 60) return `${minutes} dakika`;
  return minutes < 1440 ? `${minutes / 60} saat` : `${minutes / 1440} gün`;
}
