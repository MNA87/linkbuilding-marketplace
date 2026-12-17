import AiView from "@/components/public/pages/AiView";
import { publicMetadata } from "@/lib/cms/seo";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export const generateMetadata = () => publicMetadata("ai-koppeling", "en");

export default async function Page({ searchParams }: Props) {
  return <AiView searchParams={await searchParams} locale="en" />;
}
