// What every project page under /dev needs to have an address in each language, as in /zh/dev/queue. A new page needs four things:
// its path in DEV in language.ts, its name as "dev.<page>" in every file in i18n, `devMeta("en", "<page>")` in app/dev/<page>/page.tsx,
// and an app/[place]/dev/<page>/page.tsx like the two there. Next.js reads `dynamicParams`, `revalidate` and `dynamic` from that file itself, so they can't live here.
import { notFound } from "next/navigation";
import { type Language, OTHERS } from "./language";
import { devMeta, type DevPage } from "./meta";

/** The folder is called after the places, because a language and a place stand in the same spot of an address. */
export type InLanguage = { params: Promise<{ place: string }> };
export const languages = () => OTHERS.map((place) => ({ place }));
/** The language in the address. A place there, as in /boston/dev/queue, is a page that doesn't exist. */
export const languageOf = async ({ params }: InLanguage): Promise<Language> => { const { place } = await params; return OTHERS.find((l) => l === place) ?? notFound(); };
export const metaIn = (page: DevPage) => async (props: InLanguage) => devMeta(await languageOf(props), page);
