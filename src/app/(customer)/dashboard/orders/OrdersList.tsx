import Link from "next/link";
import { Calendar, Clock, ExternalLink, RefreshCw, Upload } from "lucide-react";
import ClickableRow from "@/components/ClickableRow";
import { STAGE_DASHED, STAGE_ICON, type LinkStage } from "@/lib/customerOrders";
import type { Locale } from "@/lib/i18n/locale";
import { makeTx, type Tx } from "@/lib/i18n/tx";

const EN: Record<string, string> = {
  "Lever aan": "Supply content",
  Verleng: "Renew",
  Bekijk: "View",
  online: "online",
  binnenkort: "soon",
  "wordt geplaatst": "being placed",
  Datum: "Date",
  Bedrag: "Amount",
  Actie: "Action",
  "{domain} openen": "Open {domain}",
  "Order {n} openen": "Open order {n}",
};

export type OrderRow = {
  id: string;
  orderNumber: number;
  href: string;
  kind: "blog" | "homepage";
  domain: string;
  extra: number;
  project: string;
  stage: LinkStage;
  stageLabel: string;
  dateLabel: string;
  amountLabel: string;
  unread: number;
  liveUrl: string | null;
  plannedLabel: string | null;
  needsContent: boolean;
};

// Mijn orders. Rustige marktplaats-basis (grijze kop, haarlijnen, chips), maar
// de actie leidt: alleen orders die iets van jou vragen krijgen een knop.
// Desktop: tabel met een aparte Actie-kolom (zoals "Voeg toe"); mobiel:
// gestapelde kaartjes met de actie onderin.
const TH = "bg-gray-50 px-3.5 py-2.5 text-left text-[12px] font-semibold text-ink whitespace-nowrap";
const THR = `${TH} text-right`;
const TD = "px-3.5 py-3 align-middle";
// Status als "dashed" pill: gestreepte rand in de statuskleur + icoon, alle
// pills even breed (ook "Live") en gecentreerd.
const SPILL = "inline-flex min-w-[176px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full border-[1.5px] border-dashed px-3 py-1 text-xs font-semibold";
// Rechter element: overal dezelfde grootte (gelijke lengte), rechts uitgelijnd.
const ACT = "relative z-10 inline-flex h-9 w-[150px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full text-xs";
const BTN = `${ACT} bg-[var(--btn-pay-bg)] font-semibold text-white transition hover:opacity-90`;
// "Lever aan" in de donkere roodbruine tint (= tekstkleur van de wacht-status).
const BTN_WARN = `${ACT} bg-[#92400e] font-semibold text-white transition hover:opacity-90`;
// Passieve toestanden: rustige tekst met icoon, geen knop-uiterlijk.
const INFO = `${ACT} font-medium text-inkSoft`;

function StatusPill({ stage, label }: { stage: LinkStage; label: string }) {
  const Icon = STAGE_ICON[stage];
  return (
    <span className={`${SPILL} ${STAGE_DASHED[stage]}`}>
      <Icon size={14} className="shrink-0" />
      {label}
    </span>
  );
}

function Project({ name }: { name: string }) {
  return <span className={name === "—" ? "text-gray-400" : "text-ink"}>{name}</span>;
}

// De volgende stap voor deze order: inhoud aanleveren, verlengen, de live link
// bekijken, de verwachte online-datum, of niets.
function Action({ r, tx }: { r: OrderRow; tx: Tx }) {
  if (r.needsContent) {
    return <Link href={r.href} className={BTN_WARN}><Upload size={14} /> {tx("Lever aan")}</Link>;
  }
  if (r.stage === "verloopt") {
    return <Link href={r.href} className={BTN}><RefreshCw size={14} /> {tx("Verleng")}</Link>;
  }
  if (r.stage === "live") {
    return r.liveUrl ? (
      <a href={r.liveUrl} target="_blank" rel="noopener noreferrer" className={BTN}><ExternalLink size={13} /> {tx("Bekijk")}</a>
    ) : (
      <span className={INFO}>{tx("online")}</span>
    );
  }
  if (r.stage === "ingepland") {
    return <span className={INFO}><Calendar size={13} /> {r.plannedLabel ?? tx("binnenkort")}</span>;
  }
  if (r.stage === "behandeling") {
    return <span className={INFO}><Clock size={13} /> {tx("wordt geplaatst")}</span>;
  }
  return null;
}

// Een live order opent meteen de site (nieuw tabblad); de rest opent de order.
function rowTarget(r: OrderRow): { href: string; newTab: boolean } {
  return r.stage === "live" && r.liveUrl ? { href: r.liveUrl, newTab: true } : { href: r.href, newTab: false };
}

export default function OrdersList({ rows, locale = "nl" }: { rows: OrderRow[]; locale?: Locale }) {
  const tx = makeTx(locale, EN);
  return (
    <>
      {/* Desktop: tabel met aparte Actie-kolom. */}
      <div className="mt-4 hidden overflow-hidden rounded-xl border border-line bg-surface md:block">
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th className={`${TH} w-[7%]`}>Order</th>
              <th className={`${TH} w-[16%]`}>{tx("Datum")}</th>
              <th className={`${TH} w-[14%]`}>Site</th>
              <th className={`${TH} w-[18%]`}>Status</th>
              <th className={`${TH} w-[18%]`}>Project</th>
              <th className={`${THR} w-[9%]`}>{tx("Bedrag")}</th>
              <th className={`${TH} text-center w-[18%]`}>{tx("Actie")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const t = rowTarget(r);
              return (
              <ClickableRow key={r.id} href={t.href} newTab={t.newTab} className="border-t border-line/70 hover:bg-gray-50/60">
                <td className={`${TD} whitespace-nowrap tabular-nums text-ink`}>#{r.orderNumber}</td>
                <td className={`${TD} whitespace-nowrap text-[13px] text-inkSoft`}>{r.dateLabel}</td>
                <td className={TD}>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-ink">{r.domain}</span>
                    {r.extra > 0 && (
                      <span className="whitespace-nowrap rounded-md border border-line bg-gray-100 px-1.5 py-0.5 text-[11px] text-ink/70">+{r.extra}</span>
                    )}
                  </div>
                </td>
                <td className={TD}><StatusPill stage={r.stage} label={r.stageLabel} /></td>
                <td className={TD}><Project name={r.project} /></td>
                <td className={`${TD} text-right tabular-nums text-[13px] text-inkSoft whitespace-nowrap`}>€{r.amountLabel}</td>
                <td className={`${TD} text-center`}><Action r={r} tx={tx} /></td>
              </ClickableRow>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobiel: gestapelde kaartjes met de actie onderin. */}
      <div className="mt-4 space-y-2.5 md:hidden">
        {rows.map((r) => {
          const t = rowTarget(r);
          return (
          <div key={r.id} className="relative flex flex-col gap-2 rounded-xl border border-line bg-surface p-3.5">
            {t.newTab ? (
              <a href={t.href} target="_blank" rel="noopener noreferrer" className="absolute inset-0 rounded-xl" aria-label={tx("{domain} openen", { domain: r.domain })} />
            ) : (
              <Link href={t.href} className="absolute inset-0 rounded-xl" aria-label={tx("Order {n} openen", { n: r.orderNumber })} />
            )}
            <div className="flex items-baseline justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2">
                <span className="truncate font-semibold text-ink">{r.domain}</span>
                {r.extra > 0 && (
                  <span className="shrink-0 whitespace-nowrap rounded-md border border-line bg-gray-100 px-1.5 py-0.5 text-[11px] text-ink/70">+{r.extra}</span>
                )}
              </div>
              <span className="shrink-0 whitespace-nowrap text-[13px] tabular-nums text-inkSoft">€{r.amountLabel}</span>
            </div>
            <div className="text-[11.5px] text-gray-400">
              #{r.orderNumber} · {r.dateLabel}{r.project !== "—" ? ` · ${r.project}` : ""}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center justify-between gap-2">
              <StatusPill stage={r.stage} label={r.stageLabel} />
              <Action r={r} tx={tx} />
            </div>
          </div>
          );
        })}
      </div>
    </>
  );
}
