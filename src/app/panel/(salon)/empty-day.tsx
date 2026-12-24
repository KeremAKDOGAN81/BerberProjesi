"use client";

import Link from "next/link";
import { useState } from "react";

/** A day without entries. Owners can send customers their booking page. */
export function EmptyDay({
  isPast,
  salon,
}: {
  isPast: boolean;
  /** Given to owners only. */
  salon?: { name: string; slug: string };
}) {
  const [copied, setCopied] = useState<string>();

  async function share({ name, slug }: { name: string; slug: string }) {
    const url = `${window.location.origin}/${slug}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${name} randevu`, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied("Bağlantı kopyalandı.");
    } catch (error) {
      // Closing the share sheet is not a failure.
      if (error instanceof DOMException && error.name === "AbortError") return;
      setCopied(url);
    }
  }

  return (
    <div className="rounded-[28px] border-2 border-dashed border-line bg-surface px-6 py-8 text-center lg:mb-8 lg:flex lg:flex-wrap lg:items-center lg:gap-x-6 lg:rounded-2xl lg:border-0 lg:bg-accent-soft lg:py-4 lg:text-left">
      <h3 className="font-display text-2xl">
        {isPast ? "Bu gün randevu yoktu" : "Henüz randevu yok"}
      </h3>
      {!isPast && salon && (
        <>
          <p className="mt-2 text-muted text-balance lg:mt-0 lg:mr-auto">
            Müşterileriniz randevu sayfanızdan kendileri saat seçebilir.
          </p>
          <button
            type="button"
            onClick={() => share(salon)}
            className="mt-5 min-h-12 rounded-full bg-accent-soft px-6 font-semibold text-accent hover:ring-1 hover:ring-accent lg:mt-0 lg:bg-surface"
          >
            Sayfanızı paylaşın
          </button>
          <p role="status" className="mt-2 break-all text-muted empty:hidden">
            {copied}
          </p>
          <Link
            href={`/${salon.slug}`}
            className="mt-1 inline-flex min-h-12 items-center px-3 font-semibold text-accent underline-offset-4 hover:underline lg:hidden"
          >
            Sayfayı görün
          </Link>
        </>
      )}
    </div>
  );
}
