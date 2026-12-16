import type { Metadata } from "next";
import GoogleUpdateDetailView, { updateMetadata } from "@/components/public/pages/GoogleUpdateDetailView";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return updateMetadata((await params).slug, "en");
}

export default async function Page({ params, searchParams }: Props) {
  return <GoogleUpdateDetailView slug={(await params).slug} locale="en" searchParams={await searchParams} />;
}
