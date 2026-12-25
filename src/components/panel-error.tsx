"use client";

import { Failed } from "./failed";
import { Sign } from "./sign";

/** Inside the panel's frame, so the menu still leads to the other pages. */
export default function PanelError({ retry }: { retry: () => void }) {
  return (
    <>
      <Sign title="Sayfa açılamadı" />
      <Failed retry={retry} isPanel>
        Bilgilere şu anda ulaşılamıyor. Biraz sonra yeniden deneyin.
      </Failed>
    </>
  );
}
