import type { Metadata } from "next";
import Link from "next/link";
import { Scene } from "@/components/motion";
import { formatPhone } from "@/lib/format";
import { normalizePhone } from "@/lib/phone";
import { Words } from "@/components/words";
import { BoardDemo } from "./board-demo";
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
      <div className="bg-accent text-white">
        <header className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-5 pt-5 lg:px-10 lg:pt-7">
          <p className="font-display text-xl lg:text-2xl">Salon Randevu</p>
          <Link
            href="/panel"
            transitionTypes={["forward"]}
            className="flex min-h-12 items-center rounded-full bg-white px-5 font-semibold text-accent hover:bg-accent-soft focus-visible:outline-white lg:px-7"
          >
            Panele gir
          </Link>
        </header>
      </div>

      <main>
        <div className="bg-accent text-white">
          <div className="mx-auto w-full max-w-7xl gap-16 px-5 pt-10 pb-10 lg:grid lg:grid-cols-[1.2fr_1fr] lg:items-center lg:px-10 lg:pt-14 lg:pb-24">
            <div>
              <h1 className="hero-title font-display text-5xl leading-none text-balance sm:text-6xl">
                <Words>Elinizde makas varken de randevu alın</Words>
              </h1>
              <p className="rise-in mt-6 max-w-md text-xl [--wait:0.35s] text-pretty lg:mt-8 lg:max-w-xl lg:text-2xl">
                Berber ve kuaförler için randevu sayfası. Müşteriniz boş saati
                telefonundan seçer, randevu takviminize düşer. Uygulama
                indirmez, üye olmaz.
              </p>
              {contact && (
                <a
                  href={`tel:${contact}`}
                  className="mt-8 flex min-h-14 items-center justify-center rounded-full bg-white px-6 text-lg font-semibold text-accent hover:bg-accent-soft focus-visible:outline-white sm:w-fit"
                >
                  Bizi arayın: {formatPhone(contact)}
                </a>
              )}
            </div>
            <section className="rise-in mt-10 rounded-[28px] bg-surface p-5 [--wait:0.25s] text-foreground lg:mt-0 lg:p-9">
              <h2 className="mb-5 text-muted">
                Müşteriniz böyle randevu alır. Dokunup deneyin:
              </h2>
              <BookingDemo />
            </section>
          </div>
        </div>

        <div className="on-scroll mx-auto w-full max-w-7xl px-5 pb-20 lg:px-10">
          <section className="mt-16 lg:mt-24">
            <h2 className="rise-in font-display text-3xl sm:text-4xl lg:text-5xl">
              Bütün ekip, bütün gün, tek ekranda
            </h2>
            <p className="mt-3 max-w-2xl text-lg text-muted lg:mt-4 lg:text-xl">
              Kim dolu, kim boş, sırada kim var; panelinizdeki takvim gösterir.
              Kapattığınız saatler çizgili görünür.
            </p>
            <figure className="mt-6 rounded-[28px] bg-canvas p-4 lg:mt-10 lg:p-8">
              <BoardDemo />
              <figcaption className="mt-4 text-muted lg:mt-5">
                Örnek bir gün. Adlar gerçek değildir.
              </figcaption>
            </figure>
          </section>

          <section className="mt-16 lg:mt-28">
            <h2 className="rise-in font-display text-3xl sm:text-4xl lg:text-5xl">
              Defterin yaptığını yapar, telefonu susturur
            </h2>
            <dl className="stagger mt-6 border-t-2 border-foreground lg:mt-10">
              {facts.map(({ title, text }) => (
                <div
                  key={title}
                  className="gap-16 border-b-2 border-foreground py-5 lg:grid lg:grid-cols-2 lg:py-7"
                >
                  <dt className="text-xl font-bold lg:text-2xl">{title}</dt>
                  <dd className="mt-1 max-w-prose text-lg text-muted lg:mt-0">
                    {text}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="mt-16 rounded-[28px] bg-accent p-6 text-white sm:p-10 lg:mt-28 lg:p-14">
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl">
              Nasıl başlanır?
            </h2>
            <ol className="stagger mt-6 grid gap-6 lg:mt-10 lg:grid-cols-3 lg:gap-12">
              {start.map((text, index) => (
                <li key={text} className="flex gap-4 text-lg lg:block">
                  <span
                    aria-hidden
                    className="font-display text-4xl leading-none lg:mb-4 lg:block lg:text-6xl"
                  >
                    {index + 1}
                  </span>
                  {text}
                </li>
              ))}
            </ol>
          </section>
        </div>
      </main>
      <footer className="hidden border-t border-line lg:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-10 py-8">
          <p className="font-display text-xl">Salon Randevu</p>
          <Link
            href="/panel"
            transitionTypes={["forward"]}
            className="flex min-h-12 items-center font-semibold text-accent underline-offset-4 hover:underline"
          >
            Salon paneline gir
          </Link>
        </div>
      </footer>
    </Scene>
  );
}
