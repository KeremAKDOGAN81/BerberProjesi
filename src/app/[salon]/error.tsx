"use client";

export default function SalonError({ retry }: { retry: () => void }) {
  return (
    <main className="mx-auto w-full max-w-lg flex-1 px-5 pt-8 pb-16">
      <h1 className="text-3xl font-bold">Sayfa açılamadı</h1>
      <p className="mt-4 text-lg">
        Salonun bilgilerine şu anda ulaşılamıyor. Biraz sonra yeniden deneyin.
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-6 min-h-14 w-full rounded-xl bg-accent px-6 text-lg font-semibold text-white hover:bg-accent-strong"
      >
        Yeniden dene
      </button>
    </main>
  );
}
