import Link from "next/link";
import { FreshForm } from "@/components/fresh-form";
import { Icon, type IconName } from "@/components/icons";
import { Stage } from "@/components/stage";
import { LoginForm } from "./login-form";

const places: { icon: IconName; title: string; text: string }[] = [
  {
    icon: "calendar",
    title: "Takvim",
    text: "Kim, ne zaman, hangi ustaya geliyor. Yeni randevular kendiliğinden düşer.",
  },
  {
    icon: "income",
    title: "Gelir",
    text: "Randevuların ay ay, hizmete ve çalışana göre toplamı. Yalnızca salon sahibi görür.",
  },
  {
    icon: "settings",
    title: "Ayarlar",
    text: "Hizmetler, fiyatlar, ekip, çalışma saatleri, molalar ve izinler.",
  },
];

export default function LoginPage() {
  return (
    <Stage
      center
      aside={
        <>
          <div className="-mx-5 -mt-8 mb-8 rounded-b-[28px] bg-accent px-5 pt-5 pb-7 text-white lg:contents">
            <Link
              href="/"
              transitionTypes={["back"]}
              className="inline-flex min-h-12 items-center text-lg font-bold underline-offset-4 hover:underline focus-visible:outline-white lg:-mt-3 lg:w-fit lg:text-xl"
            >
              Salon Randevu
            </Link>
            <div className="lg:my-auto lg:py-10">
              <h1 className="mt-3 font-display text-4xl leading-tight">
                Salon paneli
              </h1>
              <p className="mt-2 max-w-md text-lg lg:mt-5 lg:text-2xl">
                Salon sahipleri ve çalışanlar buradan girer.
              </p>
              <ul className="mt-12 hidden max-w-lg border-t border-white/35 lg:block">
                {places.map(({ icon, title, text }) => (
                  <li
                    key={title}
                    className="flex gap-5 border-b border-white/35 py-5"
                  >
                    <Icon name={icon} className="mt-0.5 size-7" />
                    <div>
                      <p className="text-xl font-bold">{title}</p>
                      <p className="mt-1 text-muted">{text}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </>
      }
    >
      <div className="lg:mx-auto lg:max-w-md">
        <h2 className="font-display text-2xl lg:text-4xl">Giriş yapın</h2>
        <p className="mt-2 text-lg text-muted">
          Şifre yok. Numaranıza SMS ile tek kullanımlık kod gelir.
        </p>
        <FreshForm>
          <LoginForm />
        </FreshForm>
        <div className="mt-10 border-t border-line pt-6">
          <h3 className="font-bold">Kod gelmiyor mu?</h3>
          <p className="mt-1 text-muted">
            Kod yalnızca bir salona kayıtlı numaralara gider. Çalışansanız salon
            sahibinden numaranızı Ekip ayarlarına eklemesini isteyin.
          </p>
        </div>
      </div>
    </Stage>
  );
}
