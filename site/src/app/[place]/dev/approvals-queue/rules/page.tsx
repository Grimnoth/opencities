import Rules from "../../../../dev/approvals-queue/rules/page";
import { type InLanguage, languageOf, languages, metaIn } from "@/lib/dev-page";

export const dynamic = "force-dynamic";
export const dynamicParams = false;
export const generateStaticParams = languages;
export const generateMetadata = metaIn("rules");
export default async function Page(props: InLanguage) { await languageOf(props); return <Rules />; }
