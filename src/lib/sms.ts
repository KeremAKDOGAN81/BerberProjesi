// The only place that sends SMS. Everything else calls sendSms.

/** One SMS holds this many letters, as long as they are all plain ones. */
export const SMS_LENGTH = 160;

/**
 * Turkish letters leave less room in an SMS and can double its price, and
 * providers refuse them in code messages. Phones in Türkiye get plain ones.
 */
export const toSmsText = (text: string) =>
  text
    .replace(/ı/g, "i")
    .replace(/[‘’]/g, "'")
    .replace(/…/g, ".")
    .normalize("NFD")
    .replace(/\p{M}/gu, "");

type SmsSender = (phone: string, text: string) => Promise<void>;

/** Sends nothing: writes the message to the server log. */
const fakeSender: SmsSender = async (phone, text) => {
  console.info(`[sahte SMS] ${phone}: ${text}`);
};

function chooseSender(): SmsSender {
  // In production the choice must be explicit, so that a missing setting
  // cannot leave real customers waiting for messages that never arrive.
  const provider =
    process.env.SMS_PROVIDER ||
    (process.env.NODE_ENV === "production" ? undefined : "fake");
  if (provider === "fake") return fakeSender;
  throw new Error("SMS_PROVIDER is missing or unknown");
}

export async function sendSms(phone: string, text: string): Promise<void> {
  await chooseSender()(phone, toSmsText(text));
}
