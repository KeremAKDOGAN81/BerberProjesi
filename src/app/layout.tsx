import type { Metadata, Viewport } from "next";
import { Onest } from "next/font/google";
import "./globals.css";

// latin-ext covers Turkish letters such as ğ, ş and İ.
const onest = Onest({
  variable: "--font-onest",
  subsets: ["latin", "latin-ext"],
});

// Colours the phone's address bar like the page.
export const viewport: Viewport = { themeColor: "#ffffff" };

export const metadata: Metadata = {
  title: "Salon Randevu",
  description: "Berber ve kuaförler için randevu sistemi",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" className={`${onest.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
