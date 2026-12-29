import Queue from "../../../dev/queue/page";
import { type InLanguage, languageOf, languages, metaIn } from "@/lib/dev-page";

// /dev/queue in another language, such as /zh/dev/queue. See lib/dev-page.ts.
export const dynamic = "force-dynamic";
export const dynamicParams = false;
export const generateStaticParams = languages;
export const generateMetadata = metaIn("queue");
export default async function Page(props: InLanguage) { await languageOf(props); return <Queue />; }
