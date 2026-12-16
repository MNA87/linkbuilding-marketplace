import type { Metadata } from "next";
import BlogPostView, { postMetadata } from "@/components/public/pages/BlogPostView";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return postMetadata((await params).slug, "en");
}

export default async function Page({ params, searchParams }: Props) {
  return <BlogPostView slug={(await params).slug} locale="en" searchParams={await searchParams} />;
}
