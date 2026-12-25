"use client";

import { Failed } from "@/components/failed";
import { Sign } from "@/components/sign";
import { Stage } from "@/components/stage";

export default function SiteError({ retry }: { retry: () => void }) {
  return (
    <Stage aside={<Sign title="Sayfa açılamadı" />}>
      <Failed retry={retry}>
        Bir sorun oldu. İnternetinizi kontrol edip yeniden deneyin.
      </Failed>
    </Stage>
  );
}
