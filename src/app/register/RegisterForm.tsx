"use client";

import type { Locale } from "@/lib/i18n/locale";
import { translateMessage } from "@/lib/i18n/messages";
import { useState } from "react";
import { Check, Mail } from "lucide-react";
import { REFERRAL_SOURCES, registerSchema } from "@/lib/validations/auth";
import { COUNTRIES } from "@/lib/countries";
import { PasswordField, PasswordRules } from "@/components/PasswordField";
import { inputClass } from "@/app/(customer)/dashboard/account/ui";
import { registerAction, resendVerificationAction } from "./actions";

function Field({
  label,
  hint,
  ...input
}: { label: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-ink">{label}</span>
      <input {...input} className={inputClass} />
      {hint && <span className="mt-1 block text-xs text-inkSoft">{hint}</span>}
    </label>
  );
}

function Select({
  label,
  children,
  ...select
}: { label: string; children: React.ReactNode } & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-ink">{label}</span>
      {/* A select counts as read-only in CSS, so not inputClass's grey. */}
      <select {...select} className={inputClass.replace(/\S*read-only:\S+/g, "")}>
        {children}
      </select>
    </label>
  );
}

function Checkbox({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  children: React.ReactNode;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 text-sm text-ink">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span
        aria-hidden
        className={`mt-px flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--btn-pay-bg)] peer-focus-visible:ring-offset-1 ${
          checked ? "bg-[var(--btn-pay-bg)] text-white" : "border-[1.5px] border-gray-400 bg-white"
        }`}
      >
        {checked && <Check size={13} strokeWidth={3} />}
      </span>
      <span>{children}</span>
    </label>
  );
}

const T = {
  nl: {
    checkMail: "Check je e-mail",
    sentLink: "We hebben een link gestuurd naar",
    clickIt: "Klik erop om verder te gaan.",
    nothing: "Niets ontvangen? Kijk in je spam, of",
    resend: "stuur de link opnieuw",
    title: "Account aanmaken",
    firstName: "Voornaam",
    lastName: "Achternaam",
    email: "E-mailadres",
    emailPh: "naam@bedrijf.nl",
    password: "Wachtwoord",
    confirm: "Bevestig wachtwoord",
    company: "Bedrijfsnaam",
    phone: "Telefoonnummer",
    phonePh: "06 12345678",
    country: "Land",
    heardFrom: "Waar ken je ons van?",
    choose: "Kies een optie",
    agree: "Ik ga akkoord met de",
    terms: "voorwaarden",
    and: "en het",
    privacy: "privacybeleid",
    busy: "Bezig...",
    haveAccount: "Heb je al een account?",
    login: "Inloggen",
  },
  en: {
    checkMail: "Check your email",
    sentLink: "We have sent a link to",
    clickIt: "Click it to continue.",
    nothing: "Nothing received? Check your spam folder, or",
    resend: "send the link again",
    title: "Create an account",
    firstName: "First name",
    lastName: "Last name",
    email: "Email address",
    emailPh: "name@company.com",
    password: "Password",
    confirm: "Confirm password",
    company: "Company name",
    phone: "Phone number",
    phonePh: "+44 20 1234 5678",
    country: "Country",
    heardFrom: "Where did you hear about us?",
    choose: "Choose an option",
    agree: "I agree to the",
    terms: "terms and conditions",
    and: "and the",
    privacy: "privacy policy",
    busy: "Please wait...",
    haveAccount: "Already have an account?",
    login: "Log in",
  },
};

// Hoe een nieuwe klant ons vond: de opgeslagen waarde blijft Nederlands.
const REFERRAL_EN: Record<string, string> = { "Via een bekende": "Through someone I know", Anders: "Other" };
const RESENT_EN: Record<string, string> = {
  "Als dit adres nog bevestigd moet worden, hebben we een nieuwe link gestuurd.":
    "If this address still needs confirming, we have sent a new link.",
};

export default function RegisterForm({ locale = "nl" }: { locale?: Locale }) {
  const t = T[locale];
  const en = locale === "en";
  const say = (m: string) => (en ? RESENT_EN[m] ?? translateMessage(m, locale) : m);
  const countryName = (code: string, nl: string) =>
    en ? (new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? nl) : nl;
  // Publisher self-registration is off for now — the platform only sells the
  // operator's own sites, so every signup is a customer.
  const accountType = "customer" as const;
  const [values, setValues] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirmPassword: "",
    companyName: "",
    phone: "",
    country: "NL",
    referralSource: "",
  });
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);
  const [resent, setResent] = useState<string | null>(null);

  const bind = (name: keyof typeof values) => ({
    name,
    value: values[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setValues((v) => ({ ...v, [name]: e.target.value })),
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const input = { accountType, ...values, acceptedTerms };
    const parsed = registerSchema.safeParse(input);
    if (!parsed.success) {
      setError(say(parsed.error.issues[0]?.message ?? "Ongeldige invoer"));
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      for (const [key, value] of Object.entries(input)) formData.set(key, String(value));
      formData.set("locale", locale);
      const result = await registerAction({ error: null, success: false }, formData);
      if (!result.success) {
        setError(say(result.error ?? "Er ging iets mis, probeer het opnieuw."));
        return;
      }
      // No auto-login — the account can't be used until the verification
      // link in the email is clicked.
      setRegisteredEmail(parsed.data.email);
    } catch {
      setError(say("Er ging iets mis. Probeer het opnieuw."));
    } finally {
      setLoading(false);
    }
  }

  if (registeredEmail) {
    return (
      <div className="text-center">
        <span className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[var(--pay-soft)] text-[var(--btn-pay-bg)]">
          <Mail size={28} />
        </span>
        <h1 className="font-serif text-[28px] tracking-tight text-ink">{t.checkMail}</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink/80">
          {t.sentLink} <strong className="font-semibold">{registeredEmail}</strong>.
          <br />
          {t.clickIt}
        </p>
        <p className="mt-5 text-[13px] text-inkSoft">
          {resent ?? (
            <>
              {t.nothing}{" "}
              <button
                type="button"
                onClick={async () =>
                  setResent(
                    say((await resendVerificationAction(registeredEmail).catch(() => null))?.message ?? "Er ging iets mis.")
                  )
                }
                className="font-semibold text-[var(--btn-pay-bg)] hover:underline"
              >
                {t.resend}
              </button>
              .
            </>
          )}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <h1 className="mb-6 font-serif text-[30px] tracking-tight text-ink">{t.title}</h1>

      <div className="space-y-4">
        {error && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}
        <div className="grid grid-cols-2 gap-4">
          <Field label={t.firstName} required autoComplete="given-name" {...bind("firstName")} />
          <Field label={t.lastName} required autoComplete="family-name" {...bind("lastName")} />
        </div>
        <Field
          label={t.email}
          type="email"
          required
          autoComplete="email"
          placeholder={t.emailPh}
          {...bind("email")}
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <PasswordField label={t.password} required autoComplete="new-password" {...bind("password")} />
          <PasswordField
            label={t.confirm}
            required
            autoComplete="new-password"
            {...bind("confirmPassword")}
          />
        </div>
        {values.password && <PasswordRules value={values.password} />}
        <Field label={t.company} required autoComplete="organization" {...bind("companyName")} />
        <Field
          label={t.phone}
          type="tel"
          required
          autoComplete="tel"
          placeholder={t.phonePh}
          {...bind("phone")}
        />
        <Select label={t.country} required {...bind("country")}>
          {COUNTRIES.map((c) => (
            <option key={c.code} value={c.code}>
              {countryName(c.code, c.name)}
            </option>
          ))}
        </Select>
        <Select label={t.heardFrom} required {...bind("referralSource")}>
          <option value="" disabled>
            {t.choose}
          </option>
          {REFERRAL_SOURCES.map((r) => (
            <option key={r} value={r}>
              {en ? REFERRAL_EN[r] ?? r : r}
            </option>
          ))}
        </Select>

        <Checkbox checked={acceptedTerms} onChange={setAcceptedTerms}>
          {t.agree}{" "}
          <a href={en ? "/en/terms" : "/voorwaarden"} target="_blank" rel="noreferrer" className="text-[var(--btn-pay-bg)] underline underline-offset-2">
            {t.terms}
          </a>{" "}
          {t.and}{" "}
          <a href={en ? "/en/privacy" : "/privacy"} target="_blank" rel="noreferrer" className="text-[var(--btn-pay-bg)] underline underline-offset-2">
            {t.privacy}
          </a>
        </Checkbox>

        <button
          type="submit"
          disabled={loading}
          className="btn-pay w-full rounded-lg py-3 text-[15px] font-semibold transition disabled:opacity-60"
        >
          {loading ? t.busy : t.title}
        </button>
        <p className="text-center text-sm text-inkSoft">
          {t.haveAccount}{" "}
          <a href={en ? "/login?lang=en" : "/login"} className="font-semibold text-[var(--btn-pay-bg)] hover:underline">
            {t.login}
          </a>
        </p>
      </div>
    </form>
  );
}
