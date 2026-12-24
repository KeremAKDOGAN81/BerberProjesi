"use client";

import { useRouter } from "next/navigation";
import { Select } from "@/components/form";

type Option = { id: string; name: string };

export function IncomeFilters({
  month,
  services,
  staff,
  serviceId = "",
  staffId = "",
}: {
  month: string;
  services: Option[];
  staff: Option[];
  serviceId?: string;
  staffId?: string;
}) {
  const router = useRouter();
  function show(hizmet: string, kisi: string) {
    const query = new URLSearchParams({
      ay: month,
      ...(hizmet && { hizmet }),
      ...(kisi && { kisi }),
    });
    router.push(`/panel/gelir?${query}`, { scroll: false });
  }
  const list = (items: Option[]) =>
    items.map(({ id, name }) => (
      <option key={id} value={id}>
        {name}
      </option>
    ));
  return (
    <div className="mt-6 grid grid-cols-2 gap-3 lg:mt-0 lg:w-104 lg:[&>div]:mb-0">
      <Select
        label="Hizmet"
        value={serviceId}
        onChange={(id) => show(id, staffId)}
      >
        <option value="">Hepsi</option>
        {list(services)}
      </Select>
      <Select
        label="Çalışan"
        value={staffId}
        onChange={(id) => show(serviceId, id)}
      >
        <option value="">Herkes</option>
        {list(staff)}
      </Select>
    </div>
  );
}
