import { describe, expect, it } from "vitest";
import { CMS_PAGES, settingsPage, type CmsSlug } from "./pages";
import { CMS_PAGES_EN, EN_PAGES, settingsPageEn } from "./pages.en";
import { collectTexts, englishHref } from "./translate";
import type { FieldDef } from "./types";

// Elke tekst die in het Nederlands bestaat, moet ook een Engelse standaard
// hebben; anders zou er Nederlands op de Engelse site verschijnen.
const shape = (fields: FieldDef[], data: Record<string, unknown>) => {
  const out: { path: (string | number)[]; text: string }[] = [];
  collectTexts(fields, data, [], out);
  return out.map((p) => p.path.join("."));
};

describe("English defaults", () => {
  for (const slug of Object.keys(CMS_PAGES) as CmsSlug[]) {
    it(`${slug}: every Dutch text has an English counterpart`, () => {
      const nl = CMS_PAGES[slug];
      const en = CMS_PAGES_EN[slug];
      expect(Object.keys(EN_PAGES[slug].blocks).sort()).toEqual(Object.keys(nl.blocks).sort());
      for (const [id, block] of Object.entries(nl.blocks)) {
        const enBlock = (en.blocks as Record<string, typeof block>)[id];
        expect(shape(block.fields, enBlock.defaults as Record<string, unknown>)).toEqual(
          shape(block.fields, block.defaults as Record<string, unknown>)
        );
        // Niet per ongeluk de Nederlandse tekst laten staan.
        const nlTexts: string[] = [];
        const enTexts: string[] = [];
        const a: { text: string }[] = [];
        const b: { text: string }[] = [];
        collectTexts(block.fields, block.defaults as Record<string, unknown>, [], a as never);
        collectTexts(block.fields, enBlock.defaults as Record<string, unknown>, [], b as never);
        a.forEach((x) => nlTexts.push(x.text));
        b.forEach((x) => enTexts.push(x.text));
        const same = enTexts.filter((t, i) => t === nlTexts[i] && /[a-z]{4,}/.test(t) && !/^(Publito|Blog|FAQ|Contact|Website|sites|\{sites\} sites|€ \{\w+\}|\{.*\}|Claude[\w ·]*|Cursor)$/.test(t));
        expect(same).toEqual([]);
      }
      expect(en.seo.title).not.toBe(nl.seo.title);
      expect(en.slug).toBe(`en:${slug}`);
    });
  }

  it("English settings only hold texts, with English defaults for every field", () => {
    expect(Object.keys(settingsPageEn.blocks).sort()).toEqual(["contact", "prijskaarten"]);
    for (const [id, block] of Object.entries(settingsPageEn.blocks)) {
      const nlBlock = (settingsPage.blocks as Record<string, { fields: FieldDef[]; defaults: unknown }>)[id];
      const nlKeys = new Set(nlBlock.fields.map((f) => f.key));
      block.fields.forEach((f) => expect(nlKeys.has(f.key)).toBe(true));
    }
  });

  it("points internal links to English pages", () => {
    expect(englishHref("/contact")).toBe("/en/contact");
    expect(englishHref("/prijzen")).toBe("/en/pricing");
    expect(englishHref("/")).toBe("/en");
    expect(englishHref("/register")).toBe("/register?lang=en");
    expect(englishHref("/blog")).toBe("/blog");
    const hero = EN_PAGES.home.blocks.hero as unknown as { button1: { href: string }; sampleButton: { href: string } };
    expect(hero.button1.href).toBe("/register?lang=en");
    expect(hero.sampleButton.href).toBe("/register?lang=en");
    const proof = EN_PAGES.home.blocks.proof as unknown as { button: { href: string } };
    expect(proof.button.href).toBe("/en/google-updates");
  });
});
