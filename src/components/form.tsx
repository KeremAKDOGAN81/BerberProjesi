import { useId, type InputHTMLAttributes, type ReactNode } from "react";

export const primaryButton =
  "min-h-14 w-full rounded-full bg-accent px-6 text-lg font-semibold text-white hover:bg-accent-strong disabled:opacity-60";
export const secondaryButton =
  "min-h-14 w-full rounded-full px-6 text-lg font-semibold text-accent ring-1 ring-accent hover:bg-accent-soft disabled:opacity-60";

type FieldProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "id" | "value" | "onChange" | "className"
> & {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  /** A short code to copy from a message: large, with air between digits. */
  isCode?: boolean;
};

// Ids are generated because a page kept in the background may hold the same form.
export function Field({
  label,
  value,
  onChange,
  error,
  isCode,
  ...input
}: FieldProps) {
  const id = useId();
  return (
    <div className="mb-5">
      <label htmlFor={id} className="mb-2 block font-semibold">
        {label}
      </label>
      <input
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`w-full rounded-xl bg-surface px-4 ring-1 ring-edge placeholder:text-muted aria-invalid:ring-2 aria-invalid:ring-danger [&:is([type=date],[type=time])]:px-3 ${
          isCode
            ? "min-h-18 text-center text-3xl font-bold tracking-[0.3em]"
            : "min-h-14 text-lg"
        }`}
        {...input}
      />
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-2 text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export function ErrorNote({ children }: { children: string }) {
  return (
    <p
      role="alert"
      className="mb-4 rounded-xl bg-surface px-4 py-3 text-danger ring-1 ring-danger"
    >
      {children}
    </p>
  );
}

export function Select({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <div className="mb-5">
      <label htmlFor={id} className="mb-2 block font-semibold">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-14 w-full rounded-xl bg-surface px-4 text-lg ring-1 ring-edge"
      >
        {children}
      </select>
    </div>
  );
}
