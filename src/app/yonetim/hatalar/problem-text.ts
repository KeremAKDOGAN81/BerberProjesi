/** The longest beginning wins, so the narrower ones come first. */
const places: [string, string][] = [
  ["sms-code", "Onay kodu SMS’i"],
  ["sms-notification", "Bildirim SMS’i"],
  ["sms-reminder", "Hatırlatma SMS’i"],
  ["/api/reminders", "Hatırlatma SMS’i"],
  ["/api/slots", "Boş saatler"],
  ["/[salon]/randevum", "Randevum sayfası"],
  ["/[salon]", "Salon sayfası"],
  ["/panel/giris", "Panel girişi"],
  ["/panel", "Salon paneli"],
  ["/yonetim", "Site yönetimi"],
];

export function placeText(place: string): string {
  if (place === "/") return "Tanıtım sayfası";
  return places.find(([start]) => place.startsWith(start))?.[1] ?? place;
}

const doing: Record<string, string> = {
  render: "Sayfa açılırken",
  action: "Bir düğmeye basılınca",
  send: "Gönderilemedi",
  setting: "Ayar eksik",
  limit: "Günlük SMS sınırı doldu",
};

export function doingText(kind: string): string {
  return doing[kind] ?? "Arka planda";
}
