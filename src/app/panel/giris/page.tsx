import { FreshForm } from "@/components/fresh-form";
import { Sign } from "@/components/sign";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <>
      <Sign title="Panele giriş" />
      <FreshForm>
        <LoginForm />
      </FreshForm>
    </>
  );
}
