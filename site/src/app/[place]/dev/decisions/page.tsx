import Decisions from "../../../dev/decisions/page";
import { type InLanguage, languageOf, languages, metaIn } from "@/lib/dev-page";

// /dev/decisions in another language, such as /zh/dev/decisions. See lib/dev-page.ts.
export const dynamic = "force-dynamic";
export const dynamicParams = false;
export const generateStaticParams = languages;
export const generateMetadata = metaIn("decisions");
export default async function Page(props: InLanguage) { await languageOf(props); return <Decisions />; }
