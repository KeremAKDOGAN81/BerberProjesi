"use client";

import { useLenis } from "lenis/react";
import { useRef } from "react";
import { Icon } from "@/components/icons";

/** The film about the product. Nothing of it loads before it is asked for. */
export function Film() {
  const dialog = useRef<HTMLDialogElement>(null);
  const film = useRef<HTMLVideoElement>(null);
  const lenis = useLenis();

  function open() {
    const video = film.current;
    if (!video) return;
    const isUpright = window.matchMedia("(orientation: portrait)").matches;
    const name = isUpright ? "/tanitim-dikey" : "/tanitim-yatay";
    video.poster = `${name}.jpg`;
    video.src = `${name}.mp4`;
    dialog.current?.showModal();
    // The page behind it stays where it was.
    lenis?.stop();
    // Within the tap itself, or a browser would not play the sound. If it
    // refuses all the same, the film waits with its own play button.
    video.play().catch(() => {});
  }

  /** However it was closed: button, Escape or the phone's back button. */
  function stop() {
    lenis?.start();
    film.current?.pause();
    film.current?.removeAttribute("src");
    // Without this the rest would still be downloaded.
    film.current?.load();
  }

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={open}
        className="flex min-h-14 items-center justify-center gap-2.5 rounded-full px-7 text-lg font-semibold ring-1 ring-white hover:bg-white/10"
      >
        <Icon name="play" />
        46 saniyede izleyin
      </button>
      <dialog
        ref={dialog}
        aria-label="Tanıtım filmi"
        onClose={stop}
        onClick={(event) => {
          // The dark area around the film counts as the dialog itself.
          if (event.target === dialog.current) dialog.current.close();
        }}
        className="arrive fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none flex-col items-center justify-center bg-foreground px-3 pt-16 pb-3 text-white open:flex lg:px-10"
      >
        <button
          type="button"
          onClick={() => dialog.current?.close()}
          className="absolute top-2 right-3 min-h-12 rounded-full px-6 font-semibold ring-1 ring-white hover:bg-white/10 lg:right-10"
        >
          Kapat
        </button>
        {/* As large as fits, in the shape of the film that is shown. */}
        <video
          ref={film}
          aria-label="Salon Randevu tanıtım filmi"
          controls
          playsInline
          preload="none"
          className="aspect-video w-[min(100%,(100dvh-5rem)*16/9)] rounded-2xl portrait:aspect-9/16 portrait:w-[min(100%,(100dvh-5rem)*9/16)]"
        />
      </dialog>
    </>
  );
}
