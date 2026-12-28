import type { Metadata } from "next";
import { Leaderboard } from "@/components/leaderboard";
import type { Tab } from "@/components/people";
import { NAME, ON_X } from "@/lib/brand";
import { stillOpen, type City } from "@/lib/cities";
import cities from "@/lib/cities.json";
import { contributors, models, news } from "@/lib/contributors";
import { heights, leaders } from "@/lib/leaders";
import { allPlaces, allSizes } from "@/lib/places";

const images = ["/opengraph-image.jpg"];
export const metaFor = (url: Tab, title: string, description: string): Metadata => ({ title, description, alternates: { canonical: url }, openGraph: { title: `${NAME}: ${title}`, description, url, siteName: NAME, type: "website", images }, twitter: { ...ON_X, title: `${NAME}: ${title}`, description, images } });

/** The page behind the three tabs. They share one globe, so each of them brings the data for all. */
export async function Board({ tab }: { tab: Tab }) {
  const [people, places, sizes, latest, ai] = await Promise.all([contributors(), allPlaces(), allSizes(), news(40), models()]);
  // Only what the globe and the lists show, so the page stays light.
  const shown = places.map(({ id, name, region, country, names, kind, center, picture, added }) => ({ id, name, region, country, names, kind, center, picture, added, buildings: null, edits: 0 }));
  return <Leaderboard tab={tab} news={latest} models={ai} places={shown} leaders={leaders(people, sizes)} heights={heights(people, sizes)} {...stillOpen(cities as City[], places)} />;
}
