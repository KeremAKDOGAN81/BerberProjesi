"use client";

import {
  addTransitionType,
  startTransition as animate,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import { CodeForm, codeErrorText } from "@/components/code-form";
import { ErrorNote, Field, primaryButton } from "@/components/form";
import { Scene } from "@/components/motion";
import { requestLoginCode, submitLoginCode } from "../actions";

const errorText = {
  ...codeErrorText,
  failed: "Bağlantı kurulamadı. İnternetinizi kontrol edip yeniden deneyin.",
};
type LoginError = keyof typeof errorText;

export function LoginForm() {
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<LoginError>();
  const [pending, startTransition] = useTransition();

  function show(next: typeof step) {
    animate(() => {
      addTransitionType(next === "code" ? "forward" : "back");
      setStep(next);
    });
  }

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
          show("code");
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
      <Scene key="phone">
        <form onSubmit={askForCode} noValidate className="mt-6">
          <Field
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
      </Scene>
    );
  }

  return (
    <Scene key="code" className="mt-6">
      <CodeForm
        code={code}
        onCode={setCode}
        wrong={error === "wrong"}
        problem={error && errorText[error]}
        pending={pending}
        submitLabel="Giriş yap"
        onSubmit={submitCode}
        onNewCode={() => askForCode()}
        onChangePhone={() => {
          setError(undefined);
          show("phone");
        }}
      >
        {phone} numarası bir salona kayıtlıysa SMS ile 6 haneli kod gönderildi.
      </CodeForm>
    </Scene>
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
