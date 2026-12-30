import type { Totals } from "./wishes.ts";

/** Tells PostHog something our own server counted. There is no profile and no place. It belongs to the site, unless `who` says which code it is counted under. */
export async function post(host: string, token: string, event: string, about: Record<string, string | number>, uuid?: string, who = "opencities-server") {
  const r = await fetch(`${host.replace(/\/$/, "")}/i/v0/e/`, {
    method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store", signal: AbortSignal.timeout(5_000),
    body: JSON.stringify({ api_key: token, event, distinct_id: who, uuid, properties: { ...about, $process_person_profile: false, $geoip_disable: true } }),
  });
  if (!r.ok) console.error(`PostHog answered ${r.status} to "${event}"`);
  return r.ok;
}

/** The day's two totals. The id is the same all day, so a second try doesn't count twice. */
export const postTotals = (host: string, token: string, day: string, n: Totals) =>
  post(host, token, "email totals", { weekly_subscribers: n.weekly_subscribers, waiting_for_city: n.waiting_for_city }, `00000000-0000-4000-8000-0000${day.replaceAll("-", "")}`);
