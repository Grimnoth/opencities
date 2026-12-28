import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { getVercelOidcToken } from "@vercel/functions/oidc";
import { type Listed, placeIn, REPO, SITE, where } from "./brand.ts";
import { firestore } from "./firestore.ts";
import { type Language, pathOf, textIn } from "./language.ts";
import { github } from "./github.ts";
import { letter, weeklyLetter } from "./mail.ts";
import { postTotals } from "./totals.ts";
import { newPlaces, type Pull, topPeople, type Week } from "./week.ts";
import { clean, type Desk, oneClick, weeklies, secretOf, tell, totals, trials, wanted, WEEKLY } from "./wishes.ts";

// Everything the city requests need from outside. Without these settings, as in forks and local copies, the feature is off and nothing is asked or kept.
const { FIRESTORE_PROJECT: project, GOOGLE_AUDIENCE: audience, GOOGLE_ACCOUNT: account, RESEND_API_KEY: key, FIRESTORE_HOST: host, RESEND_HOST: post = "https://api.resend.com" } = process.env;

/** A pass for the database that lasts an hour. Vercel vouches for this site, so there is no stored key that could leak. */
let pass: { token: string; until: number } | null = null;
async function google() {
  if (host) return "owner"; // the emulator's
  if (pass && pass.until > Date.now() + 60_000) return pass.token;
  const ask = async (url: string, body: unknown, token?: string) => { const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) }, body: JSON.stringify(body), cache: "no-store", signal: AbortSignal.timeout(10_000) }); if (!r.ok) throw new Error(`Google's sign-in answered ${r.status}`); return r.json(); };
  const { access_token } = await ask("https://sts.googleapis.com/v1/token", { audience, grantType: "urn:ietf:params:oauth:grant-type:token-exchange", requestedTokenType: "urn:ietf:params:oauth:token-type:access_token", scope: "https://www.googleapis.com/auth/cloud-platform", subjectTokenType: "urn:ietf:params:oauth:token-type:jwt", subjectToken: await getVercelOidcToken() });
  const { accessToken, expireTime } = await ask(`https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/${account}:generateAccessToken`, { scope: ["https://www.googleapis.com/auth/datastore"] }, access_token);
  pass = { token: accessToken, until: Date.parse(expireTime) };
  return pass.token;
}

const read = async <T,>(file: string): Promise<T> => JSON.parse(await readFile(join(/*turbopackIgnore: true*/ process.cwd(), "public/places", file), "utf8")) as T;
/** The cities people can ask for: the world's, without those on the map. */
export const cities = async () => new Map((await read<[id: string, name: string, region: string, country: string][]>("cities/en.json")).map(([id, name, region, country]) => [id, { name, region, country }]));
/** Which place on the map each city is. */
export const arrived = () => read<Record<string, { id: string; name: string; at: [number, number] }>>("cities/here.json");
async function nameOf(city: string, language: string) {
  if (city === WEEKLY) return WEEKLY;
  const own = language === "en" ? [] : await read<[string, string][]>(`cities/${language}.json`).catch(() => []);
  return own.find(([id]) => id === city)?.[1] ?? (await cities()).get(city)?.name ?? (await arrived())[city]?.name ?? city;
}

let secret: string | null = null;
/** Everything the city requests need, or nothing when this site doesn't take them. */
export async function desk(): Promise<Desk | null> {
  if (!project || !key || (!host && (!audience || !account))) return null;
  const store = firestore(project, google, host);
  secret ??= await secretOf(store);
  const mine: Desk = {
    store, secret, site: process.env.WISH_SITE ?? SITE, now: Date.now,
    async send(m) {
      const words = textIn((await import(`../i18n/${m.language}.json`)).default, m.language as Language), id = m.id.split("/")[1], says = m.kind === "week" ? weeklyLetter(words, await weekIn(m.language), { site: mine.site, stop: m.stop }) : letter(words, m.kind, await nameOf(m.city, m.language), { go: m.go, stop: m.stop, site: mine.site, place: m.kind === "live" ? (await arrived())[m.city]?.id : undefined });
      const r = await fetch(`${post}/emails`, {
        method: "POST", cache: "no-store", signal: AbortSignal.timeout(10_000),
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": m.id },
        body: JSON.stringify({ from: "OpenCities <hello@opencities.dev>", to: [m.to], ...says, headers: { "List-Unsubscribe": `<${oneClick(mine, id)}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } }),
      });
      // The same email went out before, only its words changed since.
      if (r.status === 409 && (await r.clone().text()).includes("invalid_idempotent_request")) return true;
      // Never the address: it would stay in the logs.
      if (!r.ok) console.error(`Resend answered ${r.status} to a ${m.kind} email`);
      return r.ok;
    },
  };
  return mine;
}

let week: { at: number; places: Listed[]; people: Week["people"]; wanted: { city: string; people: number }[] } | null = null;
/** What happened in the last seven days. GitHub is asked once for everybody. */
async function weekNow({ store, now }: Pick<Desk, "store" | "now">) {
  if (week && now() - week.at < 3_600_000) return week;
  const pulls: Pull[] = [];
  for (let page = 1; page <= 4; page++) { const more = await github<Pull[]>(`pulls?state=closed&sort=updated&direction=desc&per_page=100&page=${page}`, { cache: "no-store" }); pulls.push(...more); if (more.length < 100) break; }
  return week = { at: now(), places: newPlaces((await read<Listed[]>("index.json")).filter((p) => p.picture), now()), people: topPeople(pulls, now(), REPO.split("/").at(-2)!), wanted: await wanted({ store }, 5) };
}
async function weekIn(language: string): Promise<Week> {
  const { at, places, people, wanted: most } = week!;
  return { at, places: places.map((p) => { const own = placeIn(p, language); return { id: p.id, name: own.name, where: where(own) }; }), people, wanted: await Promise.all(most.map(async (w) => ({ name: await nameOf(w.city, language), people: w.people }))) };
}

/** Writes to everybody whose city went live, and deletes what is too old. */
export async function round(d: Desk) {
  // The day's two totals. Whatever goes wrong with them, everything else goes on.
  const { NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN: token, NEXT_PUBLIC_POSTHOG_HOST: at } = process.env;
  if (token && at) await totals(d, (day, n) => postTotals(at, token, day, n)).catch((e) => console.error("The daily totals:", e instanceof Error ? e.message : ""));
  const here = await arrived(), up = async (path: string) => { try { return (await fetch(d.site + path, { cache: "no-store", signal: AbortSignal.timeout(10_000) })).ok; } catch { return false; } };
  const sent = await tell(d, async (city) => {
    const place = here[city];
    // Only when its page and its map answer, so nobody lands on a broken one. The link starts them on its streets.
    if (!place || !(await up(pathOf(place.id))) || !(await up(`/places/${place.id}/place.json`))) return null;
    return `${d.site}${pathOf(place.id)}?at=${place.at.map((n) => n.toFixed(6)).join(",")},0,0`;
  });
  // On Saturdays from 14:00 UTC, and later in the week for whoever is left. Off until the site's owner turns it on.
  let weekly = 0;
  const due = process.env.WEEKLY_SEND === "1" && (d.now() - 2 * 86_400_000) % (7 * 86_400_000) >= 14 * 3_600_000, trial = (await trials(d)).length > 0;
  if (due || trial) {
    // When GitHub doesn't answer, a later round tries again, so none goes out without its thank-you.
    const places = await weekNow(d).then((w) => w.places, () => []);
    // A week without a new place has no email.
    const about = places.length ? { city: places[0].id, go: `${d.site}${pathOf(places[0].id)}` } : null;
    if (about && trial) weekly += await weeklies(d, about, true);
    if (about && due) weekly += await weeklies(d, about);
  }
  return { sent, weekly, deleted: await clean(d) };
}
