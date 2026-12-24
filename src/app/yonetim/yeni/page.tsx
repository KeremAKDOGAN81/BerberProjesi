import { redirect } from "next/navigation";
import { FreshForm } from "@/components/fresh-form";
import { Loading, Scene } from "@/components/motion";
import { Sign } from "@/components/sign";
import { loadPanelSession } from "@/lib/panel-session";
import { createSessionClient } from "@/lib/supabase/server";
import { NewSalonForm } from "./new-salon-form";

export default function NewSalonPage() {
  return (
    <Scene>
      <Sign title="Salon ekle" />
      <Loading>
        <Content />
      </Loading>
    </Scene>
  );
}

async function Content() {
  const session = await loadPanelSession(await createSessionClient());
  if (!session?.isSiteAdmin) redirect("/panel");
  return (
    <FreshForm>
      <NewSalonForm />
    </FreshForm>
  );
}
