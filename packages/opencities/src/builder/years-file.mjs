// When a place's buildings were built: from `years.json`, which `years.mjs` writes, and from the map's own `start_date` in `facts.json` for the rest. It stands alone, so a change to one city's records doesn't make every place again.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const json = (file) => (existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : undefined);

/** The years that OpenStreetMap gives, by map id. Many come from a city's records that somebody copied into the map, with the habits of those records:
 * - The last day of a year, such as 1945-12-31, is the end of a census period, so it isn't used. Neither are ranges and centuries.
 * - A round year that far more buildings have than the years around it is an estimate, so it is "about". One with over ten times as many stands for "old", like 1450 for 861 houses in Utrecht, so it isn't used.
 * - The oldest thousandth of a map with many years is mostly typing mistakes, such as 1822 in Long Beach, so only a named building keeps such a year. */
export function mappedYears(facts, now = new Date().getFullYear()) {
  const all = [];
  for (const [id, f] of Object.entries(facts)) { const [, y, day] = `${f?.year ?? ""}`.match(/^(\d{4})(-\d{2}(?:-\d{2})?)?$/) ?? [], year = Number(y); if (year >= 1000 && year <= now && day !== "-12-31") all.push([id, year]); }
  const count = new Map(), sorted = all.map(([, y]) => y).sort((a, b) => a - b), oldest = all.length >= 1000 ? sorted[Math.floor(all.length / 1000)] : 0;
  for (const y of sorted) count.set(y, (count.get(y) ?? 0) + 1);
  const crowd = (y) => { if (y % 5 || count.get(y) < 40) return 0; let near = 0; for (const d of [1, 2, 3, 4]) near += (count.get(y - d) ?? 0) + (count.get(y + d) ?? 0); return count.get(y) / Math.max(1, near / 8); };
  const crowds = new Map([...count.keys()].map((y) => [y, crowd(y)]));
  return new Map(all.filter(([id, y]) => crowds.get(y) <= 10 && (y >= oldest || facts[id].name || facts[id].wikidata)).map(([id, year]) => [id, { year, ...(crowds.get(year) > 3 && { about: true }) }]));
}

/** What is known about when each building was built, by map id: `years` with the year, whether it is only roughly right, and who says so, and `fronts` with what the front of a listed house is made of. A year without `by` is the map's own. A city's records come first. Undefined for a place without any. */
export function recordsOf(folder, facts = json(join(folder, "facts.json"))) {
  const { read, from = [], fronts = {} } = json(join(folder, "years.json")) ?? {}, years = mappedYears(facts ?? {});
  for (const { years: own, source, url, rough, about = [] } of from) { const loose = new Set(about); for (const [y, ids] of Object.entries(own)) for (const id of ids) years.set(id, { year: Number(y), ...((Number(y) < rough || loose.has(id)) && { about: true }), by: source, url, read }); }
  return years.size || from.length ? { years, fronts: new Map(Object.entries(fronts).flatMap(([front, ids]) => ids.map((id) => [id, front]))) } : undefined;
}
