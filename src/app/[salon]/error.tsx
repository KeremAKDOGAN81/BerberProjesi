"use client";

import { Sign } from "@/components/sign";
import { Stage } from "@/components/stage";

export default function SalonError({ retry }: { retry: () => void }) {
  return (
    <Stage aside={<Sign title="Sayfa açılamadı" />}>
      <p className="mt-4 text-lg lg:text-2xl">
        Salonun bilgilerine şu anda ulaşılamıyor. Biraz sonra yeniden deneyin.
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-6 min-h-14 w-full lg:w-fit rounded-full bg-accent px-6 text-lg font-semibold text-white hover:bg-accent-strong"
      >
        Yeniden dene
      </button>
    </Stage>
  );
}
