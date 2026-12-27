import Link from "next/link";
import { formatPhone } from "@/lib/format";

const sections = [
  { id: "saat", label: "Takvim nasıl işler" },
  { id: "kim-gorur", label: "Kim neyi görür" },
  { id: "gelir", label: "Randevu geliri" },
  { id: "sorular", label: "Aklınıza takılanlar" },
];

const link =
  "flex min-h-12 w-fit items-center text-lg underline-offset-4 hover:underline";

/** Where the page ends: one more try, and the way on for everyone else. */
export function Footer({ contact }: { contact: string | null }) {
  return (
    <footer className="on-blue relative text-white">
      <CutEdge />
      <div className="relative mx-auto w-full max-w-7xl px-5 pt-16 pb-6 lg:px-10 lg:pt-32 lg:pb-10">
        <div className="grid gap-12 lg:grid-cols-[6fr_3fr_3fr]">
          <div>
            <h2 className="font-display text-4xl leading-none text-balance lg:text-6xl">
              Önce müşteriniz gibi deneyin
            </h2>
            <p className="mt-4 max-w-md text-lg text-muted text-pretty lg:mt-6 lg:text-xl">
              Hizmeti, çalışanı ve saati seçin; randevunun takvime nasıl
              düştüğünü görün.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <a
                href="#dene"
                className="flex min-h-14 items-center justify-center rounded-full bg-white px-7 text-lg font-bold text-accent hover:bg-accent-soft"
              >
                Örnek randevu alın
              </a>
              {contact && (
                <a
                  id="ara"
                  href={`tel:${contact}`}
                  className="answer flex min-h-14 scroll-mt-[45vh] items-center justify-center rounded-full px-5 text-center text-lg font-semibold ring-1 ring-white hover:bg-white/10 sm:px-7"
                >
                  <span>
                    Bizi arayın:{" "}
                    <span className="whitespace-nowrap">
                      {formatPhone(contact)}
                    </span>
                  </span>
                </a>
              )}
            </div>
          </div>

          <nav aria-labelledby="bu-sayfada">
            <h3 id="bu-sayfada" className="text-lg font-bold">
              Bu sayfada
            </h3>
            <ul className="mt-1 grid grid-cols-2 gap-x-4 sm:gap-x-10 lg:grid-cols-1">
              {sections.map(({ id, label }) => (
                <li key={id}>
                  <a href={`#${id}`} className={link}>
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="grid content-start gap-10 sm:grid-cols-2 lg:grid-cols-1">
            <section>
              <h3 className="text-lg font-bold">Salonunuz kayıtlıysa</h3>
              <p className="mt-2 text-muted text-pretty">
                Salon sahipleri ve çalışanlar panele cep numarasıyla girer.
              </p>
              <Link
                href="/panel"
                transitionTypes={["forward"]}
                className={`${link} mt-1 font-semibold underline`}
              >
                Salon paneline gir
              </Link>
            </section>
            <section>
              <h3 className="text-lg font-bold">Randevunuz varsa</h3>
              <p className="mt-2 text-muted text-pretty">
                Salonunuzun sayfasını açın, “Randevumu gör” düğmesine dokunun.
                Randevunuzu oradan iptal de edebilirsiniz.
              </p>
            </section>
          </div>
        </div>

        <div className="mt-14 flex items-end justify-between gap-3 lg:mt-24">
          <div>
            <p className="font-display text-2xl whitespace-nowrap">
              Salon Randevu
            </p>
            <p className="text-muted">
              Berber ve kuaförler için randevu sayfası
            </p>
          </div>
          <a
            href="#bas"
            className="flex min-h-12 shrink-0 items-center rounded-full px-4 font-semibold ring-1 ring-white hover:bg-white hover:text-foreground sm:px-5"
          >
            Başa dön
          </a>
        </div>
      </div>
    </footer>
  );
}

/**
 * Scissors cut the end of the page off while it scrolls into view. Its styles
 * are in globals.css; without motion the cut is already made.
 */
function CutEdge() {
  return (
    <div aria-hidden className="cut">
      <div className="cut-sheet" />
      <div className="cut-path">
        <svg
          viewBox="0 0 24 24"
          strokeLinecap="round"
          className="fill-none stroke-white stroke-2"
        >
          <path d="M8.2 8 20 18M6 3.5a3 3 0 1 1 0 6 3 3 0 0 1 0-6Z" />
          <path d="M8.2 16 20 6M6 14.5a3 3 0 1 1 0 6 3 3 0 0 1 0-6Z" />
        </svg>
      </div>
    </div>
  );
}
