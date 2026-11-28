"use client";

import { useEffect, useRef, useState } from "react";
import { DURATION_YEARS, durationLabel } from "@/lib/placementPeriod";
import DatePicker, { formatDay } from "@/components/DatePicker";
import { useAppLocale, useTx } from "@/components/AppLocale";

const EN: Record<string, string> = {
  "Gaat online zodra wij je bestelling hebben gecontroleerd.": "Goes online as soon as we have checked your order.",
  "Wanneer online?": "When online?",
  "Zo snel mogelijk": "As soon as possible",
  "Op een datum": "On a date",
  "Gaat online op {day}, 's ochtends.": "Goes online on {day}, in the morning.",
  Wijzig: "Change",
  Periode: "Period",
};

// "Wanneer online?" and "Periode" — shared by the blog and homepage-link
// order forms. The price per option is the yearly price x years (excl. VAT);
// a blog article has no "Periode" (it stays online for good).
export default function PlacementOptions({
  publishOn,
  durationYears,
  onPublishOnChange,
  onDurationYearsChange,
  yearlyPrice,
  scheduleMin,
  scheduleMax,
  inputClass,
  directNote = "Gaat online zodra wij je bestelling hebben gecontroleerd.",
  showPeriod = true,
}: {
  publishOn: string;
  durationYears: number;
  onPublishOnChange: (value: string) => void;
  onDurationYearsChange: (value: number) => void;
  yearlyPrice: number;
  scheduleMin: string;
  scheduleMax: string;
  inputClass: string;
  directNote?: string;
  // Off for a site/product bought for good ("Permanent").
  showPeriod?: boolean;
}) {
  const tx = useTx(EN);
  const locale = useAppLocale();
  const planned = publishOn !== "";
  // The calendar opens on choosing "Op een datum" and folds away once a day
  // is picked, leaving just the chosen day (with a way to change it).
  const [calendarOpen, setCalendarOpen] = useState(false);
  // Scroll de kalender in beeld zodra 'ie opent — op een lang formulier staat
  // 'ie anders onder de vouw en moet je zelf naar beneden scrollen.
  const calRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!(planned && calendarOpen)) return;
    const t = setTimeout(() => calRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 40);
    return () => clearTimeout(t);
  }, [planned, calendarOpen]);

  return (
    <div className="space-y-5">
      <div>
        <span className="block text-sm text-ink mb-1">{tx("Wanneer online?")}</span>
        <div role="radiogroup" aria-label={tx("Wanneer online?")} className="grid grid-cols-2 rounded-md border border-line p-0.5">
          {(
            [
              [false, "Zo snel mogelijk"],
              [true, "Op een datum"],
            ] as const
          ).map(([isPlanned, label]) => (
            <button
              key={label}
              type="button"
              role="radio"
              aria-checked={planned === isPlanned}
              onClick={() => {
                onPublishOnChange(isPlanned ? publishOn || scheduleMin : "");
                setCalendarOpen(isPlanned);
              }}
              className={`rounded px-2 py-1.5 text-sm transition-colors ${
                planned === isPlanned ? "bg-brandSoft text-ink font-medium" : "text-inkSoft hover:text-ink"
              }`}
            >
              {tx(label)}
            </button>
          ))}
        </div>
        {planned && calendarOpen && (
          <div ref={calRef} className="mt-2 scroll-mt-4">
            <DatePicker
              id="publishOn"
              value={publishOn}
              min={scheduleMin}
              max={scheduleMax}
              onChange={(day) => {
                onPublishOnChange(day);
                setCalendarOpen(false);
              }}
              inline
              footer={publishOn ? tx("Gaat online op {day}, 's ochtends.", { day: formatDay(publishOn, locale) }) : null}
            />
          </div>
        )}
        {planned && !calendarOpen && (
          <div className="mt-2 flex items-start justify-between gap-2 rounded-md border border-line px-3 py-2 text-sm">
            <span className="text-ink">
              {tx("Gaat online op {day}, 's ochtends.", { day: formatDay(publishOn, locale) })}
            </span>
            <button
              type="button"
              onClick={() => setCalendarOpen(true)}
              className="shrink-0 text-brand hover:underline"
            >
              {tx("Wijzig")}
            </button>
          </div>
        )}
        {!planned && <p className="text-xs text-inkSoft mt-1">{tx(directNote)}</p>}
      </div>

      {showPeriod && (
        <div>
          <label className="block text-sm text-ink mb-1" htmlFor="durationYears">
            {tx("Periode")}
          </label>
          <select
            id="durationYears"
            value={durationYears}
            onChange={(e) => onDurationYearsChange(Number(e.target.value))}
            className={inputClass}
          >
            {DURATION_YEARS.map((years) => (
              <option key={years} value={years}>
                {durationLabel(years, locale)} — €{(yearlyPrice * years).toFixed(2)}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}
