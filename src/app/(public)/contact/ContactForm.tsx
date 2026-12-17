"use client";

import { useState } from "react";
import { contactSchemaFor, contactSubjects, type ContactSubject } from "@/lib/validations/contact";
import { publicDict } from "@/lib/i18n/publicDict";
import type { Locale } from "@/lib/i18n/locale";
import { contactAction } from "./actions";
import { statEvent } from "@/lib/statClient";

const FIELD =
  "w-full rounded-xl border border-[#d6dadf] bg-white px-4 py-3 text-[15px] text-pub-ink outline-none transition placeholder:text-[#9aa3a0] focus:border-pub-green focus:ring-2 focus:ring-pub-green/20";
const LABEL = "mb-1.5 block text-[13.5px] font-semibold text-pub-ink";

export default function ContactForm({ defaultSubject = "analyse", locale = "nl" }: { defaultSubject?: ContactSubject; locale?: Locale }) {
  const t = publicDict(locale).contact;
  const [form, setForm] = useState({
    name: "",
    email: "",
    company: "",
    website: "",
    subject: defaultSubject,
    message: "",
    fax: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const parsed = contactSchemaFor(locale).safeParse(form);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? t.genericError);
      return;
    }
    setLoading(true);
    try {
      const result = await contactAction(parsed.data, locale);
      if (result.ok) {
        setDone(result.message);
        statEvent("contact");
      }
      else setError(result.message);
    } catch {
      setError(t.genericError);
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="rounded-2xl border border-[#cfe3d8] bg-pub-mint p-6 text-[15.5px] text-pub-greenDark" role="status">
        {done}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-4">
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[14px] text-red-800" role="alert">
          {error}
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="c-name" className={LABEL}>
            {t.name}
          </label>
          <input id="c-name" className={FIELD} autoComplete="name" required value={form.name} onChange={set("name")} />
        </div>
        <div>
          <label htmlFor="c-email" className={LABEL}>
            {t.email}
          </label>
          <input
            id="c-email"
            type="email"
            className={FIELD}
            autoComplete="email"
            required
            value={form.email}
            onChange={set("email")}
          />
        </div>
        <div>
          <label htmlFor="c-company" className={LABEL}>
            {t.company} <span className="font-normal text-pub-soft">{t.optional}</span>
          </label>
          <input id="c-company" className={FIELD} autoComplete="organization" value={form.company} onChange={set("company")} />
        </div>
        <div>
          <label htmlFor="c-website" className={LABEL}>
            {t.website} <span className="font-normal text-pub-soft">{t.optional}</span>
          </label>
          <input
            id="c-website"
            className={FIELD}
            autoComplete="url"
            placeholder={t.websitePlaceholder}
            value={form.website}
            onChange={set("website")}
          />
        </div>
      </div>
      <div>
        <label htmlFor="c-subject" className={LABEL}>
          {t.subject}
        </label>
        <select id="c-subject" className={FIELD} value={form.subject} onChange={set("subject")}>
          {contactSubjects(locale).map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="c-message" className={LABEL}>
          {t.message}
        </label>
        <textarea
          id="c-message"
          className={`${FIELD} min-h-[140px] resize-y`}
          required
          value={form.message}
          onChange={set("message")}
          placeholder={t.messagePlaceholder}
        />
      </div>
      {/* Honeypot — verborgen voor mensen, bots vullen hem wel in. */}
      <div className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden" aria-hidden="true">
        <label htmlFor="c-fax">Fax</label>
        <input id="c-fax" tabIndex={-1} autoComplete="off" value={form.fax} onChange={set("fax")} />
      </div>
      <button
        type="submit"
        disabled={loading}
        className="inline-flex items-center justify-center rounded-xl bg-pub-green px-6 py-3.5 text-[15px] font-semibold text-white transition hover:bg-pub-greenDark disabled:opacity-60"
      >
        {loading ? t.sending : t.send}
      </button>
      <p className="text-[12.5px] text-pub-soft">
        {t.privacyNote}{" "}
        <a href={t.privacyHref} className="underline hover:text-pub-ink">
          {t.privacyLink}
        </a>
        .
      </p>
    </form>
  );
}
