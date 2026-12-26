"use client";

import {
  useEffect,
  useEffectEvent,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import { ErrorNote, Field, primaryButton } from "@/components/form";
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
      <form
        role="search"
        onSubmit={submit}
        noValidate
        className="mt-6 lg:mt-8 lg:flex lg:max-w-3xl lg:items-start lg:gap-4"
      >
        <div className="lg:flex-1">
          <Field
            label="Müşterinin adı ya da cep numarası"
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            maxLength={100}
            value={text}
            onChange={setText}
            error={
              result && !result.ok && result.error === "too_short"
                ? errorText.too_short
                : undefined
            }
          />
        </div>
        <button
          type="submit"
          disabled={pending}
          className={`${primaryButton} lg:mt-8 lg:w-40`}
        >
          {pending ? "Aranıyor…" : "Ara"}
        </button>
      </form>

      {result && !result.ok && result.error !== "too_short" && (
        <div className="mt-6">
          <ErrorNote>{errorText[result.error]}</ErrorNote>
        </div>
      )}
      <p role="status" className="mt-6 text-muted empty:hidden lg:mt-3">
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
          className="stagger mt-3 grid gap-4 lg:gap-5"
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
