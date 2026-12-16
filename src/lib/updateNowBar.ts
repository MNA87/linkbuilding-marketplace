import type { PublicGoogleUpdate } from "@/lib/googleUpdates";

// "Nu bezig"-balk op de homepage en de blog: alleen als Google nu een
// update uitrolt, of er een heeft aangekondigd. Storingen tellen niet mee.

export type NowBar = {
  tone: "active" | "announced";
  update: PublicGoogleUpdate;
  days: number;
};

export function nowBarState(
  updates: PublicGoogleUpdate[],
  now = new Date(),
): NowBar | null {
  const active = updates.find(
    (u) => !u.endedAt && !u.announced && u.kind !== "issue",
  );
  if (active)
    return {
      tone: "active",
      update: active,
      days: Math.max(
        1,
        Math.ceil((now.getTime() - active.startedAt.getTime()) / 86_400_000),
      ),
    };
  const announced = updates.find((u) => u.announced && u.kind !== "issue");
  return announced ? { tone: "announced", update: announced, days: 0 } : null;
}
