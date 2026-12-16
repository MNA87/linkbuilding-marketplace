import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { displayName, durationDays } from "@/lib/googleUpdates";
import { panelStatus, unitBudget, updateEffects, type UpdateEffect } from "@/lib/updatePanel";
import { signupActivity, subscriberCounts, suspiciousSignups } from "@/lib/updateSubscribers";
import { enormailStatus, fetchLists, type EnormailList } from "@/lib/enormail";
import { getApiKey } from "@/lib/apiCredentials";
import {
  createEnormailListAction,
  refreshPanelAction,
  saveUpdateAction,
  setEffectPublicAction,
  setEnormailListAction,
  setSitesPublicAction,
  setUnitLimitAction,
  syncEnormailAction,
} from "./actions";

export const metadata: Metadata = { title: "Google-updates" };

// Admin → Publieke site → Google-updates: per update een eigen uitleg of
// verbergen, en wat de update deed met het panel van Nederlandse sites
// (src/lib/updatePanel.ts). Per site alleen hier zichtbaar, nooit publiek.

const fmt = (d: Date) => d.toLocaleDateString("nl-NL", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Amsterdam" });
const pct = (x: number) => `${x > 0 ? "+" : ""}${(x * 100).toFixed(1).replace(".", ",")}%`;
const tone = (x: number) => (x > 0.05 ? "text-green-700" : x < -0.05 ? "text-red-700" : "text-inkSoft");

function Effect({ e }: { e: UpdateEffect }) {
  return (
    <div className="mt-3 rounded-md border border-line bg-gray-50 p-3 text-sm">
      <p className="text-ink">
        <strong>{e.count} sites:</strong> {e.down} daalden, {e.up} stegen, {e.flat} gelijk (±5%) · mediaan{" "}
        <span className={`font-semibold ${tone(e.median)}`}>{pct(e.median)}</span>
        {e.normalMedian !== null && <span className="text-inkSoft"> · zonder update ervoor: {pct(e.normalMedian)}</span>}
      </p>
      <p className="mt-0.5 text-xs text-inkSoft">Aantal zoekwoorden op pagina 1 (top 10) van Google NL, vlak vóór de start tegenover de eerste week na het einde.</p>
      {e.overlaps.length > 0 && <p className="mt-1 text-amber-800">Let op: in dezelfde periode begon ook {e.overlaps.join(", ")}.</p>}
      <div className="mt-2 flex flex-wrap gap-1.5">
        {e.niches.map((n) => (
          <span key={n.niche} className="rounded border border-line bg-surface px-2 py-0.5 text-xs">
            {n.niche} <span className={`font-semibold ${tone(n.median)}`}>{pct(n.median)}</span>
          </span>
        ))}
      </div>
      <details className="mt-2">
        <summary className="cursor-pointer text-xs font-medium text-inkSoft">Per site ({e.sites.length})</summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="text-left text-inkSoft">
              <tr>
                <th className="py-1 pr-3 font-medium">Site</th>
                <th className="py-1 pr-3 font-medium">Niche</th>
                <th className="py-1 pr-3 text-right font-medium">Top 10 ervoor</th>
                <th className="py-1 pr-3 text-right font-medium">Top 10 erna</th>
                <th className="py-1 pr-3 text-right font-medium">Verschil</th>
                <th className="py-1 text-right font-medium">Zonder update</th>
              </tr>
            </thead>
            <tbody>
              {[...e.sites]
                .sort((a, b) => a.change - b.change)
                .map((s) => (
                  <tr key={s.domain} className="border-t border-line">
                    <td className="py-1 pr-3">
                      {s.domain}
                      {s.internal && <span className="ml-1 rounded bg-amber-100 px-1 text-[10px] text-amber-900">intern</span>}
                    </td>
                    <td className="py-1 pr-3 text-inkSoft">{s.niche}</td>
                    <td className="py-1 pr-3 text-right tabular-nums">{s.before.toLocaleString("nl-NL")}</td>
                    <td className="py-1 pr-3 text-right tabular-nums">{s.after.toLocaleString("nl-NL")}</td>
                    <td className={`py-1 pr-3 text-right font-semibold tabular-nums ${tone(s.change)}`}>{pct(s.change)}</td>
                    <td className="py-1 text-right tabular-nums text-inkSoft">{s.normal === null ? "–" : pct(s.normal)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

export default async function GoogleUpdatesAdminPage() {
  const [updates, status, settings, budget, subs] = await Promise.all([
    prisma.googleUpdate.findMany({ orderBy: { startedAt: "desc" } }).catch(() => []),
    panelStatus(),
    prisma.siteSettings.findUnique({ where: { id: 1 }, select: { updateEffectPublic: true, updateSitesPublic: true } }).catch(() => null),
    unitBudget().catch(() => ({ period: "", limit: 40000, used: 0 })),
    subscriberCounts().catch(() => ({ confirmed: 0, waiting: 0 })),
  ]);
  const enormail = await enormailStatus().catch(() => null);
  const activity = await signupActivity().catch(() => null);
  const suspicious = activity ? suspiciousSignups(activity) : null;
  let lists: EnormailList[] = [];
  let listsError = "";
  if (enormail?.hasKey) {
    const key = await getApiKey("enormail");
    lists = key ? await fetchLists(key).catch((e: unknown) => ((listsError = e instanceof Error ? e.message : "Fout"), [])) : [];
  }
  const effects = await updateEffects(updates);
  const isPublic = Boolean(settings?.updateEffectPublic);
  const sitesPublic = Boolean(settings?.updateSitesPublic);

  return (
    <div className="max-w-5xl">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-serif text-2xl text-ink sm:text-3xl">Google-updates</h1>
        <span className="flex-1" />
        <a href="/google-updates" target="_blank" rel="noreferrer" className="rounded-md border border-line bg-surface px-3.5 py-2 text-sm font-medium text-ink hover:bg-gray-50">
          Bekijk pagina
        </a>
      </div>
      <p className="mt-2 max-w-3xl text-sm text-inkSoft">
        De lijst komt elk uur uit Google&apos;s Search Status Dashboard. Hier schrijf je per update een eigen uitleg (anders staat de
        uitleg van die soort uit Pagina&apos;s → Google-updates) of verberg je een update. Teksten van de pagina zelf pas je aan onder
        Pagina&apos;s.
      </p>

      <section className="mt-6 rounded-lg border border-line bg-surface p-4">
        <h2 className="text-base font-semibold text-ink">Mail bij een nieuwe update</h2>
        <p className="mt-1 text-sm text-ink">
          <strong>{subs.confirmed}</strong> aangemeld (bevestigd) · {subs.waiting} wacht nog op bevestiging.
          {activity && (
            <span className="text-inkSoft">
              {" "}
              · laatste 24 uur: {activity.lastDay} bevestigingsmail(s), {activity.confirmedLastDay} bevestigd
            </span>
          )}
        </p>
        {suspicious && (
          <p className="mt-2 rounded-md bg-amber-50 p-2 text-sm text-amber-900">
            <strong>Verdacht:</strong> {suspicious} Waarschijnlijk bots; je krijgt hier ook een mail over.
          </p>
        )}
        <p className="mt-1 text-xs text-inkSoft">
          Elk uur, na het ophalen bij Google: start er een nieuwe update, dan krijgen de bevestigde aanmeldingen een mail (Admin → E-mails →
          &quot;Google-updates: nieuwe update gestart&quot;). Een verborgen update wordt niet gemaild.
        </p>
      </section>

      <section className="mt-4 rounded-lg border border-line bg-surface p-4">
        <h2 className="text-base font-semibold text-ink">Enormail (nieuwsbrief)</h2>
        <p className="mt-1 text-xs text-inkSoft">
          Bevestigde aanmeldingen gaan naar je Enormail-lijst. Afmelden werkt in beide richtingen: via Publito meteen, via Enormail (afmelding
          of bounce) binnen een uur, vóór er een update-mail uitgaat.
        </p>
        {!enormail?.hasKey ? (
          <p className="mt-2 text-sm text-ink">
            Nog geen API-sleutel. Maak er een in Enormail (Account → API) en zet hem in{" "}
            <a href="/admin/settings?tab=koppelingen" className="font-medium text-brand underline">
              Instellingen → Koppelingen → Enormail
            </a>
            .
          </p>
        ) : (
          <>
            {listsError && <p className="mt-2 rounded-md bg-red-50 p-2 text-sm text-red-800">{listsError}</p>}
            <form action={setEnormailListAction} className="mt-2 flex flex-wrap items-center gap-2">
              <label htmlFor="enormail-list" className="text-sm text-ink">
                Lijst
              </label>
              <select
                id="enormail-list"
                name="listId"
                defaultValue={enormail.listId}
                className="min-w-0 rounded-md border border-line bg-surface px-2 py-1.5 text-sm"
              >
                <option value="">Geen (niet koppelen)</option>
                {lists.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.title || l.id}
                  </option>
                ))}
              </select>
              <button className="rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-medium text-ink hover:bg-gray-50">Opslaan</button>
            </form>
            <form action={createEnormailListAction} className="mt-2 flex flex-wrap items-center gap-2">
              <label htmlFor="enormail-new" className="text-sm text-ink">
                Of een nieuwe lijst
              </label>
              <input
                id="enormail-new"
                name="title"
                required
                maxLength={100}
                defaultValue="Google-updates Publito"
                className="min-w-0 rounded-md border border-line bg-surface px-2 py-1.5 text-sm"
              />
              <button className="rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-medium text-ink hover:bg-gray-50">
                Aanmaken en gebruiken
              </button>
            </form>
            {enormail.listId && (
              <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-ink">
                <span>
                  Gekoppeld aan <strong>{enormail.listName || enormail.listId}</strong> · {enormail.synced} op de lijst
                  {enormail.waiting > 0 && <> · {enormail.waiting} nog door te geven</>}
                  {enormail.syncedAt && <> · laatst bijgewerkt {enormail.syncedAt.toLocaleString("nl-NL", { timeZone: "Europe/Amsterdam" })}</>}
                </span>
                <form action={syncEnormailAction}>
                  <button className="rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-medium text-ink hover:bg-gray-50">Nu bijwerken</button>
                </form>
              </div>
            )}
            {enormail.error && <p className="mt-2 rounded-md bg-amber-50 p-2 text-sm text-amber-900">{enormail.error}</p>}
          </>
        )}
      </section>

      <section className="mt-4 rounded-lg border border-line bg-surface p-4">
        <h2 className="text-base font-semibold text-ink">Effect op het panel</h2>
        <p className="mt-1 text-sm text-inkSoft">
          {status.sites} Nederlandse sites (54 publiek, 4 intern): per week het aantal zoekwoorden waarmee een site op pagina 1 van Google NL
          staat (top 10, Ahrefs). Posities, geen verkeer, zodat seizoen en acties minder meetellen. Per update: de stand vlak vóór de start
          tegenover de eerste week na het einde, naast de verandering in even veel weken ervoor zonder update. Elk uur worden een paar sites
          bijgewerkt.
        </p>
        <p className="mt-2 text-sm text-ink">
          {status.hasKey ? "Ahrefs-sleutel: ingesteld." : "Ahrefs-sleutel: niet ingesteld (Instellingen → Koppelingen); er wordt niets opgehaald."}{" "}
          Cijfers van {status.sitesWithData} van {status.sites} sites, {status.weeks} weken
          {status.lastFetch ? `, laatst opgehaald ${status.lastFetch.toLocaleString("nl-NL", { timeZone: "Europe/Amsterdam" })}` : ""}.
        </p>
        {status.error && (
          <div className="mt-3 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-900">
            <p className="font-semibold">Ahrefs weigert het ophalen.</p>
            <p className="mt-1">
              {/\b403\b/.test(status.error)
                ? "De Ahrefs-sleutel heeft geen rechten voor de positiegeschiedenis (403 Insufficient permissions). Er worden geen units verbruikt; het panel probeert het elk uur opnieuw."
                : "De Ahrefs-sleutel wordt niet geaccepteerd (401). Controleer de sleutel bij Instellingen → Koppelingen."}
            </p>
            <p className="mt-1 font-mono text-xs text-red-800">{status.error}</p>
          </div>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-3 rounded-md bg-gray-50 p-3 text-sm">
          <span className="text-ink">
            Ahrefs-units deze maand (vanaf de 16e): <strong>{budget.used.toLocaleString("nl-NL")}</strong> van de grens{" "}
            <strong>{budget.limit.toLocaleString("nl-NL")}</strong>
            {budget.used >= budget.limit ? " · grens bereikt, ophalen gaat verder in de volgende periode" : ""}
          </span>
          <form action={setUnitLimitAction} className="flex items-center gap-2">
            <label className="text-inkSoft" htmlFor="unit-limit">
              Grens
            </label>
            <input
              id="unit-limit"
              name="limit"
              inputMode="numeric"
              defaultValue={String(budget.limit)}
              className="w-28 rounded-md border border-line bg-surface px-2 py-1 text-sm tabular-nums"
            />
            <button className="rounded-md border border-line bg-surface px-3 py-1 text-sm font-medium text-ink hover:bg-gray-50">Opslaan</button>
          </form>
        </div>
        <p className="mt-1 text-xs text-inkSoft">
          Je Ahrefs Lite-abonnement heeft 200.000 units per maand voor alles samen (ook de cijfers van de marktplaatssites). Het panel kost
          ± 4.500 eenmalig (aanvullen, Lite kijkt ± 6 maanden terug) en daarna ± 12.500 per maand (minimaal 50 per site per week).
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <form action={refreshPanelAction}>
            <button className="rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-medium text-ink hover:bg-gray-50" disabled={!status.hasKey}>
              Nu een ronde ophalen
            </button>
          </form>
          <form action={setEffectPublicAction} className="flex items-center gap-2">
            <input type="hidden" name="on" value={isPublic ? "0" : "1"} />
            <span className="text-sm text-ink">
              Publiek tonen: <strong>{isPublic ? "aan" : "uit"}</strong>
            </span>
            <button className="rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-medium text-ink hover:bg-gray-50">
              {isPublic ? "Uitzetten" : "Aanzetten"}
            </button>
          </form>
          <form action={setSitesPublicAction} className="flex items-center gap-2">
            <input type="hidden" name="on" value={sitesPublic ? "0" : "1"} />
            <span className="text-sm text-ink">
              Sitenamen publiek: <strong>{sitesPublic ? "aan" : "uit"}</strong>
            </span>
            <button className="rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-medium text-ink hover:bg-gray-50">
              {sitesPublic ? "Uitzetten" : "Aanzetten"}
            </button>
          </form>
        </div>
        <p className="mt-2 text-xs text-inkSoft">
          &quot;Publiek tonen&quot;: groepscijfers (stijgers/dalers, mediaan, per niche) met &quot;Data: Ahrefs&quot;. &quot;Sitenamen
          publiek&quot; (werkt alleen samen met Publiek tonen): ook de grootste stijgers en dalers met naam, zonder de interne sites. Zet
          dit pas aan als Ahrefs akkoord is met publiek tonen.
        </p>
      </section>

      <ol className="mt-6 grid gap-3">
        {updates.map((u) => {
          const days = durationDays(u.startedAt, u.endedAt);
          const e = effects.get(u.id);
          return (
            <li key={u.id} className={`rounded-lg border border-line bg-surface p-4 ${u.hidden ? "opacity-60" : ""}`}>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="font-semibold text-ink">{displayName(u.name, "nl")}</span>
                <span className="text-xs text-inkSoft">{u.name}</span>
                <span className="flex-1" />
                <span className="text-sm text-inkSoft">
                  {fmt(u.startedAt)} – {u.endedAt ? `${fmt(u.endedAt)} (${days} ${days === 1 ? "dag" : "dagen"})` : u.announcedOnly ? "aangekondigd, nog niet begonnen" : "nog bezig"}
                </span>
              </div>
              {e ? (
                <Effect e={e} />
              ) : (
                <p className="mt-2 text-xs text-inkSoft">
                  {u.endedAt ? "Nog geen panelcijfers voor deze periode." : "Effect volgt een week na het einde van het uitrollen."}
                </p>
              )}
              <details className="mt-3">
                <summary className="cursor-pointer text-sm font-medium text-ink">
                  Eigen uitleg of verbergen{u.noteNl || u.noteEn ? " (ingevuld)" : ""}
                  {u.hidden ? " · verborgen" : ""}
                </summary>
                <form action={saveUpdateAction} className="mt-2 grid gap-2">
                  <input type="hidden" name="id" value={u.id} />
                  <label className="text-xs text-inkSoft">
                    Nederlands (leeg = uitleg van de soort)
                    <textarea name="noteNl" defaultValue={u.noteNl ?? ""} rows={3} className="mt-1 w-full rounded-md border border-line bg-surface px-2.5 py-1.5 text-sm text-ink" />
                  </label>
                  <label className="text-xs text-inkSoft">
                    English (empty = the type&apos;s explanation)
                    <textarea name="noteEn" defaultValue={u.noteEn ?? ""} rows={3} className="mt-1 w-full rounded-md border border-line bg-surface px-2.5 py-1.5 text-sm text-ink" />
                  </label>
                  <label className="flex items-center gap-2 text-sm text-ink">
                    <input type="checkbox" name="hidden" defaultChecked={u.hidden} /> Niet tonen op de publieke pagina
                  </label>
                  <div>
                    <button className="rounded-md bg-[var(--btn-pay-bg)] px-3.5 py-1.5 text-sm font-medium text-white">Opslaan</button>
                  </div>
                </form>
              </details>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
