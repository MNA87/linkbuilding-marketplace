import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/cms/content", () => ({ getPublicPage: vi.fn(), isAdminPreview: vi.fn() }));

import { parseLegal } from "./LegalPage";

describe("parseLegal", () => {
  it("maakt tussenkoppen, opsommingen en alinea's", () => {
    expect(parseLegal("Intro.\n\n## Kop\n\n- een\n- twee\n\nSlot\nop twee regels.")).toEqual([
      { kind: "p", text: "Intro." },
      { kind: "h2", text: "Kop" },
      { kind: "ul", items: ["een", "twee"] },
      { kind: "p", text: "Slot op twee regels." },
    ]);
  });
  it("laat gewone tekst zoals hij was", () => {
    expect(parseLegal("Eén alinea.\n\nNog een.")).toEqual([
      { kind: "p", text: "Eén alinea." },
      { kind: "p", text: "Nog een." },
    ]);
  });
});
