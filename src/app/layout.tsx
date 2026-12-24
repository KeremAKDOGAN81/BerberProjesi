import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

// latin-ext covers Turkish letters such as ğ, ş and İ.
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: "Salon Randevu",
  description: "Berber ve kuaförler için randevu sistemi",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" className={`${geistSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
