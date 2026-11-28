"use client";

import { useState } from "react";
import { forgotPasswordSchema } from "@/lib/validations/auth";
import { AuthError, AuthNotice, authButton } from "@/components/AuthCard";
import { Field } from "@/app/(customer)/dashboard/account/ui";
import { forgotPasswordAction } from "./actions";
import { useAppLocale, useSay } from "@/components/AppLocale";

const GENERIC_EN: Record<string, string> = {
  "Als er een account bestaat met dit e-mailadres, hebben we een e-mail gestuurd met instructies.":
    "If an account exists with this email address, we have sent an email with instructions.",
};

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const en = useAppLocale() === "en";
  const say = useSay();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);

    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setError(say(parsed.error.issues[0]?.message ?? "Ongeldige invoer"));
      return;
    }

    setLoading(true);
    try {
      const result = await forgotPasswordAction({ ...parsed.data, locale: en ? "en" : "nl" });
      setMessage(en ? GENERIC_EN[result.message] ?? say(result.message) : result.message);
    } catch {
      setError(say("Er ging iets mis. Probeer het opnieuw."));
    } finally {
      setLoading(false);
    }
  }

  if (message) {
    return (
      <div className="mt-6">
        <AuthNotice>{message}</AuthNotice>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
      {error && <AuthError>{error}</AuthError>}
      <Field
        id="email"
        label={en ? "Email address" : "E-mailadres"}
        type="email"
        autoComplete="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <button type="submit" disabled={loading} className={authButton}>
        {loading ? (en ? "Please wait..." : "Bezig...") : en ? "Send the link" : "Stuur de link"}
      </button>
    </form>
  );
}
