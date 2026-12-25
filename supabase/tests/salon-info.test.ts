import { expect, test } from "vitest";
import { loadSalonInfo, saveSalonInfo, type SalonInfo } from "@/lib/salon-info";
import { loadSalonPage } from "@/lib/salon-page";
import { admin, must, visitor } from "./helpers";
import {
  as,
  employee,
  ok,
  otherOwner,
  owner,
  refused,
  salon,
  setUpSettingsSalon,
} from "./settings-salon";

setUpSettingsSalon({ everyone: true });

const form = (
  extra: Partial<Record<keyof SalonInfo, string>> = {},
): Record<keyof SalonInfo, string> => ({
  name: "Yeni Ad",
  phone: "0380 523 12 34",
  address: "Gazi Caddesi  No: 5, Düzce",
  instagram: "@Yeni.Ad",
  ...extra,
});
const saved = {
  name: "Yeni Ad",
  phone: "+903805231234",
  address: "Gazi Caddesi No: 5, Düzce",
  instagram: "yeni.ad",
};
const read = () => loadSalonInfo(owner.client, salon.id);
const page = async () => {
  const { slug } = must(
    await admin.from("salons").select("slug").eq("id", salon.id).single(),
  );
  return loadSalonPage(admin, slug);
};

test("what the owner writes stands on the salon page, also when closed", async () => {
  expect(await saveSalonInfo(as(owner), form())).toEqual(ok);
  expect(await read()).toEqual(saved);
  const { name, ...contact } = saved;
  expect(await page()).toMatchObject({
    status: "open",
    salon: { name, contact },
  });
  must(
    await admin
      .from("salons")
      .update({ subscription_active: false })
      .eq("id", salon.id)
      .select(),
  );
  expect(await page()).toEqual({ status: "closed", name, contact });
});

test("everything but the name may be emptied again", async () => {
  await saveSalonInfo(as(owner), form());
  expect(
    await saveSalonInfo(
      as(owner),
      form({ phone: " ", address: "", instagram: "" }),
    ),
  ).toEqual(ok);
  expect(await read()).toEqual({
    name: "Yeni Ad",
    phone: null,
    address: null,
    instagram: null,
  });
});

test.each([
  [{ name: " " }, "invalid_salon_name"],
  [{ phone: "523 12 34" }, "invalid_salon_phone"],
  [{ address: "abc" }, "invalid_address"],
  [{ address: "a".repeat(201) }, "invalid_address"],
  [{ instagram: "javascript:alert(1)" }, "invalid_instagram"],
])("refuses %o", async (extra, error) => {
  expect(await saveSalonInfo(as(owner), form(extra))).toEqual(refused(error));
  expect((await read()).name).toBe("Test Salonu");
});

test("nobody else can change it, and the database refuses unsafe links", async () => {
  for (const session of [employee.client, visitor]) {
    expect(await saveSalonInfo({ session }, form())).toEqual(
      refused("not_allowed"),
    );
  }
  // This changes only the other owner's own salon.
  expect(await saveSalonInfo(as(otherOwner), form())).toEqual(ok);
  expect((await read()).name).toBe("Test Salonu");

  // Straight to the database, past our own checks.
  for (const session of [employee.client, otherOwner.client]) {
    const { data } = await session
      .from("salons")
      .update({ phone: "+903805231234" })
      .eq("id", salon.id)
      .select("id");
    expect(data ?? []).toEqual([]);
  }
  for (const values of [
    { phone: "javascript:alert(1)" },
    { instagram: "a/../b" },
    { address: " " },
  ]) {
    const { error } = await owner.client
      .from("salons")
      .update(values)
      .eq("id", salon.id);
    expect(error?.code, JSON.stringify(values)).toBe("23514");
  }
});
