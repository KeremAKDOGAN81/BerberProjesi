"use client";

import "./globals.css";
import SiteError from "./error";

/** Stands in for the whole document when even the outermost layout fails. */
export default function GlobalError({ retry }: { retry: () => void }) {
  return (
    <html lang="tr" className="h-full antialiased">
      <body className="flex min-h-full flex-col font-sans">
        <title>Sayfa açılamadı</title>
        <SiteError retry={retry} />
      </body>
    </html>
  );
}
