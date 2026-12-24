import type { Metadata } from "next";
import Link from "next/link";
import { primaryButton } from "@/components/form";
import { Scene } from "@/components/motion";
import { formatPhone } from "@/lib/format";
import { normalizePhone } from "@/lib/phone";
import { BookingDemo } from "./booking-demo";

export const metadata: Metadata = {
  title: "Salon Randevu: berber ve kuaförler için randevu sayfası",
  description:
    "Müşteriniz telefonundan boş saati seçer, randevu takviminize düşer. Uygulama ve üyelik gerekmez.",
};

const facts = [
  {
    title: "Aynı saate iki randevu düşmez",
    text: "Dolu saat müşteriye hiç gösterilmez. İki kişi aynı anda alırsa biri kabul edilir, öbürü başka saat seçer.",
  },
  {
    title: "Numarasını doğrulamayan randevu alamaz",
    text: "Müşteri, telefonuna gelen SMS kodunu girer. Bir numara aynı anda en fazla iki randevu tutabilir.",
  },
  {
    title: "Gelemeyen kendisi iptal eder",
    text: "Sizi aramasına gerek kalmaz. Saat hemen yeniden boşa çıkar ve başkası alabilir.",
  },
  {
    title: "Telefonla arayanı siz eklersiniz",
    text: "Randevuyu takvime kendiniz yazar, öğle arasını ya da izin gününü kapatırsınız.",
  },
  {
    title: "Ekibiniz kendi hesabıyla girer",
    text: "Çalışan randevuları görür ama hiçbir şeyi değiştiremez. Randevu gelirini yalnızca siz görürsünüz.",
  },
];

const start = [
  "Salonunuzu sisteme ekleriz ve size giriş veririz.",
  "Hizmetlerinizi, fiyatlarınızı, ekibinizi ve saatlerinizi yazarsınız.",
  "Sayfanızın bağlantısını WhatsApp’ta, Instagram’da ya da dükkânın camında paylaşırsınız.",
];

export default function Home() {
  // Shown only once a number for salon owners has been decided.
  const contact = normalizePhone(process.env.CONTACT_PHONE ?? "");
  return (
    <Scene className="flex-1">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-5 pt-5">
        <p className="font-display text-xl">Salon Randevu</p>
        <Link
          href="/panel"
          transitionTypes={["forward"]}
          className="flex min-h-12 items-center font-semibold text-accent underline-offset-4 hover:underline"
        >
          Panele gir
        </Link>
      </header>

      <main className="mx-auto w-full max-w-5xl px-5 pb-20">
        <div className="gap-16 pt-10 lg:grid lg:grid-cols-[1.1fr_1fr] lg:pt-20">
          <div>
            <h1 className="font-display text-5xl leading-none text-balance sm:text-6xl">
              Elinizde makas varken de randevu alın
            </h1>
            <p className="mt-6 max-w-md text-xl text-pretty">
              Berber ve kuaförler için randevu sayfası. Müşteriniz boş saati
              telefonundan seçer, randevu takviminize düşer. Uygulama indirmez,
              üye olmaz.
            </p>
            {contact && (
              <a
                href={`tel:${contact}`}
                className={`mt-8 flex items-center justify-center sm:w-fit ${primaryButton}`}
              >
                Bizi arayın: {formatPhone(contact)}
              </a>
            )}
          </div>
          <section className="mt-14 lg:mt-0">
            <h2 className="mb-6 text-lg text-muted">
              Müşteriniz böyle randevu alır. Dokunup deneyin:
            </h2>
            <BookingDemo />
          </section>
        </div>

        <section className="mt-16 lg:mt-24">
          <h2 className="font-display text-3xl sm:text-4xl">
            Defterin yaptığını yapar, telefonu susturur
          </h2>
          <dl className="mt-6 border-t-2 border-foreground">
            {facts.map(({ title, text }) => (
              <div
                key={title}
                className="gap-16 border-b-2 border-foreground py-5 lg:grid lg:grid-cols-[1.1fr_1fr]"
              >
                <dt className="text-xl font-bold">{title}</dt>
                <dd className="mt-1 max-w-prose text-lg text-muted lg:mt-0">
                  {text}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="mt-16 rounded-[28px] bg-accent p-6 text-white sm:p-10 lg:mt-24">
          <h2 className="font-display text-3xl sm:text-4xl">Nasıl başlanır?</h2>
          <ol className="mt-6 grid gap-6 lg:grid-cols-3 lg:gap-10">
            {start.map((text, index) => (
              <li key={text} className="flex gap-4 text-lg lg:block">
                <span
                  aria-hidden
                  className="font-display text-4xl leading-none lg:mb-3 lg:block"
                >
                  {index + 1}
                </span>
                {text}
              </li>
            ))}
          </ol>
        </section>
      </main>
    </Scene>
  );
}
