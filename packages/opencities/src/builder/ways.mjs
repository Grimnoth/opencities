/** Which of the map's roads are drawn where only some places ask for them. `npm run new` and `npm run roads` both use it. */

/** Asks for the service roads that have a name. */
export const NAMED = 'way["highway"="service"]["name"][!"service"][!"tunnel"]';
/** Those with one of these names, as streets like any other. */
export const namedStreets = (ways, names) => ways.filter((w) => names.has(w.tags.name) && (w.geometry ?? []).filter(Boolean).length > 1).map((w) => ({ ...w, tags: { ...w.tags, highway: "unclassified" } }));

/** Service roads that lead somewhere, as a kind of their own, so no other place draws them: the long ones, and the short pieces that link them, because the map splits a road at a gate or a bridge. One with a name is a street like any other. `streets` are the public roads they start from. */
export function asAccess(ways, streets = []) {
  const long = (w) => { const l = (w.geometry ?? []).filter(Boolean); return l.slice(1).reduce((s, q, i) => s + Math.hypot((q.lat - l[i].lat) * 111320, (q.lon - l[i].lon) * 111320 * Math.cos((q.lat * Math.PI) / 180)), 0) > 60; };
  const spot = (q) => `${q.lat},${q.lon}`, public_ = new Set(streets.flatMap((w) => (w.geometry ?? []).filter(Boolean).map(spot)));
  let kept = ways.filter((w) => (w.geometry ?? []).filter(Boolean).length > 1);
  // A short piece with a loose end leads nowhere. Without it, the next one may have a loose end too.
  for (let before = -1; before !== kept.length; ) {
    before = kept.length;
    const met = new Map();
    for (const w of kept) for (const k of new Set(w.geometry.filter(Boolean).map(spot))) met.set(k, (met.get(k) ?? 0) + 1);
    const joined = (q) => public_.has(spot(q)) || met.get(spot(q)) > 1;
    kept = kept.filter((w) => { const l = w.geometry.filter(Boolean); return long(w) || (joined(l[0]) && joined(l.at(-1))); });
  }
  return kept.map((w) => ({ ...w, tags: { ...w.tags, highway: w.tags.name ? "unclassified" : "access" } }));
}
