"use server";

import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { refreshPanel } from "@/lib/updatePanel";
import { createList, enormailKey, fetchLists, syncEnormail, type EnormailList } from "@/lib/enormail";

// Admin → Publieke site → Google-updates.

async function isAdmin() {
  const session = await getServerSession(authOptions);
  return session?.user.role === "admin";
}

function refresh() {
  revalidatePath("/admin/site/google-updates");
  revalidatePath("/google-updates");
  revalidatePath("/en/google-updates");
}

const clean = (v: FormDataEntryValue | null) => {
  const s = typeof v === "string" ? v.trim().slice(0, 2000) : "";
  return s || null;
};

/** Eigen uitleg (NL/EN) en verbergen, per update. */
export async function saveUpdateAction(formData: FormData): Promise<void> {
  if (!(await isAdmin())) return;
  const id = formData.get("id");
  if (typeof id !== "string" || !id) return;
  await prisma.googleUpdate.update({
    where: { id },
    data: { noteNl: clean(formData.get("noteNl")), noteEn: clean(formData.get("noteEn")), hidden: formData.get("hidden") === "on" },
  });
  refresh();
}

/** Het effect op het panel ook publiek tonen (aan/uit). */
export async function setEffectPublicAction(formData: FormData): Promise<void> {
  if (!(await isAdmin())) return;
  const on = formData.get("on") === "1";
  await prisma.siteSettings.upsert({ where: { id: 1 }, create: { id: 1, updateEffectPublic: on }, update: { updateEffectPublic: on } });
  refresh();
}

/** Ook de grootste stijgers en dalers met naam publiek tonen (aan/uit). */
export async function setSitesPublicAction(formData: FormData): Promise<void> {
  if (!(await isAdmin())) return;
  const on = formData.get("on") === "1";
  await prisma.siteSettings.upsert({ where: { id: 1 }, create: { id: 1, updateSitesPublic: on }, update: { updateSitesPublic: on } });
  refresh();
}

/** Nu een ronde panelcijfers ophalen (anders gebeurt dat elk uur vanzelf). */
export async function refreshPanelAction(): Promise<void> {
  if (!(await isAdmin())) return;
  // Een andere fout dan een weigering (die staat al in Admin) mag de pagina
  // niet laten vastlopen: in de log, en de pagina laat de stand zien.
  await refreshPanel(12).catch((err) => console.error("panel: ophalen mislukt", err));
  refresh();
}

/** Maandgrens voor de Ahrefs-units van het panel. */
export async function setUnitLimitAction(formData: FormData): Promise<void> {
  if (!(await isAdmin())) return;
  const n = Math.round(Number(String(formData.get("limit") ?? "").replace(/\D/g, "")));
  if (!Number.isFinite(n) || n < 0 || n > 200000) return;
  await prisma.siteSettings.upsert({ where: { id: 1 }, create: { id: 1, panelUnitLimit: n }, update: { panelUnitLimit: n } });
  refresh();
}

/** Enormail: de lijst kiezen waar bevestigde aanmeldingen heen gaan. */
export async function setEnormailListAction(formData: FormData): Promise<void> {
  if (!(await isAdmin())) return;
  const id = String(formData.get("listId") ?? "");
  let list = { id: "", title: "" };
  if (id) {
    const key = await enormailKey();
    if (!key) return;
    const lists = await fetchLists(key).catch(() => []);
    const found = lists.find((l) => l.id === id);
    if (!found) return;
    list = found;
  }
  await applyEnormailList(list);
}

/** Enormail: een nieuwe lijst aanmaken en die meteen gebruiken. */
export async function createEnormailListAction(formData: FormData): Promise<void> {
  if (!(await isAdmin())) return;
  const title = String(formData.get("title") ?? "").trim().slice(0, 100);
  const key = await enormailKey();
  if (!title || !key) return;
  try {
    await applyEnormailList(await createList(key, title));
  } catch (e) {
    const message = e instanceof Error ? e.message : "Onbekende fout bij Enormail.";
    await prisma.siteSettings.upsert({ where: { id: 1 }, create: { id: 1, enormailError: message }, update: { enormailError: message } });
    revalidatePath("/admin/site/google-updates");
  }
}

async function applyEnormailList(list: EnormailList) {
  await prisma.siteSettings.upsert({
    where: { id: 1 },
    create: { id: 1, enormailListId: list.id, enormailListName: list.title, enormailError: "" },
    update: { enormailListId: list.id, enormailListName: list.title, enormailError: "" },
  });
  // Andere lijst: iedereen opnieuw doorgeven; daarna meteen een ronde.
  await prisma.updateSubscriber.updateMany({ where: { enormailAt: { not: null } }, data: { enormailAt: null } });
  if (list.id) await syncEnormail().catch((err) => console.error("Enormail: synchroniseren mislukt", err));
  revalidatePath("/admin/site/google-updates");
}

/** Enormail nu bijwerken (anders elk uur vanzelf). */
export async function syncEnormailAction(): Promise<void> {
  if (!(await isAdmin())) return;
  await syncEnormail().catch((err) => console.error("Enormail: synchroniseren mislukt", err));
  revalidatePath("/admin/site/google-updates");
}
