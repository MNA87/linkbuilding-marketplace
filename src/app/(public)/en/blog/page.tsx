import type { Metadata } from "next";
import { publicMetadata } from "@/lib/cms/seo";
import BlogIndexView from "@/components/public/pages/BlogIndexView";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata(): Promise<Metadata> {
  return publicMetadata("blog", "en");
}

export default async function Page({ searchParams }: Props) {
  return <BlogIndexView locale="en" searchParams={await searchParams} />;
}
