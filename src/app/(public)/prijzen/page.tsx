import PricesView from "@/components/public/pages/PricesView";
import { publicMetadata } from "@/lib/cms/seo";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export const generateMetadata = () => publicMetadata("prijzen", "nl");

export default async function Page({ searchParams }: Props) {
  return <PricesView searchParams={await searchParams} locale="nl" />;
}
