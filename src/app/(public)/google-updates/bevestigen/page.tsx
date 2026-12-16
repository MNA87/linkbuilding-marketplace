import type { Metadata } from "next";
import UpdateTokenAction from "@/components/public/UpdateTokenAction";
import { Section } from "@/components/public/ui";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export const metadata: Metadata = { title: { absolute: "Aanmelding bevestigen · Publito" }, robots: { index: false, follow: false } };

export default async function Page({ searchParams }: Props) {
  const t = (await searchParams).t;
  return (
    <Section tone="mist">
      <UpdateTokenAction mode="confirm" token={typeof t === "string" ? t : ""} locale="nl" />
    </Section>
  );
}
