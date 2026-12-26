import { fullName, type Listed, NAME, placeIn, TAGLINE } from "./brand.ts";
import type { Language, MAPS } from "./language.ts";

/** What English calls the pages beside the map in the browser's tab. Other languages use the words on the buttons. */
export const TITLES: Record<(typeof MAPS)[number], string> = { explore: "Explore cities in 3D", contribute: "Contribute to the map", use: "Use in my project" };

/** The name of the browser's tab for a page, a place, or the home page without either. The server uses it when a page opens, and the browser when only the address changes, so both always say the same. `words` are the ones in the page's language. */
export function titleOf(language: Language, { page, place }: { page?: string; place?: Listed }, words: { name: string; tagline: string; page?: string }) {
  if (language === "en") {
    const title = page ? TITLES[page as keyof typeof TITLES] ?? words.page : place && `${fullName(place)} in 3D`;
    return title ? `${title} | ${NAME}` : `${NAME}: ${TAGLINE}`;
  }
  const title = page ? words.page : place && placeIn(place, language).name;
  return title ? `${title} | ${words.name}` : `${words.name}: ${words.tagline}`;
}
