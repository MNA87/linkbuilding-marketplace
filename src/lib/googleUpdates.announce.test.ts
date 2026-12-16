import { describe, expect, it } from "vitest";
import { rankingIncidents } from "./googleUpdates";

// Echte tekst van Google (Search Status Dashboard, 24 nov 2026).
const PRE =
  "Preannounced the December 2026 core update, which focuses on multiple improvements to how our systems understand and rank relevant content (including for longer and more complex questions), as well as improving personalized results for people who have personalization turned on. This update is scheduled to be released in December 2026.";

describe("aangekondigde updates", () => {
  it("een alleen aangekondigde update is nog niet begonnen", () => {
    const [u] = rankingIncidents([
      { id: "x", external_desc: "December 2026 core update", begin: "2026-11-24T15:02:00+00:00", service_name: "Ranking", updates: [{ when: "2026-11-24T15:03:00+00:00", text: PRE }] },
    ]);
    expect(u.announcedOnly).toBe(true);
    expect(u.startedAt.toISOString()).toBe("2026-11-24T15:02:00.000Z");
  });
  it("na 'Released' is hij gestart, vanaf dat moment", () => {
    const [u] = rankingIncidents([
      {
        id: "x",
        external_desc: "December 2026 core update",
        begin: "2026-11-24T15:02:00+00:00",
        service_name: "Ranking",
        updates: [
          { when: "2026-11-24T15:03:00+00:00", text: PRE },
          { when: "2026-12-17T16:00:00+00:00", text: "Released the December 2026 core update. The rollout may take up to 2 weeks to complete." },
        ],
      },
    ]);
    expect(u.announcedOnly).toBe(false);
    expect(u.startedAt.toISOString()).toBe("2026-12-17T16:00:00.000Z");
  });
  it("een gewone update (zonder aankondiging) start bij begin", () => {
    const [u] = rankingIncidents([
      { id: "y", external_desc: "November 2026 core update", begin: "2026-11-10T18:06:00+00:00", end: "2026-11-24T14:03:00+00:00", service_name: "Ranking", updates: [{ when: "2026-11-10T18:07:00+00:00", text: "Released the November 2026 core update" }] },
    ]);
    expect(u.announcedOnly).toBe(false);
    expect(u.startedAt.toISOString()).toBe("2026-11-10T18:06:00.000Z");
  });
});
