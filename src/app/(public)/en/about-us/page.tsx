import AboutView from "@/components/public/pages/AboutView";
import { publicMetadata } from "@/lib/cms/seo";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export const generateMetadata = () => publicMetadata("over-ons", "en");

export default async function Page({ searchParams }: Props) {
  return <AboutView searchParams={await searchParams} locale="en" />;
}
