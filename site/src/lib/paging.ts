/** How many people one page of the contributors page or its leaderboard shows. */
export const EACH = 12;
export const pagesIn = (total: number) => Math.ceil(total / EACH);
/** The page an address such as `?page=2` asks for, counted from 0. Anything that isn't a page gives the first or the last one. */
export const pageAsked = (asked: string | null, total: number) => Math.min(Math.max(/^\d+$/.test(asked ?? "") ? Number(asked) - 1 : 0, 0), Math.max(pagesIn(total) - 1, 0));
/** The address of a page. The first one keeps the short address. */
export const pageAddress = (path: string, page: number) => (page ? `${path}?page=${page + 1}` : path);
/** The address of the leaderboard as someone sees it: a ranking, then a page or the person whose row is open. The first ranking and page keep the short address. */
export const boardAddress = (path: string, by: string, page: number, user: string | null, first: string) => {
  const asks = [...(by === first ? [] : [`by=${by}`]), ...(page && !user ? [`page=${page + 1}`] : [])];
  return `${path}${asks.length ? `?${asks.join("&")}` : ""}${user ? `#${user}` : ""}`;
};
/** What an address of the leaderboard asks for. Somebody's name opens the page they are on now. */
export function boardAsked<R extends string>(search: string, hash: string, known: readonly R[], listOf: (by: R) => string[]): { by: R; page: number; user: string | null } {
  const q = new URLSearchParams(search), by = known.find((r) => r === q.get("by")) ?? known[0], list = listOf(by), user = hash.slice(1), at = list.indexOf(user);
  return at < 0 ? { by, page: pageAsked(q.get("page"), list.length), user: null } : { by, page: Math.floor(at / EACH), user };
}
