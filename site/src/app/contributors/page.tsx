import type { Metadata } from "next";
import { Leaderboard } from "@/components/leaderboard";
import { NAME, ON_X } from "@/lib/brand";
import { changes, contributors, FOUNDER } from "@/lib/contributors";
import { leaders, listed } from "@/lib/leaders";
import { allPlaces } from "@/lib/places";

const title = "Contributors", description = "The people who built OpenCities, the open-source 3D map, what they added, and their certificates.", images = ["/opengraph-image.jpg"];
export const metadata: Metadata = { title, description, alternates: { canonical: "/contributors" }, openGraph: { title: `${NAME}: ${title}`, description, url: "/contributors", siteName: NAME, type: "website", images }, twitter: { ...ON_X, title: `${NAME}: ${title}`, description, images } };
export const revalidate = 3600;

export default async function Contributors() {
  const [people, places, all] = await Promise.all([contributors(), allPlaces(), changes()]);
  // Only what the globe and the lists show, so the page stays light.
  const shown = places.map(({ id, name, region, country, names, within, kind, center, picture, added }) => ({ id, name, region, country, names, within, kind, center, picture, added, buildings: null, edits: 0 }));
  return <Leaderboard changes={listed(all, FOUNDER)} places={shown} leaders={leaders(people)} />;
}
