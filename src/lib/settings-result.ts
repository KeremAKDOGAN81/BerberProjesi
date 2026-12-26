export type SettingsError =
  | "not_allowed"
  | "invalid_request"
  | "invalid_name"
  | "invalid_salon_name"
  | "invalid_salon_phone"
  | "invalid_address"
  | "invalid_instagram"
  | "invalid_slug"
  | "slug_taken"
  | "invalid_phone"
  | "phone_in_use"
  | "invalid_time"
  | "invalid_days"
  | "invalid_date"
  | "invalid_end_date"
  | "invalid_sms_limit"
  | "changed";

export type SettingsResult =
  | {
      ok: true;
      /** The new record, when one was created. */
      id?: string;
      /** Upcoming appointments that clash with what was just saved. */
      affected?: number;
    }
  | { ok: false; error: SettingsError };

export const refuse = (error: SettingsError): SettingsResult => ({
  ok: false,
  error,
});

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const isUuid = (value: unknown): value is string =>
  typeof value === "string" && UUID.test(value);

const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/;
export const isClock = (value: unknown): value is string =>
  typeof value === "string" && CLOCK.test(value);
