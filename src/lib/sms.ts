// The only place that sends SMS. Everything else calls sendSms.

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
  await chooseSender()(phone, text);
}
