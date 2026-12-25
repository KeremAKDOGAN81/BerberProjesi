"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { istanbulInstant, toMinutes } from "@/lib/istanbul-time";
import { cancelAppointments } from "@/lib/leave-clashes";
import {
  loadMoveTimes,
  moveAppointment,
  type MoveResult,
} from "@/lib/move-appointment";
import { notifyAppointment } from "@/lib/notifications";
import {
  addAppointment,
  blockHours,
  changeEntry,
  type EntryChange,
  type NewAppointment,
  type NewBlock,
  type OwnerResult,
} from "@/lib/owner-schedule";
import { createAdminClient } from "@/lib/supabase/admin";
import { createSessionClient } from "@/lib/supabase/server";

// Each library function checks that the signed-in person is the owner.
async function clients() {
  return { session: await createSessionClient(), db: createAdminClient() };
}

export async function submitAppointment(
  input: NewAppointment,
): Promise<OwnerResult> {
  const { session, db } = await clients();
  const result = await addAppointment({ session, db }, input);
  if (result.ok) {
    const startsAt = istanbulInstant(input.date, toMinutes(input.time));
    after(() =>
      notifyAppointment(db, {
        event: "booked",
        by: "owner",
        appointment: {
          staffId: input.staffId,
          startsAt: startsAt.toISOString(),
        },
      }),
    );
    revalidatePath("/panel");
  }
  return result;
}

export async function loadFreeMoveTimes(
  id: string,
  to: { staffId: string; date: string },
): Promise<string[]> {
  return loadMoveTimes(await clients(), id, to);
}

export async function submitMove(
  id: string,
  to: { staffId: string; date: string; time: string },
): Promise<MoveResult> {
  const { session, db } = await clients();
  const result = await moveAppointment({ session, db }, id, to);
  if (result.ok) {
    after(() =>
      notifyAppointment(db, {
        event: "moved",
        by: "owner",
        appointment: { id },
        from: result.from,
      }),
    );
  }
  // Also after a refusal: someone else may have taken the time.
  revalidatePath("/panel");
  return result;
}

export async function submitBlock(input: NewBlock): Promise<OwnerResult> {
  const result = await blockHours(await clients(), input);
  if (result.ok) revalidatePath("/panel");
  return result;
}

export async function submitEntryChange(
  id: string,
  change: EntryChange,
): Promise<OwnerResult> {
  const { session, db } = await clients();
  const result = await changeEntry({ session, db }, id, change);
  if (result.ok && change === "cancel") {
    after(() =>
      notifyAppointment(db, {
        event: "cancelled",
        by: "owner",
        appointment: { id },
      }),
    );
  }
  // Also after "changed", so the owner sees what the entry looks like now.
  revalidatePath("/panel", "layout");
  return result;
}

/** For the appointments left standing when someone goes on leave. */
export async function submitCancelAll(ids: string[]): Promise<OwnerResult> {
  const { session, db } = await clients();
  const result = await cancelAppointments({ session, db }, ids);
  if (result.ok) {
    after(async () => {
      for (const id of result.ids) {
        await notifyAppointment(db, {
          event: "cancelled",
          by: "owner",
          appointment: { id },
        });
      }
    });
  }
  revalidatePath("/panel", "layout");
  return result.ok ? { ok: true } : result;
}
