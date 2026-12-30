import Dev from "../../dev/page";
import { type InLanguage, languageOf, languages, metaIn } from "@/lib/dev-page";

// /dev in another language, such as /zh/dev. See lib/dev-page.ts.
export const dynamicParams = false;
export const generateStaticParams = languages;
export const generateMetadata = metaIn("all");
export default async function Page(props: InLanguage) { await languageOf(props); return <Dev />; }
