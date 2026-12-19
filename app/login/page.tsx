"use client";

import { FormEvent, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, Field, Input } from "@/components/ui";
import { safeInternalPath } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";

function translateAuthError(message: string) {
  const normalized = message.toLowerCase();
  if (normalized.includes("invalid login credentials")) {
    return "E-mail ou senha inválidos.";
  }
  if (normalized.includes("email not confirmed")) {
    return "Confirme o e-mail antes de entrar.";
  }
  if (normalized.includes("user already registered")) {
    return "Este e-mail já está cadastrado.";
  }
  if (normalized.includes("password")) {
    return "A senha não atende aos requisitos mínimos.";
  }
  return message;
}

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = safeInternalPath(searchParams.get("next"));
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage(null);

    const supabase = createClient();

    if (mode === "signup") {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
        },
      });
      setPending(false);
      if (error) {
        setMessage(translateAuthError(error.message));
        return;
      }
      if (data.session) {
        router.replace(nextPath);
        router.refresh();
        return;
      }
      setMessage(
        "Conta criada. Se a confirmação de e-mail estiver ativa, abra o link enviado para concluir o acesso.",
      );
      return;
    }

    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setPending(false);
    if (error) {
      setMessage(translateAuthError(error.message));
      return;
    }
    router.replace(nextPath);
    router.refresh();
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--navy)] px-4">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--court)] font-semibold text-white">
            FT
          </div>
          <div>
            <h1 className="text-xl font-semibold text-[var(--ink)]">Fast Tennis OS</h1>
            <p className="text-sm text-[var(--muted)]">
              Acesso interno · Fast Tennis USA
            </p>
          </div>
        </div>

        <div className="mb-5 grid grid-cols-2 rounded-lg bg-[var(--panel)] p-1">
          <button
            type="button"
            className={`rounded-md px-3 py-2 text-sm ${mode === "signin" ? "bg-white font-medium shadow-sm" : "text-[var(--muted)]"}`}
            onClick={() => setMode("signin")}
          >
            Entrar
          </button>
          <button
            type="button"
            className={`rounded-md px-3 py-2 text-sm ${mode === "signup" ? "bg-white font-medium shadow-sm" : "text-[var(--muted)]"}`}
            onClick={() => setMode("signup")}
          >
            Criar conta
          </button>
        </div>

        <form className="space-y-4" onSubmit={onSubmit}>
          <Field label="E-mail">
            <Input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </Field>
          <Field label="Senha">
            <Input
              type="password"
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              required
              minLength={6}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </Field>
          {message ? <p className="text-sm text-[var(--ink)]">{message}</p> : null}
          <Button type="submit" className="w-full" disabled={pending}>
            {pending
              ? "Aguarde…"
              : mode === "signup"
                ? "Criar conta"
                : "Entrar"}
          </Button>
        </form>
      </div>
    </div>
  );
}
