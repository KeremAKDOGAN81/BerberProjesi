import type { Metadata } from "next";
import Link from "next/link";
import { Scene } from "@/components/motion";
import { formatPhone } from "@/lib/format";
import { normalizePhone } from "@/lib/phone";
import { Words } from "@/components/words";
import { ChairStory } from "./_home/chair-story";
import { Film } from "./_home/film";
import { IncomeSample } from "./_home/income-sample";
import { SmoothScroll } from "./_home/smooth-scroll";
import { TryIt } from "./_home/try-it";
import { WhoSees } from "./_home/who-sees";

export const metadata: Metadata = {
  title: "Salon Randevu: berber ve kuaförler için randevu sayfası",
  description:
    "Müşteriniz telefonundan boş saati seçer, randevu takviminize düşer. Uygulama ve üyelik gerekmez.",
};

const questions = [
  {
    question: "Biri son dakikada randevu alırsa?",
    answer:
      "Müşterinin en geç ne kadar önce randevu alabileceğini siz seçersiniz: 30 dakikadan 1 güne kadar. Siz kendiniz her saate ekleyebilirsiniz.",
  },
  {
    question: "Öğle arası ve izin günleri ne olur?",
    answer:
      "Kapattığınız saatlere randevu alınamaz. İzin verdiğiniz güne önceden alınmış randevu varsa önünüze gelir; taşır ya da iptal edersiniz.",
  },
  {
    question: "Biri takvimi boş yere doldurabilir mi?",
    answer:
      "Müşteri, telefonuna gelen SMS kodunu girmeden randevu alamaz. Bir numara salonunuzda aynı anda en fazla iki randevu tutabilir.",
  },
  {
    question: "Müşteri her seferinde baştan mı seçer?",
    answer:
      "Hayır. Aynı telefondan yeniden gelirse “Geçen seferki gibi” düğmesine dokunur; hizmeti ve çalışanı hazır gelir, yalnızca saat seçer.",
  },
  {
    question: "Müşteri bilgilerim kimde kalır?",
    answer:
      "Başka salonlar kayıtlarınızı göremez. Müşteriniz isterse adını ve numarasını panelden silersiniz; geliriniz değişmez.",
  },
];

const start = [
  {
    title: "Salonunuzu ekleriz",
    text: "Sayfanız açılır, size giriş veririz.",
  },
  {
    title: "Ayarlarınızı yazarsınız",
    text: "Hizmetler, fiyatlar, ekip ve çalışma saatleri.",
  },
  {
    title: "Sayfanızı paylaşırsınız",
    text: "WhatsApp’ta, Instagram’da ya da cama asacağınız QR kodlu afişle.",
  },
];

const sectionTitle =
  "font-display text-4xl leading-none text-balance lg:text-6xl";

export default function Home() {
  // Shown only once a number for salon owners has been decided.
  const contact = normalizePhone(process.env.CONTACT_PHONE ?? "");
  const call = contact && (
    <a
      href={`tel:${contact}`}
      className="flex min-h-14 items-center justify-center rounded-full px-7 text-lg font-semibold ring-1 ring-white hover:bg-white/10"
    >
      Bizi arayın: {formatPhone(contact)}
    </a>
  );
  return (
    <SmoothScroll>
      <Scene className="flex-1">
        <div className="on-blue bg-accent text-white">
          <header className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-5 pt-5 lg:px-10 lg:pt-7">
            <p className="font-display text-xl lg:text-2xl">Salon Randevu</p>
            <Link
              href="/panel"
              transitionTypes={["forward"]}
              className="flex min-h-12 items-center rounded-full px-5 font-semibold ring-1 ring-white hover:bg-white hover:text-accent lg:px-7"
            >
              Panele gir
            </Link>
          </header>
        </div>

        {/* Blue meets blue with a pixel to spare: some screens show a seam. */}
        <main>
          <div className="on-blue -mt-px bg-accent text-white">
            <div className="mx-auto w-full max-w-7xl px-5 pt-12 pb-10 lg:px-10 lg:pt-16 lg:pb-14">
              <h1 className="hero-title font-display leading-[0.95] text-balance">
                {/* A hard space keeps “de” with its word. */}
                <Words>{"Elinizde makas varken\u00a0de randevu alın"}</Words>
              </h1>
              <div className="mt-6 items-end justify-between gap-12 lg:mt-9 lg:flex">
                <p className="rise-in max-w-xl text-xl text-pretty [--wait:0.35s] lg:text-2xl">
                  Berber ve kuaförler için randevu sayfası. Müşteriniz boş saati
                  telefonundan seçer, randevu takviminize düşer. Uygulama
                  indirmez, üye olmaz.
                </p>
                <div className="rise-in mt-8 flex shrink-0 flex-col gap-3 [--wait:0.45s] sm:flex-row sm:flex-wrap lg:mt-0 lg:max-w-lg">
                  <a
                    href="#dene"
                    className="flex min-h-14 items-center justify-center rounded-full bg-white px-7 text-lg font-bold text-accent hover:bg-accent-soft"
                  >
                    Örnek randevu alın
                  </a>
                  <Film />
                  {call}
                </div>
              </div>
            </div>
          </div>

          <div id="dene" className="relative scroll-mt-4 lg:scroll-mt-8">
            {/* The blue ends behind the demo. */}
            <div
              aria-hidden
              className="absolute inset-x-0 -top-px h-60 rounded-b-[28px] bg-accent lg:h-72 lg:rounded-none"
            />
            <div className="rise-in relative mx-auto w-full max-w-7xl px-3 [--wait:0.25s] lg:px-10">
              <TryIt />
            </div>
          </div>

          <section className="on-scroll mx-auto mt-24 w-full max-w-7xl px-5 lg:mt-40 lg:px-10">
            <h2 className={`rise-in ${sectionTitle}`}>
              Saat 14:30’un başına gelenler
            </h2>
            <p className="mt-4 mb-12 max-w-2xl text-lg text-muted text-pretty lg:mt-6 lg:text-2xl">
              İki kişi ister, biri vazgeçer, bir başkası arar. Takvim hepsinde
              doğru kalır.
            </p>
            <ChairStory />
          </section>

          <section className="mx-auto mt-24 w-full max-w-7xl px-5 lg:mt-32 lg:px-10">
            <WhoSees />
          </section>

          <section className="on-blue on-scroll mt-24 bg-accent text-white lg:mt-40">
            <div className="mx-auto w-full max-w-7xl px-5 py-16 lg:px-10 lg:py-28">
              <h2 className={`rise-in ${sectionTitle}`}>
                Ay sonunda tabloyu görürsünüz
              </h2>
              <p className="mt-4 max-w-2xl text-lg text-pretty lg:mt-6 lg:text-2xl">
                Randevu geliriniz ay ay, hizmete ve çalışana göre önünüzdedir.
                İptal edilen ve gelinmeyen randevular sayılmaz; tabloyu yalnızca
                siz görürsünüz.
              </p>
              <IncomeSample />
              <p className="mt-10 max-w-3xl text-muted lg:mt-14">
                Bu tutar kesin geliri belirtmez; yalnızca randevuyla gelen
                müşterilerden elde edilen kazancı gösterir.
              </p>
            </div>
          </section>

          <section className="mx-auto mt-24 w-full max-w-7xl gap-16 px-5 lg:mt-40 lg:grid lg:grid-cols-[5fr_7fr] lg:px-10 xl:gap-24">
            <h2 className={`${sectionTitle} lg:sticky lg:top-16 lg:self-start`}>
              Aklınıza takılanlar
            </h2>
            <div className="mt-8 border-t-2 border-foreground lg:mt-0">
              {questions.map(({ question, answer }, index) => (
                <details
                  key={question}
                  name="sorular"
                  open={index === 0}
                  className="unfold group border-b-2 border-foreground"
                >
                  <summary className="flex min-h-18 cursor-pointer list-none items-center justify-between gap-6 py-4 text-xl font-bold hover:text-accent lg:min-h-22 lg:text-2xl [&::-webkit-details-marker]:hidden">
                    {question}
                    <svg
                      aria-hidden
                      viewBox="0 0 16 10"
                      className="h-2.5 w-4 shrink-0 fill-none stroke-accent stroke-2 transition-transform duration-300 group-open:rotate-180 motion-reduce:transition-none"
                    >
                      <path d="m2 2 6 6 6-6" />
                    </svg>
                  </summary>
                  <p className="max-w-prose pb-6 text-lg text-muted text-pretty lg:pb-8 lg:text-xl">
                    {answer}
                  </p>
                </details>
              ))}
            </div>
          </section>
        </main>

        <div className="on-blue mt-24 rounded-t-[28px] bg-accent text-white lg:mt-40">
          <section className="on-scroll mx-auto w-full max-w-7xl px-5 pt-16 pb-14 lg:px-10 lg:pt-28 lg:pb-24">
            <h2 className={`rise-in ${sectionTitle}`}>Nasıl başlanır?</h2>
            <ol className="stagger mt-10 grid gap-8 lg:mt-16 lg:grid-cols-3 lg:gap-12">
              {start.map(({ title, text }, index) => (
                <li key={title} className="flex gap-5 lg:block">
                  <span
                    aria-hidden
                    className="w-10 shrink-0 font-display text-6xl leading-none lg:mb-6 lg:block lg:text-8xl"
                  >
                    {index + 1}
                  </span>
                  <span>
                    <strong className="block text-xl lg:text-2xl">
                      {title}
                    </strong>
                    <span className="mt-1 block text-lg text-pretty lg:max-w-xs">
                      {text}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
            {call && <div className="mt-10 sm:w-fit lg:mt-16">{call}</div>}
          </section>
          <footer className="mx-auto w-full max-w-7xl px-5 lg:px-10">
            <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t border-white/25 py-6 lg:py-8">
              <p className="font-display text-xl">Salon Randevu</p>
              <div className="flex flex-wrap items-center gap-x-8">
                <a
                  href="#dene"
                  className="flex min-h-12 items-center font-semibold underline-offset-4 hover:underline"
                >
                  Örnek randevu alın
                </a>
                <Link
                  href="/panel"
                  transitionTypes={["forward"]}
                  className="flex min-h-12 items-center font-semibold underline-offset-4 hover:underline"
                >
                  Salon paneline gir
                </Link>
              </div>
            </div>
          </footer>
        </div>
      </Scene>
    </SmoothScroll>
  );
}
