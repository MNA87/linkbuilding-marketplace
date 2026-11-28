import { describe, expect, it } from "vitest";
import { makeTx } from "./tx";
import { translateMessage } from "./messages";
import { linkStatus, orderStatus } from "@/lib/customerOrders";
import { formatEuro } from "./format";

describe("makeTx", () => {
  const EN = { Opslaan: "Save", "{n} sites": "{n} sites", "Nog {n} invullen": "{n} left to fill in" };
  it("geeft Nederlands ongewijzigd terug", () => {
    expect(makeTx("nl", EN)("Opslaan")).toBe("Opslaan");
    expect(makeTx("nl", EN)("Nog {n} invullen", { n: 2 })).toBe("Nog 2 invullen");
  });
  it("vertaalt naar Engels en vult variabelen in", () => {
    const tx = makeTx("en", EN);
    expect(tx("Opslaan")).toBe("Save");
    expect(tx("Nog {n} invullen", { n: 3 })).toBe("3 left to fill in");
  });
  it("laat een onbekende tekst Nederlands", () => {
    expect(makeTx("en", EN)("Onbekend")).toBe("Onbekend");
  });
});

describe("translateMessage", () => {
  it("vertaalt bekende meldingen en patronen", () => {
    expect(translateMessage("Je winkelmandje is leeg.", "en")).toBe("Your cart is empty.");
    expect(translateMessage("De plaatsing op voorbeeld.nl is al verlopen en kan niet meer verlengd worden.", "en")).toMatch(
      /^The placement on voorbeeld\.nl has already expired/
    );
    expect(translateMessage("Je winkelmandje is leeg.", "nl")).toBe("Je winkelmandje is leeg.");
  });
});

describe("orderstatus in het Engels", () => {
  const now = new Date("2026-11-27T10:00:00Z");
  const base = {
    orderStatus: "PAID" as const,
    periodic: false,
    publishAt: null,
    writeForMe: false,
    articleBody: "x",
    placement: null,
  };
  it("labels en details in het Engels, Nederlands blijft de standaard", () => {
    expect(linkStatus(base, now).label).toBe("In behandeling");
    expect(linkStatus(base, now, "en")).toMatchObject({ label: "In progress", detail: "Being checked" });
    expect(orderStatus(["live", "behandeling"], "en").label).toBe("Partly live · 1 of 2");
    expect(orderStatus(["live", "behandeling"]).label).toBe("Deels live · 1 van 2");
  });
  it("bedragen in de notatie van de taal", () => {
    expect(formatEuro(1242.5, "en")).toBe("€1,242.50");
    expect(formatEuro(1242.5, "nl")).toMatch(/1\.242,50/);
  });
});
