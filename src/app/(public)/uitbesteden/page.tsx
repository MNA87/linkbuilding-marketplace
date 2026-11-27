import OutsourceView from "@/components/public/pages/OutsourceView";
import { publicMetadata } from "@/lib/cms/seo";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export const generateMetadata = () => publicMetadata("uitbesteden", "nl");

export default async function Page({ searchParams }: Props) {
  return <OutsourceView searchParams={await searchParams} locale="nl" />;
}
