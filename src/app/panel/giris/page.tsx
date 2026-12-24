import { FreshForm } from "@/components/fresh-form";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">Panele giriş</h1>
      <FreshForm>
        <LoginForm />
      </FreshForm>
    </>
  );
}
