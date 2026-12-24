import { FreshForm } from "@/components/fresh-form";
import { Sign } from "@/components/sign";
import { Split } from "@/components/split";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <div className="lg:pt-10">
      <Split aside={<Sign title="Panele giriş" />}>
        <FreshForm>
          <LoginForm />
        </FreshForm>
      </Split>
    </div>
  );
}
