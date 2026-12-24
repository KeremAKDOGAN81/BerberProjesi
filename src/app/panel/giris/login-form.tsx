"use client";

import { useState, useTransition, type FormEvent } from "react";
import {
  ErrorNote,
  Field,
  primaryButton,
  secondaryButton,
} from "@/components/form";
import { requestLoginCode, submitLoginCode } from "../actions";

const errorText = {
  invalid_phone: "Cep numaranızı 05XX XXX XX XX biçiminde yazın.",
  wait: "Az önce bir kod istendi. Yeni kod için 1 dakika bekleyin.",
  too_many: "Çok fazla kod istendi. Bir süre sonra yeniden deneyin.",
  send_failed: "SMS gönderilemedi. 1 dakika sonra yeniden deneyin.",
  wrong: "Kod yanlış. SMS ile gelen 6 haneli kodu yazın.",
  expired: "Bu kod artık geçerli değil. Yeni kod isteyin.",
  failed: "Bağlantı kurulamadı. İnternetinizi kontrol edip yeniden deneyin.",
};
type LoginError = keyof typeof errorText;

export function LoginForm() {
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<LoginError>();
  const [pending, startTransition] = useTransition();

  function askForCode(event?: FormEvent) {
    event?.preventDefault();
    if (pending) return;
    startTransition(async () => {
      setError(undefined);
      try {
        const result = await requestLoginCode(phone);
        // "wait" means a code sent a moment ago is still usable.
        if (result.ok || result.error === "wait") {
          setCode("");
          setStep("code");
        }
        if (!result.ok) setError(result.error);
      } catch {
        setError("failed");
      }
    });
  }

  function submitCode(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    startTransition(async () => {
      setError(undefined);
      try {
        // On success the server redirects to the panel and returns nothing.
        const result = await submitLoginCode(phone, code);
        if (result && !result.ok) setError(result.error);
      } catch (cause) {
        if (isRedirect(cause)) throw cause;
        setError("failed");
      }
    });
  }

  if (step === "phone") {
    return (
      <form onSubmit={askForCode} noValidate className="mt-8">
        <Field
          key="phone"
          id="phone"
          label="Cep numaranız"
          type="tel"
          autoComplete="tel"
          placeholder="05XX XXX XX XX"
          value={phone}
          onChange={setPhone}
          error={error === "invalid_phone" ? errorText[error] : undefined}
        />
        {error && error !== "invalid_phone" && (
          <ErrorNote>{errorText[error]}</ErrorNote>
        )}
        <button type="submit" disabled={pending} className={primaryButton}>
          {pending ? "Gönderiliyor…" : "Kod gönder"}
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={submitCode} noValidate className="mt-8">
      <p className="mb-6 text-lg">
        {phone} numarası bir salona kayıtlıysa SMS ile 6 haneli kod gönderildi.
      </p>
      <Field
        key="code"
        id="code"
        label="SMS kodu"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={7}
        autoFocus
        value={code}
        onChange={setCode}
        error={error === "wrong" ? errorText.wrong : undefined}
      />
      {error && error !== "wrong" && <ErrorNote>{errorText[error]}</ErrorNote>}
      <button type="submit" disabled={pending} className={primaryButton}>
        {pending ? "Bekleyin…" : "Giriş yap"}
      </button>
      <div className="mt-4 grid gap-3">
        <button
          type="button"
          disabled={pending}
          onClick={() => askForCode()}
          className={secondaryButton}
        >
          Yeni kod iste
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            setError(undefined);
            setStep("phone");
          }}
          className={secondaryButton}
        >
          Numarayı değiştir
        </button>
      </div>
    </form>
  );
}

/** Next.js signals a redirect by throwing; that one must pass through. */
function isRedirect(cause: unknown): boolean {
  return (
    cause instanceof Error &&
    "digest" in cause &&
    String(cause.digest).startsWith("NEXT_REDIRECT")
  );
}
