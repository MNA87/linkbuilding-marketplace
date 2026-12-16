import type { Metadata } from "next";
import { publicMetadata } from "@/lib/cms/seo";
import BlogIndexView from "@/components/public/pages/BlogIndexView";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata(): Promise<Metadata> {
  return publicMetadata("blog", "nl");
}

export default async function BlogIndex({ searchParams }: Props) {
  return <BlogIndexView locale="nl" searchParams={await searchParams} />;
}
