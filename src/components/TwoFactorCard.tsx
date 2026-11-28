"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Lock, ShieldCheck } from "lucide-react";
import {
  confirmTwoFactorAction,
  disableTwoFactorAction,
  newBackupCodesAction,
  startTwoFactorAction,
} from "@/lib/actions/twoFactor";
import { useSay, useTx } from "@/components/AppLocale";

const EN: Record<string, string> = {
  "Bewaar deze reservecodes": "Save these backup codes",
  "Telefoon kwijt? Met elk van deze codes kom je één keer binnen. Print ze of zet ze in je wachtwoordkluis: je ziet ze maar één keer.":
    "Lost your phone? Each of these codes gets you in once. Print them or store them in your password manager: you only see them once.",
  "Ik heb ze bewaard": "I have saved them",
  "Tweestapsverificatie staat aan.": "Two-step verification is on.",
  "Sinds {date} · nog {n} reservecode": "Since {date} · {n} backup code left",
  "Sinds {date} · nog {n} reservecodes": "Since {date} · {n} backup codes left",
  "Vul een code uit je app (of een reservecode) in om tweestapsverificatie uit te zetten.":
    "Enter a code from your app (or a backup code) to turn off two-step verification.",
  "Vul een code uit je app in voor nieuwe reservecodes. De oude werken daarna niet meer.":
    "Enter a code from your app for new backup codes. The old ones will stop working.",
  "Mislukt.": "Failed.",
  "Bezig...": "Working...",
  Uitzetten: "Turn off",
  "Nieuwe codes": "New codes",
  Annuleren: "Cancel",
  "Nieuwe reservecodes": "New backup codes",
  "QR-code voor je authenticator-app": "QR code for your authenticator app",
  "Installeer Google Authenticator of Microsoft Authenticator op je telefoon.": "Install Google Authenticator or Microsoft Authenticator on your phone.",
  "Scan deze QR-code met de app.": "Scan this QR code with the app.",
  "Lukt scannen niet? Vul in de app deze sleutel in:": "Scanning does not work? Enter this key in the app:",
  "Vul de code van 6 cijfers in die de app toont:": "Enter the 6-digit code shown in the app:",
  "Code uit je app": "Code from your app",
  Aanzetten: "Turn on",
  "Tweestapsverificatie staat uit.": "Two-step verification is off.",
  "Naast je wachtwoord vraagt het platform dan een code van je telefoon. Zelfs met je wachtwoord komt niemand dan in je account.":
    "Besides your password, the platform then asks for a code from your phone. Even with your password, nobody gets into your account.",
};

const codeInput =
  "h-10 w-36 rounded-lg border border-line px-3 text-center font-mono text-base tracking-[0.3em] focus:outline-none focus:ring-2 focus:ring-[var(--btn-pay-bg)]";

// Account → Inloggen: tweestapsverificatie with an app on the phone. Off:
// "Aanzetten" shows a QR code to scan and asks for one code; then the
// reservecodes, once. On: turn it off or get new reservecodes, each with a
// current code.
export default function TwoFactorCard({
  enabledAt,
  backupLeft,
  required = false,
}: {
  enabledAt: string | null;
  backupLeft: number;
  required?: boolean;
}) {
  const router = useRouter();
  // Klant in het Engels; de admin (zonder taal-provider) blijft Nederlands.
  const tx = useTx(EN);
  const say = useSay();
  const [pending, startTransition] = useTransition();
  const [setup, setSetup] = useState<{ qr: string; key: string } | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [code, setCode] = useState("");
  const [manage, setManage] = useState<"off" | "codes" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = (fn: () => Promise<void>) =>
    startTransition(async () => {
      setError(null);
      await fn();
    });
  const digits = (v: string) => v.replace(/\D/g, "").slice(0, 6);

  // Just turned on, or new ones: the reservecodes, shown this once.
  if (codes) {
    return (
      <div className="space-y-3 text-sm">
        <p className="flex items-center gap-2 font-semibold text-ink">
          <ShieldCheck size={18} className="text-[var(--btn-pay-bg)]" /> {tx("Bewaar deze reservecodes")}
        </p>
        <p className="text-inkSoft">
          {tx("Telefoon kwijt? Met elk van deze codes kom je één keer binnen. Print ze of zet ze in je wachtwoordkluis: je ziet ze maar één keer.")}
        </p>
        <div className="grid grid-cols-2 gap-2 font-mono sm:grid-cols-4">
          {codes.map((c) => (
            <span key={c} className="rounded bg-gray-100 px-2 py-1 text-center">
              {c}
            </span>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            setCodes(null);
            router.refresh();
          }}
          className="btn-pay rounded-lg px-4 py-2 font-semibold"
        >
          {tx("Ik heb ze bewaard")}
        </button>
      </div>
    );
  }

  if (enabledAt) {
    return (
      <div className="space-y-3 text-sm">
        <div className="flex items-start gap-3.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--pay-soft)] text-[var(--btn-pay-bg)]">
            <ShieldCheck size={18} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-ink">{tx("Tweestapsverificatie staat aan.")}</p>
            <p className="text-inkSoft">
              {tx(backupLeft === 1 ? "Sinds {date} · nog {n} reservecode" : "Sinds {date} · nog {n} reservecodes", { date: enabledAt, n: backupLeft })}
            </p>
          </div>
        </div>
        {manage ? (
          <div className="rounded-lg border border-line bg-gray-50/60 p-3">
            <p className="text-inkSoft">
              {manage === "off"
                ? tx("Vul een code uit je app (of een reservecode) in om tweestapsverificatie uit te zetten.")
                : tx("Vul een code uit je app in voor nieuwe reservecodes. De oude werken daarna niet meer.")}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <input
                autoFocus
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                aria-label="Code"
                autoComplete="one-time-code"
                placeholder="123456"
                className={codeInput}
              />
              <button
                type="button"
                disabled={pending || code.trim().length < 6}
                onClick={() =>
                  run(async () => {
                    if (manage === "off") {
                      const r = await disableTwoFactorAction(code);
                      if (r.error) return setError(say(r.error));
                      setManage(null);
                      setCode("");
                      router.refresh();
                    } else {
                      const r = await newBackupCodesAction(code);
                      if (r.error || !r.backupCodes) return setError(say(r.error ?? tx("Mislukt.")));
                      setManage(null);
                      setCode("");
                      setCodes(r.backupCodes);
                    }
                  })
                }
                className={`rounded-lg px-4 py-2 font-semibold disabled:opacity-60 ${
                  manage === "off" ? "bg-red-600 text-white hover:bg-red-700" : "btn-pay"
                }`}
              >
                {pending ? tx("Bezig...") : tx(manage === "off" ? "Uitzetten" : "Nieuwe codes")}
              </button>
              <button
                type="button"
                onClick={() => {
                  setManage(null);
                  setCode("");
                  setError(null);
                }}
                className="text-inkSoft hover:text-ink"
              >
                {tx("Annuleren")}
              </button>
            </div>
            {required && manage === "off" && (
              <p className="mt-2 text-xs text-amber-700">
                Voor een admin-account is dit verplicht; zet het daarna weer aan.
              </p>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap gap-4">
            <button
              type="button"
              onClick={() => setManage("codes")}
              className="font-medium text-[var(--btn-pay-bg)] hover:underline"
            >
              {tx("Nieuwe reservecodes")}
            </button>
            <button type="button" onClick={() => setManage("off")} className="text-inkSoft hover:text-red-600">
              {tx("Uitzetten")}
            </button>
          </div>
        )}
        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>
    );
  }

  if (setup) {
    return (
      <div className="flex flex-col gap-5 text-sm sm:flex-row">
        {/* eslint-disable-next-line @next/next/no-img-element -- a data: URL, nothing to optimise */}
        <img
          src={setup.qr}
          alt={tx("QR-code voor je authenticator-app")}
          className="h-44 w-44 shrink-0 rounded-lg border border-line"
        />
        <ol className="space-y-2.5">
          <li>
            <b>1.</b> {tx("Installeer Google Authenticator of Microsoft Authenticator op je telefoon.")}
          </li>
          <li>
            <b>2.</b> {tx("Scan deze QR-code met de app.")}
            <span className="mt-1 block text-xs text-inkSoft">
              {tx("Lukt scannen niet? Vul in de app deze sleutel in:")} <span className="font-mono text-ink">{setup.key}</span>
            </span>
          </li>
          <li>
            <b>3.</b> {tx("Vul de code van 6 cijfers in die de app toont:")}
          </li>
          <li className="flex flex-wrap items-center gap-2">
            <input
              autoFocus
              value={code}
              onChange={(e) => setCode(digits(e.target.value))}
              inputMode="numeric"
              autoComplete="one-time-code"
              aria-label={tx("Code uit je app")}
              placeholder="123456"
              className={codeInput}
            />
            <button
              type="button"
              disabled={pending || code.length !== 6}
              onClick={() =>
                run(async () => {
                  const r = await confirmTwoFactorAction(code);
                  if (r.error || !r.backupCodes) return setError(say(r.error ?? tx("Mislukt.")));
                  setSetup(null);
                  setCode("");
                  setCodes(r.backupCodes);
                })
              }
              className="btn-pay rounded-lg px-4 py-2 font-semibold disabled:opacity-60"
            >
              {pending ? tx("Bezig...") : tx("Aanzetten")}
            </button>
          </li>
          {error && <li className="text-red-600">{error}</li>}
        </ol>
      </div>
    );
  }

  return (
    // On a phone the button goes under the text, so the text keeps its width.
    <div className="flex flex-col gap-3.5 text-sm sm:flex-row sm:items-start">
      <div className="flex min-w-0 flex-1 items-start gap-3.5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-inkSoft">
          <Lock size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-ink">{tx("Tweestapsverificatie staat uit.")}</p>
          <p className="text-inkSoft">
            {tx("Naast je wachtwoord vraagt het platform dan een code van je telefoon. Zelfs met je wachtwoord komt niemand dan in je account.")}
          </p>
          {error && <p className="mt-1 text-red-600">{error}</p>}
        </div>
      </div>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          run(async () => {
            const r = await startTwoFactorAction();
            if (r.error || !r.qr || !r.key) return setError(say(r.error ?? tx("Mislukt.")));
            setSetup({ qr: r.qr, key: r.key });
          })
        }
        className="btn-pay inline-flex shrink-0 items-center justify-center gap-1.5 self-stretch rounded-lg px-4 py-2.5 font-semibold disabled:opacity-60 sm:self-start sm:py-2"
      >
        <ShieldCheck size={15} /> {pending ? tx("Bezig...") : tx("Aanzetten")}
      </button>
    </div>
  );
}
