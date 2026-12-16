import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPostForEditor, listCategories, listTranslationTargets } from "@/lib/cms/blogContent";
import BlogEditor from "../BlogEditor";

export const metadata: Metadata = { title: "Bericht bewerken" };

export default async function EditPostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [post, categories, translationTargets] = await Promise.all([getPostForEditor(id), listCategories(), listTranslationTargets()]);
  if (!post) notFound();
  return <BlogEditor post={post} categories={categories} translationTargets={translationTargets} />;
}
