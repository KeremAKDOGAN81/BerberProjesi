"use client";

import { Failed } from "@/components/failed";
import { Sign } from "@/components/sign";
import { Stage } from "@/components/stage";

export default function SalonError({ retry }: { retry: () => void }) {
  return (
    <Stage aside={<Sign title="Sayfa açılamadı" />}>
      <Failed retry={retry}>
        Salonun bilgilerine şu anda ulaşılamıyor. Biraz sonra yeniden deneyin.
      </Failed>
    </Stage>
  );
}
