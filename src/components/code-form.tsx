import type { FormEvent, ReactNode } from "react";
import { ErrorNote, Field, primaryButton } from "./form";

const quietButton =
  "min-h-12 rounded-full px-2 font-semibold text-accent hover:bg-accent-soft disabled:opacity-60";

/** What can go wrong while a number is verified by SMS. */
export const codeErrorText = {
  invalid_phone: "Cep numaranızı 05XX XXX XX XX biçiminde yazın.",
  wait: "Az önce bir kod istendi. Onu yazın ya da 1 dakika sonra yeni kod isteyin.",
  too_many: "Çok fazla kod istendi. Bir süre sonra yeniden deneyin.",
  sms_limit: "Bugün başka kod gönderemiyoruz. Lütfen salonu telefonla arayın.",
  send_failed: "SMS gönderilemedi. 1 dakika sonra yeniden deneyin.",
  wrong: "Kod yanlış. SMS ile gelen 6 haneli kodu yazın.",
  expired: "Bu kod artık geçerli değil. Yeni kod isteyin.",
};

/** Asks for the code that was sent by SMS. */
export function CodeForm({
  children,
  code,
  onCode,
  wrong,
  problem,
  pending,
  submitLabel,
  onSubmit,
  onNewCode,
  onChangePhone,
}: {
  /** Says where the code went. */
  children: ReactNode;
  code: string;
  onCode: (code: string) => void;
  /** The problem is the code itself, so it shows at the field. */
  wrong: boolean;
  problem?: string;
  pending: boolean;
  submitLabel: string;
  onSubmit: (event: FormEvent) => void;
  onNewCode: () => void;
  onChangePhone: () => void;
}) {
  return (
    <form onSubmit={onSubmit} noValidate>
      <p className="mb-6 text-lg">{children}</p>
      <Field
        isCode
        label="SMS kodu"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={7}
        autoFocus
        value={code}
        onChange={onCode}
        error={wrong ? problem : undefined}
      />
      {problem && !wrong && <ErrorNote>{problem}</ErrorNote>}
      <button type="submit" disabled={pending} className={primaryButton}>
        {pending ? "Bekleyin…" : submitLabel}
      </button>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={onNewCode}
          className={quietButton}
        >
          Yeni kod iste
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={onChangePhone}
          className={quietButton}
        >
          Numarayı değiştir
        </button>
      </div>
    </form>
  );
}
