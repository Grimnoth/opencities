"use client";
import { type Listed, placeIn } from "@/lib/brand";
import type { Did } from "@/lib/contributors";
import { localeOf } from "@/lib/language";
import { useText } from "./text";

/** Says what someone did for a place, such as "Added the city and improved 7 buildings". */
export function useDid() {
  const { t, count, language } = useText();
  return ({ kind }: Listed, did: Did) => {
    const things = new Intl.ListFormat(localeOf(language)).format((["buildings", "bridges", "businesses"] as const).flatMap((k) => (did[k] ? [count(k, did[k])] : [])));
    return did.added ? (things ? t(`people.both.${kind}`, { things }) : t(`people.added.${kind}`)) : t("people.improved", { things });
  };
}
export function SeePlace({ place }: { place: Listed }) { const { t, language } = useText(); return t("see3d", { place: placeIn(place, language).name }); }
