import LegalPage from "@/components/public/LegalPage";
import { publicMetadata } from "@/lib/cms/seo";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export const generateMetadata = () => publicMetadata("voorwaarden", "nl");

export default async function Page({ searchParams }: Props) {
  return <LegalPage slug="voorwaarden" searchParams={await searchParams} locale="nl" />;
}
