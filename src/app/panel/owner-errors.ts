import type { OwnerError } from "@/lib/owner-schedule";

export const ownerErrorText: Record<OwnerError | "failed", string> = {
  not_allowed: "Bu işlemi yalnızca salon sahibi yapabilir.",
  invalid_request: "Seçiminiz alınamadı. Sayfayı yenileyip yeniden deneyin.",
  invalid_name: "Müşterinin adını yazın.",
  invalid_phone: "Numarayı 05XX XXX XX XX biçiminde yazın ya da boş bırakın.",
  invalid_date: "Bugün ya da sonraki bir gün seçin.",
  invalid_time: "Saati kontrol edin. Bitiş, başlangıçtan sonra olmalı.",
  salon_closed: "Aboneliğiniz kapalı olduğu için yeni randevu eklenemiyor.",
  not_offered: "Bu çalışan bu hizmeti yapmıyor. Başka bir çalışan seçin.",
  conflict:
    "Bu saatlerde başka bir randevu ya da kapatılmış saat var. Başka bir saat seçin.",
  changed: "Bu kayıt az önce değişti. Takvimin güncel hâline bakın.",
  failed: "Kaydedilemedi. İnternet bağlantınızı kontrol edip yeniden deneyin.",
};
