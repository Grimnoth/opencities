import { Suspense } from "react";
import { firstFiles } from "opencities/opening";
import { early } from "@/lib/early";
import { allPlaces, placeFile } from "@/lib/places";
import { Start } from "./start";

/** The page with the map. `id` is the place in the address, if there is one. `away` is for pages that cover the map, which don't need it yet. */
export async function MapPage({ id, away = false }: { id?: string; away?: boolean }) {
  const places = await allPlaces(), first = away ? null : firstFiles(await placeFile(id ?? places[0].id), "/places");
  return <>{first && <script dangerouslySetInnerHTML={{ __html: early(first, !id) }} />}<Suspense><Start places={places} /></Suspense></>;
}
