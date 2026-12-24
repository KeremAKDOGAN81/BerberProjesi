"use client";

import { Sign } from "@/components/sign";
export default function SalonError({ retry }: { retry: () => void }) {
  return (
    <main className="mx-auto w-full max-w-lg lg:max-w-5xl flex-1 px-5 pt-8 lg:pt-14 pb-16">
      <Sign title="Sayfa açılamadı" />
      <p className="mt-4 text-lg">
        Salonun bilgilerine şu anda ulaşılamıyor. Biraz sonra yeniden deneyin.
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-6 min-h-14 w-full lg:w-fit rounded-full bg-accent px-6 text-lg font-semibold text-white hover:bg-accent-strong"
      >
        Yeniden dene
      </button>
    </main>
  );
}
