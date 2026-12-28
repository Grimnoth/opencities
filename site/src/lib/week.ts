/** What OpenCities Weekly tells: the new places, the newest first, and who contributed most. */
export type Week = { at: number; places: { id: string; name: string; where: string }[]; people: { user: string; count: number }[]; wanted: { name: string; people: number }[] };
type Added = { id: string; added?: string; joined?: string };
export type Pull = { merged_at: string | null; user: { login: string; type: string } | null };
const SPAN = 7 * 86_400_000;

export function newPlaces<P extends Added>(places: P[], now: number): P[] {
  const came = (p: P) => Date.parse(p.joined ?? p.added ?? "") || 0;
  return places.filter((p) => came(p) > now - SPAN && came(p) <= now).sort((a, b) => came(b) - came(a) || a.id.localeCompare(b.id));
}
/** The five people with the most merged pull requests in the last seven days, without programs and the project's owner. */
export function topPeople(pulls: Pull[], now: number, owner: string, most = 5): Week["people"] {
  const n = new Map<string, number>();
  for (const { merged_at, user } of pulls) if (merged_at && user && user.type === "User" && user.login !== owner && Date.parse(merged_at) > now - SPAN) n.set(user.login, (n.get(user.login) ?? 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, most).map(([user, count]) => ({ user, count }));
}
