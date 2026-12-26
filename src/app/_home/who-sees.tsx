"use client";

import { useId, useState, type ReactNode } from "react";

const views = [
  {
    name: "Siz",
    title: "Hepsini görür, hepsini değiştirirsiniz",
    text: "Müşterinin numarası, kaç kez geldiği ve en son ne yaptırdığı randevunun içindedir. Taşımak ve iptal etmek de.",
  },
  {
    name: "Çalışanınız",
    title: "Takvimi görür, hiçbir şeyi değiştiremez",
    text: "Kendi hesabıyla girer. Müşterinin numarasını yalnızca kendi randevularında görür. Bu, bir başkasının randevusu.",
  },
  {
    name: "Müşteriniz",
    title: "Yalnızca boş saatleri görür",
    text: "14:30 dolu olduğu için listede yoktur. Kimin aldığı da hiçbir yerde yazmaz.",
  },
] as const;

/** The same appointment, opened by three people. */
export function WhoSees() {
  const [view, setView] = useState(0);
  const group = useId();
  const { title, text } = views[view];
  return (
    <div className="items-center gap-16 lg:grid lg:grid-cols-2 xl:gap-24">
      <div>
        <h2 className="font-display text-4xl leading-none text-balance lg:text-6xl">
          Aynı randevuyu kim nasıl görür?
        </h2>
        <fieldset className="mt-8 lg:mt-10">
          <legend className="sr-only">Kimin ekranı</legend>
          <div className="relative grid max-w-md grid-cols-3 rounded-full bg-accent-soft p-1">
            <span
              aria-hidden
              className="absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/3)] rounded-full bg-accent transition-transform duration-300 ease-out motion-reduce:transition-none"
              style={{ transform: `translateX(${view * 100}%)` }}
            />
            {views.map(({ name }, index) => (
              <label
                key={name}
                className={`relative flex min-h-12 cursor-pointer items-center justify-center rounded-full font-semibold transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent ${
                  index === view ? "text-white" : "hover:text-accent"
                }`}
              >
                <input
                  type="radio"
                  name={group}
                  checked={index === view}
                  onChange={() => setView(index)}
                  className="sr-only"
                />
                {name}
              </label>
            ))}
          </div>
        </fieldset>
        <div
          key={view}
          aria-live="polite"
          className="arrive mt-6 max-w-md lg:mt-8 lg:min-h-44"
        >
          <h3 className="text-xl font-bold lg:text-2xl">{title}</h3>
          <p className="mt-2 text-lg text-muted text-pretty lg:text-xl">
            {text}
          </p>
        </div>
      </div>

      <div className="mt-8 flex min-h-84 flex-col justify-center rounded-[28px] bg-canvas p-4 sm:p-8 lg:mt-0 lg:min-h-110 lg:p-12">
        {view < 2 ? (
          <Appointment isOwner={view === 0} />
        ) : (
          <div className="arrive rounded-3xl bg-surface p-5 ring-1 ring-line lg:p-8">
            <p className="font-display text-2xl">Gün ve saat seçin</p>
            <p className="mt-3 font-semibold">12 Ocak Salı</p>
            <ul className="mt-3 grid grid-cols-3 gap-2 lg:gap-3">
              {["12:00", "12:30", "14:00", "15:30", "16:00", "16:30"].map(
                (time) => (
                  <li
                    key={time}
                    className="flex min-h-13 items-center justify-center rounded-xl text-lg font-semibold ring-1 ring-edge"
                  >
                    {time}
                  </li>
                ),
              )}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

/** Looks like an opened entry of the calendar; its buttons are a picture. */
function Appointment({ isOwner }: { isOwner: boolean }) {
  return (
    <div className="arrive rounded-3xl bg-surface p-5 ring-2 ring-accent lg:p-8">
      <p className="text-2xl font-bold lg:text-3xl">Müşteri P</p>
      <p className="mt-1 text-lg">14:30 - 15:00, Saç</p>
      <OwnerOnly isShown={isOwner}>
        <p className="pt-4 text-lg font-semibold text-accent underline underline-offset-4">
          0500 000 00 00
        </p>
      </OwnerOnly>
      <OwnerOnly isShown={isOwner}>
        <p className="pt-3 text-muted">4 kez geldi, en son 12 Aralık: Saç</p>
      </OwnerOnly>
      <OwnerOnly isShown={isOwner}>
        <p className="flex gap-2 pt-5 pb-px pl-px">
          {["Taşı", "İptal et"].map((label) => (
            <span
              key={label}
              className="flex min-h-12 items-center rounded-xl px-4 font-semibold ring-1 ring-edge"
            >
              {label}
            </span>
          ))}
        </p>
      </OwnerOnly>
    </div>
  );
}

function OwnerOnly({
  isShown,
  children,
}: {
  isShown: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={`grid transition-[grid-template-rows,opacity,visibility] duration-300 ease-out motion-reduce:transition-none ${
        isShown ? "grid-rows-[1fr]" : "invisible grid-rows-[0fr] opacity-0"
      }`}
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}
