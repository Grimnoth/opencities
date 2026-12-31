import type { Metadata } from "next";
import { type Listed, NAME, ON_X, placeIn, TAGLINE } from "./brand";
import { titleOf } from "./title";
import { addressIn, type DEV, type Key, type Language, OTHERS, PAGES, type Words } from "./language";

/** Tells search engines where the same page is in every language. */
export const inEvery = (rest: string, language: Language = "en"): Metadata["alternates"] => ({
  canonical: addressIn(language, rest),
  languages: { "x-default": rest, en: rest, ...Object.fromEntries(OTHERS.map((l) => [l, addressIn(l, rest)])) },
});

const PICTURE = { url: "/opengraph-image.jpg", width: 1200, height: 630, alt: `${NAME}: ${TAGLINE}` };
/** What a shared link to a page shows. */
export function pageMeta(url: string, title: string, description: string): Metadata {
  const images = [PICTURE];
  return { title, description, alternates: inEvery(url), openGraph: { title: `${title} | ${NAME}`, description, url, siteName: NAME, type: "website", images }, twitter: { ...ON_X, title: `${title} | ${NAME}`, description, images } };
}

type Last<P> = P extends `dev/${infer L}` ? L : "all";
/** A project page: the last part of its path in DEV, or "all" for /dev itself. */
export type DevPage = Last<(typeof DEV)[number]> | "rules";
/** The tab of one of the project's own pages. Search engines are asked to leave them alone, so it says nothing about the other languages. */
export async function devMeta(language: Language, page: DevPage): Promise<Metadata> {
  const words: Words = (await import(`../i18n/${language}.json`)).default, key = `dev.${page}` as Key, title = (words as Partial<Words>)[key] ?? (await import("../i18n/en.json")).default[key];
  return { title: { absolute: `${title} | ${words.name}` }, robots: { index: false, follow: false } };
}

/** The same for the home page, a page or a place in another language. */
export async function metaIn(language: Language, rest: string, at?: Listed): Promise<Metadata> {
  const words: Words = (await import(`../i18n/${language}.json`)).default, page = PAGES.find((p) => `/${p}` === rest), place = at && placeIn(at, language);
  const title = titleOf(language, { page, place: at }, { name: words.name, tagline: words.tagline, page: page && words[page as Key] }), description = words.tagline;
  const images = [place?.picture ? { ...PICTURE, url: `/places/${place.id}/preview.jpg`, alt: place.name } : { ...PICTURE, ...(language !== "en" && { url: `/share/${language}.jpg` }), alt: `${words.name}: ${words.tagline}` }];
  return { title: { absolute: title }, description, alternates: inEvery(rest, language), openGraph: { title, description, url: addressIn(language, rest), siteName: words.name, type: "website", images }, twitter: { ...ON_X, title, description, images } };
}
