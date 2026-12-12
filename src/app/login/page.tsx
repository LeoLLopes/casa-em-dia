import { LoginForm } from "@/components/auth/login-form";

const ERRORS: Record<string, string> = {
  link_invalido: "Esse link venceu ou já foi usado. Peça um novo abaixo.",
  casa: "Você entrou, mas não consegui criar a sua casa. Peça um novo link para tentar de novo.",
  config: "O Supabase ainda não está configurado: preencha o .env.local e reinicie o servidor.",
};

export default function LoginPage({ searchParams }: { searchParams: { error?: string; next?: string } }) {
  return (
    <LoginForm
      initialError={searchParams.error ? (ERRORS[searchParams.error] ?? null) : null}
      next={searchParams.next ?? "/hoje"}
    />
  );
}
