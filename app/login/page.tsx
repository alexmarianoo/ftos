"use client";

import { FormEvent, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button, Field, Input } from "@/components/ui";
import { NOT_APPROVED_MESSAGE, hasApprovedAccess } from "@/lib/approved-access";
import { safeInternalPath } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";

function translateAuthError(message: string) {
  const normalized = message.toLowerCase();
  if (normalized.includes("invalid login credentials")) {
    return "Invalid email or password.";
  }
  if (normalized.includes("email not confirmed")) {
    return "Confirm your email before signing in.";
  }
  if (normalized.includes("password")) {
    return "The password does not meet the minimum requirements.";
  }
  return message;
}

function messageFromQuery(error: string | null) {
  if (error === "not_approved") return NOT_APPROVED_MESSAGE;
  if (error === "auth") return "Sign-in could not be completed. Try again.";
  if (error === "config") {
    return "This app is missing its Supabase connection settings.";
  }
  return null;
}

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = safeInternalPath(searchParams.get("next"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(
    messageFromQuery(searchParams.get("error")),
  );
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage(null);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setPending(false);
        setMessage(translateAuthError(error.message));
        return;
      }

      if (!(await hasApprovedAccess(supabase))) {
        await supabase.auth.signOut();
        setPending(false);
        setMessage(NOT_APPROVED_MESSAGE);
        return;
      }

      setPending(false);
      router.replace(nextPath);
      router.refresh();
    } catch {
      setPending(false);
      setMessage("This app is missing its Supabase connection settings.");
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-background px-4">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-md rounded-[var(--radius-card)] border border-border bg-card p-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] bg-primary text-sm font-semibold text-primary-foreground">
            FT
          </div>
          <div>
            <h1 className="text-xl font-semibold text-foreground">Fast Tennis OS</h1>
            <p className="text-sm text-muted-foreground">
              Internal access · Fast Tennis USA
            </p>
          </div>
        </div>

        <form className="space-y-4" onSubmit={onSubmit}>
          <Field label="Email">
            <Input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </Field>
          <Field label="Password">
            <Input
              type="password"
              autoComplete="current-password"
              required
              minLength={6}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </Field>
          {message ? (
            <p className="text-sm text-error-fg" role="alert">
              {message}
            </p>
          ) : null}
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Please wait…" : "Sign in"}
          </Button>
        </form>
      </div>
    </div>
  );
}
