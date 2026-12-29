import { getVercelOidcToken } from "@vercel/functions/oidc";
import { firestore, hasDatabase } from "./firestore.ts";
import type { Base } from "./limits.ts";
import { secretOf } from "./wishes.ts";

// The site's own database, for the city requests and the reports about buildings. Without these settings, as in forks and local copies, there is none, and nothing is asked or kept.
const { FIRESTORE_PROJECT: project, GOOGLE_AUDIENCE: audience, GOOGLE_ACCOUNT: account, FIRESTORE_HOST: host } = process.env;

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

let secret: string | null = null;
/** The database, or nothing when this site has none. */
export async function database(): Promise<Base | null> {
  if (!hasDatabase(process.env)) return null;
  const store = firestore(project!, google, host);
  secret ??= await secretOf(store);
  return { store, secret, now: Date.now };
}
