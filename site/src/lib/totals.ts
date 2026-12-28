import type { Totals } from "./wishes.ts";

/** Tells PostHog the day's two totals. They belong to the site and not to a person, so there is no profile, no place and no visitor. The id is the same all day, so a second try doesn't count twice. */
export async function postTotals(host: string, token: string, day: string, n: Totals) {
  const r = await fetch(`${host.replace(/\/$/, "")}/i/v0/e/`, {
    method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store", signal: AbortSignal.timeout(5_000),
    body: JSON.stringify({ api_key: token, event: "email totals", distinct_id: "opencities-server", uuid: `00000000-0000-4000-8000-0000${day.replaceAll("-", "")}`, properties: { weekly_subscribers: n.weekly_subscribers, waiting_for_city: n.waiting_for_city, $process_person_profile: false, $geoip_disable: true } }),
  });
  if (!r.ok) console.error(`PostHog answered ${r.status} to the daily totals`);
  return r.ok;
}
