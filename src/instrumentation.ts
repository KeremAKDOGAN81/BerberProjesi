import type { Instrumentation } from "next";

/** Next.js calls this for every error on the server that nothing caught. */
export const onRequestError: Instrumentation.onRequestError = async (
  error,
  // The request itself is left alone: it can hold a customer's details.
  _request,
  { routePath, routeType },
) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const message = error instanceof Error ? error.message : String(error);
  const { isHarmless, reportProblem } = await import("@/lib/site-errors");
  if (isHarmless(message)) return;
  const { createAdminClient } = await import("@/lib/supabase/admin");
  await reportProblem(createAdminClient(), {
    place: routePath,
    kind: routeType,
    message,
  });
};
