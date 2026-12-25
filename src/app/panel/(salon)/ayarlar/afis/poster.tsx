"use client";

import { primaryButton, secondaryButton } from "@/components/form";

const PICTURE = "/panel/ayarlar/afis/resim";

/** One picture for all: what is seen here is what is printed. */
export function Poster({ slug, address }: { slug: string; address: string }) {
  function print() {
    const root = document.documentElement;
    // Tells the print styles to leave out everything but the poster.
    root.dataset.print = "poster";
    window.addEventListener("afterprint", () => delete root.dataset.print, {
      once: true,
    });
    window.print();
  }

  return (
    <div className="mt-6 lg:flex lg:items-start lg:gap-12">
      {/* eslint-disable-next-line @next/next/no-img-element -- drawn for this visitor, nothing to optimise */}
      <img
        src={PICTURE}
        width={1654}
        height={2339}
        alt={`QR kodlu afiş. Kod ${address} adresini açar.`}
        className="poster rise-in h-auto w-full rounded-3xl bg-accent lg:w-96"
      />
      <div className="mt-6 grid gap-3 lg:mt-0 lg:w-80">
        <button type="button" onClick={print} className={primaryButton}>
          Yazdır
        </button>
        <a
          href={PICTURE}
          download={`${slug}-afis.png`}
          className={`flex items-center justify-center ${secondaryButton}`}
        >
          Resmi indir
        </a>
        <p className="mt-2 text-muted">
          Yazıcınız yoksa resmi indirip kırtasiyeye gönderin. A4 boyutundadır.
        </p>
      </div>
    </div>
  );
}
