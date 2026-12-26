"use client";

import {
  useEffect,
  useEffectEvent,
  useId,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import { ErrorNote } from "@/components/form";
import { Icon } from "@/components/icons";
import { PanelHead } from "@/components/panel-head";
import type { CustomerSearchResult } from "@/lib/customers";
import { findCustomers } from "./actions";
import { CustomerCard } from "./customer-card";

const errorText = {
  too_short: "Adın en az 2 harfini ya da numaranın en az 3 rakamını yazın.",
  not_allowed: "Müşterileri yalnızca salon sahibi arayabilir.",
  failed: "Aranamadı. İnternet bağlantınızı kontrol edip yeniden deneyin.",
};

export function CustomerSearch({ canAdd }: { canAdd: boolean }) {
  const [text, setText] = useState("");
  const [found, setFound] = useState<{
    text: string;
    result: CustomerSearchResult | { ok: false; error: "failed" };
    at: Date;
    /** Whose details have just been deleted. */
    removed?: string;
  }>();
  const [pending, startTransition] = useTransition();

  function search(wanted: string, removed?: string) {
    startTransition(async () => {
      const result = await findCustomers(wanted).catch(() => ({
        ok: false as const,
        error: "failed" as const,
      }));
      setFound({ text: wanted, result, at: new Date(), removed });
    });
  }

  // The page waits in the background while an appointment is moved. What it
  // shows may have changed by the time the owner is back.
  const lookAgain = useEffectEvent(() => {
    if (found?.result.ok) search(found.text);
  });
  useEffect(() => lookAgain(), []);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!pending) search(text);
  }

  const result = found?.result;
  const customers = result?.ok ? result.customers : [];
  return (
    <>
      <PanelHead title="Müşteriler">
        <SearchField
          text={text}
          onText={setText}
          onSubmit={submit}
          pending={pending}
          error={
            result && !result.ok && result.error === "too_short"
              ? errorText.too_short
              : undefined
          }
        />
      </PanelHead>

      {result && !result.ok && result.error !== "too_short" && (
        <ErrorNote>{errorText[result.error]}</ErrorNote>
      )}
      <p role="status" className="mb-3 text-muted empty:hidden">
        {found?.removed && (
          <strong className="block text-accent">
            Silindi: {found.removed}
          </strong>
        )}
        {result?.ok &&
          !(found?.removed && customers.length === 0) &&
          (result.customers.length === 0
            ? "Bu ada ya da numaraya uyan müşteri yok."
            : result.hasMore
              ? `İlk ${result.customers.length} müşteri gösteriliyor. Daha uzun yazarak aramayı daraltın.`
              : `${result.customers.length} müşteri bulundu.`)}
      </p>
      {found && customers.length > 0 && (
        <ul
          // Another search comes in anew.
          key={found.text}
          className="stagger grid gap-4 lg:gap-5"
        >
          {customers.map((customer) => (
            <li key={customer.phone ?? customer.name}>
              <CustomerCard
                customer={customer}
                canAdd={canAdd}
                now={found.at}
                onChanged={() => search(found.text)}
                onRemoved={() => search(found.text, customer.name)}
              />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** The field and its button in one piece, so results stay in sight. */
function SearchField({
  text,
  onText,
  onSubmit,
  pending,
  error,
}: {
  text: string;
  onText: (text: string) => void;
  onSubmit: (event: FormEvent) => void;
  pending: boolean;
  error?: string;
}) {
  const id = useId();
  return (
    <form
      role="search"
      onSubmit={onSubmit}
      noValidate
      className="mt-3 lg:mt-5 lg:max-w-3xl"
    >
      <label htmlFor={id} className="mb-2 block font-semibold">
        Müşterinin adı ya da cep numarası
      </label>
      <div className="relative">
        <Icon
          name="search"
          className="pointer-events-none absolute top-1/2 left-5 size-6 -translate-y-1/2 text-accent"
        />
        <input
          id={id}
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          maxLength={100}
          value={text}
          onChange={(event) => onText(event.target.value)}
          aria-invalid={!!error}
          aria-describedby={`${id}-hint`}
          className="min-h-16 w-full rounded-full bg-surface pr-26 pl-14 text-lg text-foreground ring-1 ring-edge aria-invalid:ring-2 aria-invalid:ring-danger on-slab:ring-0"
        />
        <button
          type="submit"
          disabled={pending}
          className="absolute inset-y-2 right-2 min-w-20 rounded-full bg-accent px-5 text-lg font-semibold text-white hover:bg-accent-strong disabled:opacity-60"
        >
          {pending ? "…" : "Ara"}
        </button>
      </div>
      <p
        id={`${id}-hint`}
        role={error ? "alert" : undefined}
        className={`mt-2 ${error ? "font-semibold text-danger on-slab:text-white" : "text-muted"}`}
      >
        {error ?? "Adın 2 harfi ya da numaranın 3 rakamı yeter."}
      </p>
    </form>
  );
}
