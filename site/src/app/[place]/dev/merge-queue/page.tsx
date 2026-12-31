import Merges from "../../../dev/merge-queue/page";
import { type InLanguage, languageOf, languages, metaIn } from "@/lib/dev-page";

// /dev/merge-queue in another language, such as /zh/dev/merge-queue. See lib/dev-page.ts.
export const dynamic = "force-dynamic";
export const dynamicParams = false;
export const generateStaticParams = languages;
export const generateMetadata = metaIn("merge-queue");
export default async function Page(props: InLanguage) { await languageOf(props); return <Merges />; }
