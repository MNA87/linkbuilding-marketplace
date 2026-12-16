import GoogleUpdatesView from "@/components/public/pages/GoogleUpdatesView";
import { publicMetadata } from "@/lib/cms/seo";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export const generateMetadata = () => publicMetadata("google-updates", "en");

export default async function Page({ searchParams }: Props) {
  return <GoogleUpdatesView searchParams={await searchParams} locale="en" />;
}
