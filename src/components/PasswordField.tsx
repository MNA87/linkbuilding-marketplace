"use client";

import { useId, useState, type InputHTMLAttributes } from "react";
import { Check, Circle, Eye, EyeOff } from "lucide-react";
import { PASSWORD_RULES } from "@/lib/validations/auth";
import { inputClass } from "@/app/(customer)/dashboard/account/ui";
import { useAppLocale } from "./AppLocale";

// A password field with an eye to show what's typed.
//
// The eye button is a SIBLING of the <label>, not a child of it: a <button>
// nested inside a <label> is a cross-browser footgun — iPad Safari forwards a
// tap on it to the labelled input (focus) instead of firing the button, so the
// eye "does nothing" there. The label is tied to the input with htmlFor
// instead, so tapping the label still focuses the field.
export function PasswordField({
  label,
  children,
  ...input
}: { label: string; children?: React.ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
  const [visible, setVisible] = useState(false);
  const en = useAppLocale() === "en";
  const autoId = useId();
  const id = input.id ?? autoId;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">
        {label}
      </label>
      <div className="relative">
        <input {...input} id={id} type={visible ? "text" : "password"} className={`${inputClass} pr-11`} />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          // iOS/iPad Safari harden: a tap on the icon sometimes doesn't reach
          // the button (it lands on the field, or the SVG swallows it) and the
          // reveal "does nothing". z-index keeps the button above the input,
          // touch-action makes the tap a plain click, preventDefault on
          // (mouse/pointer)down stops the field stealing the tap, and
          // pointer-events on the icon let the button itself be the target.
          onMouseDown={(e) => e.preventDefault()}
          style={{ touchAction: "manipulation" }}
          aria-label={visible ? (en ? "Hide password" : "Wachtwoord verbergen") : en ? "Show password" : "Wachtwoord tonen"}
          className="absolute inset-y-0 right-0 z-20 flex w-11 items-center justify-center text-inkSoft hover:text-ink"
        >
          {visible ? (
            <EyeOff size={18} className="pointer-events-none" />
          ) : (
            <Eye size={18} className="pointer-events-none" />
          )}
        </button>
      </div>
      {children}
    </div>
  );
}

// Under a new password: each requirement turns green once it's met.
export function PasswordRules({ value }: { value: string }) {
  const en = useAppLocale() === "en";
  return (
    <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs" aria-label={en ? "Password requirements" : "Eisen aan je wachtwoord"}>
      {PASSWORD_RULES.map((r) => {
        const met = r.test(value);
        return (
          <li key={r.label} className={`flex items-center gap-1.5 ${met ? "text-emerald-700" : "text-inkSoft"}`}>
            {met ? <Check size={13} strokeWidth={3} /> : <Circle size={11} />}
            {en ? r.labelEn : r.label}
          </li>
        );
      })}
    </ul>
  );
}
