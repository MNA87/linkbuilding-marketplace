import ContactView from "@/components/public/pages/ContactView";
import { publicMetadata } from "@/lib/cms/seo";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export const generateMetadata = () => publicMetadata("contact", "en");

export default async function Page({ searchParams }: Props) {
  return <ContactView searchParams={await searchParams} locale="en" />;
}
