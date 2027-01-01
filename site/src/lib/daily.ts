/** The cities the home page opens on, a different one each day and the same one for everybody. Each has a first view that people know, and opens well within the limits for speed on a first visit.
 *  To add one, look at its first view and run `FIRST=1 npm run speed -- its/id`. A new length moves every later day, which does no harm. */
export const DAILY = ["us/new-york", "fr/paris", "jp/tokyo", "au/sydney", "it/rome", "sg/singapore", "gb/london", "es/barcelona", "us/seattle", "ae/dubai", "hu/budapest", "br/rio-de-janeiro", "hk/hong-kong", "cz/prague", "kr/seoul"];
/** The day the first city was on, in days since 1970. Days change at midnight UTC. */
export const START = Date.UTC(2026, 11, 29) / 86_400_000;
/** Which one of `many` has its turn. The home page's first script says the same in `early.ts`. */
export const turnOn = (now: number, many: number) => (((Math.floor(now / 86_400_000) - START) % many) + many) % many;
/** The cities that take turns. A copy of the site with other places opens on its first one. */
export const dailyOf = (places: { id: string }[]) => { const here = DAILY.filter((id) => places.some((p) => p.id === id)); return here.length ? here : [places[0].id]; };
/** The city of the day. */
export const cityOn = (places: { id: string }[], now: number) => { const all = dailyOf(places); return all[turnOn(now, all.length)]; };
