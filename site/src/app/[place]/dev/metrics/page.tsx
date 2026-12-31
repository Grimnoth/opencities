import Metrics from "../../../dev/metrics/page";
import { type InLanguage, languageOf, languages, metaIn } from "@/lib/dev-page";

// /dev/metrics in another language, such as /zh/dev/metrics. See lib/dev-page.ts.
export const revalidate = 3600;
export const dynamicParams = false;
export const generateStaticParams = languages;
export const generateMetadata = metaIn("metrics");
export default async function Page(props: InLanguage) { await languageOf(props); return <Metrics />; }
