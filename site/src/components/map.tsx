import { Suspense } from "react";
import { firstFiles } from "opencities/opening";
import { dailyOf } from "@/lib/daily";
import { early } from "@/lib/early";
import { allPlaces, placeFile } from "@/lib/places";
import { Start } from "./start";

/** The page with the map. `id` is the place in the address, if there is one. `away` is for pages that cover the map, which don't need it yet. */
export async function MapPage({ id, away = false }: { id?: string; away?: boolean }) {
  const places = await allPlaces(), first = away ? [] : await Promise.all((id ? [id] : dailyOf(places)).map(async (p) => firstFiles(await placeFile(p), "/places")));
  return <>{first.some(Boolean) && <script dangerouslySetInnerHTML={{ __html: early(first, !id) }} />}<Suspense><Start places={places} /></Suspense></>;
}
