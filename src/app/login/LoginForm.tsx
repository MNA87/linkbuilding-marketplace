"use client";

import { useEffect, useRef, useState } from "react";
import { getSession, signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import type { Locale } from "@/lib/i18n/locale";
import { translateMessage } from "@/lib/i18n/messages";
import { loginSchema } from "@/lib/validations/auth";
import { roleHome } from "@/lib/roleHome";
import { PasswordField } from "@/components/PasswordField";
import { AuthError, authButton, authLink } from "@/components/AuthCard";
import { Field } from "@/app/(customer)/dashboard/account/ui";

// As thrown by authorize() in src/lib/auth.ts (not imported: that file is server-only).
const CODE_NEEDED = "CODE_NODIG";

const T = {
  nl: {
    invalid: "Ongeldige invoer",
    wrong: "E-mailadres of wachtwoord onjuist.",
    generic: "Er ging iets mis. Probeer het opnieuw.",
    oneMoreStep: "Nog één stap",
    backupHelp: "Vul een van je reservecodes in. Elke code werkt één keer.",
    appHelp: "Open je authenticator-app (bijv. Google Authenticator) en vul de code van 6 cijfers in.",
    backupCode: "Reservecode",
    appCode: "Code uit je app",
    rememberDevice: "Onthoud dit apparaat 30 dagen",
    busy: "Bezig...",
    login: "Inloggen",
    back: "← Terug",
    useApp: "Code uit de app gebruiken",
    lostPhone: "Telefoon kwijt? Gebruik een reservecode",
    email: "E-mailadres",
    password: "Wachtwoord",
    remember: "Onthoud mij",
    forgot: "Wachtwoord vergeten?",
  },
  en: {
    invalid: "Invalid input",
    wrong: "Incorrect email address or password.",
    generic: "Something went wrong. Please try again.",
    oneMoreStep: "One more step",
    backupHelp: "Enter one of your backup codes. Each code works once.",
    appHelp: "Open your authenticator app (e.g. Google Authenticator) and enter the 6-digit code.",
    backupCode: "Backup code",
    appCode: "Code from your app",
    rememberDevice: "Remember this device for 30 days",
    busy: "Please wait...",
    login: "Log in",
    back: "← Back",
    useApp: "Use the code from the app",
    lostPhone: "Lost your phone? Use a backup code",
    email: "Email address",
    password: "Password",
    remember: "Remember me",
    forgot: "Forgot your password?",
  },
};

export default function LoginForm({ locale = "nl" }: { locale?: Locale }) {
  const t = T[locale];
  const say = (msg: string) => translateMessage(msg, locale);
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  // Tweestapsverificatie: after the password, the code from the app (or a
  // reservecode when the phone is lost).
  const [step, setStep] = useState<"password" | "code">("password");
  const [code, setCode] = useState("");
  const [backup, setBackup] = useState(false);
  // "Onthoud mij": 30 days logged in instead of 1 (an admin always 1), and
  // with tweestapsverificatie no code on this device for 30 days.
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Scroll a fresh error into view — on a phone/tablet the banner sits above
  // the fields, behind the on-screen keyboard, so it's easy to miss.
  const errorRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [error]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    // Read the values straight from the form, not from React state: on iOS
    // Safari, autofilled (and sometimes typed) values don't reliably reach a
    // controlled input's state, which left the fields blank on submit — the
    // login then silently did nothing. On the password step we also stash the
    // values so the second step (the 2FA code) can reuse them.
    const fd = new FormData(e.currentTarget);
    let em = email;
    let pw = password;
    if (step === "password") {
      em = String(fd.get("email") ?? "").trim();
      pw = String(fd.get("password") ?? "");
      setEmail(em);
      setPassword(pw);
    }
    const codeValue = step === "code" ? String(fd.get("code") ?? code) : "";

    const parsed = loginSchema.safeParse({ email: em, password: pw });
    if (!parsed.success) {
      setError(say(parsed.error.issues[0]?.message ?? t.invalid));
      return;
    }

    setLoading(true);
    try {
      const result = await signIn("credentials", {
        email: parsed.data.email,
        password: parsed.data.password,
        code: codeValue,
        remember: remember ? "1" : "0",
        redirect: false,
      });

      if (result?.error === CODE_NEEDED) {
        setStep("code");
        return;
      }
      if (result?.error) {
        // NextAuth reports a plain "CredentialsSignin" when authorize()
        // returns null (bad credentials); anything else is a message we
        // threw ourselves (e.g. unverified email) and should show as-is.
        setError(result.error === "CredentialsSignin" ? t.wrong : say(result.error));
        return;
      }

      // Direct naar de eigen omgeving: via "/" zou de publieke homepage even
      // in beeld komen voordat die doorstuurt.
      const session = await getSession();
      router.replace(roleHome(session?.user.role));
      router.refresh();
    } catch {
      setError(t.generic);
    } finally {
      setLoading(false);
    }
  }

  const rememberBox = (label: string) => (
    <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
      <input
        type="checkbox"
        checked={remember}
        onChange={(e) => setRemember(e.target.checked)}
        className="h-4 w-4 cursor-pointer rounded accent-[var(--btn-pay-bg)]"
      />
      {label}
    </label>
  );

  if (step === "code") {
    return (
      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        {error && (
          <div ref={errorRef}>
            <AuthError>{error}</AuthError>
          </div>
        )}
        <div>
          <p className="text-sm font-semibold text-ink">{t.oneMoreStep}</p>
          <p className="mt-1 text-sm text-inkSoft">
            {backup ? t.backupHelp : t.appHelp}
          </p>
        </div>
        <input
          key={backup ? "backup" : "app"}
          autoFocus
          name="code"
          aria-label={backup ? t.backupCode : t.appCode}
          value={code}
          onChange={(e) =>
            setCode(backup ? e.target.value.toUpperCase() : e.target.value.replace(/\D/g, "").slice(0, 6))
          }
          inputMode={backup ? "text" : "numeric"}
          autoComplete="one-time-code"
          placeholder={backup ? "XXXX-XXXX" : "123456"}
          className="w-full rounded-lg border border-line px-3 py-3 text-center font-mono text-2xl tracking-[0.4em] focus:outline-none focus:ring-2 focus:ring-[var(--btn-pay-bg)]"
        />
        {rememberBox(t.rememberDevice)}
        <button
          type="submit"
          disabled={loading || (backup ? code.trim().length < 8 : code.length !== 6)}
          className={authButton}
        >
          {loading ? t.busy : t.login}
        </button>
        <div className="flex items-center justify-between text-xs">
          <button
            type="button"
            onClick={() => {
              setStep("password");
              setCode("");
              setError(null);
            }}
            className="text-inkSoft hover:text-ink"
          >
            {t.back}
          </button>
          <button
            type="button"
            onClick={() => {
              setBackup((b) => !b);
              setCode("");
              setError(null);
            }}
            className={authLink}
          >
            {backup ? t.useApp : t.lostPhone}
          </button>
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
      {error && <AuthError>{error}</AuthError>}
      <Field
        id="email"
        name="email"
        label={t.email}
        type="email"
        autoComplete="email"
        required
        defaultValue={email}
      />
      <PasswordField
        id="password"
        name="password"
        label={t.password}
        autoComplete="current-password"
        required
        defaultValue={password}
      />
      <div className="flex items-center justify-between gap-3">
        {rememberBox(t.remember)}
        <a href={locale === "en" ? "/forgot-password?lang=en" : "/forgot-password"} className={`text-sm ${authLink}`}>
          {t.forgot}
        </a>
      </div>
      <button type="submit" disabled={loading} className={authButton}>
        {loading ? t.busy : t.login}
      </button>
    </form>
  );
}
