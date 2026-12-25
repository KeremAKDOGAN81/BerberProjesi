import type { Metadata } from "next";
import Link from "next/link";
import { primaryButton } from "@/components/form";
import { Sign } from "@/components/sign";
import { Stage } from "@/components/stage";

export const metadata: Metadata = { title: "Sayfa bulunamadı" };

export default function NotFound() {
  return (
    <Stage aside={<Sign title="Sayfa bulunamadı" />}>
      <p className="text-lg lg:text-2xl">
        Bu adreste bir sayfa yok. Bağlantıyı kontrol edin.
      </p>
      <Link
        href="/"
        className={`mt-6 flex items-center justify-center lg:w-fit lg:px-8 ${primaryButton}`}
      >
        Ana sayfaya git
      </Link>
    </Stage>
  );
}
