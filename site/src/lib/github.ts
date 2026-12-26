import { REPO } from "./brand.ts";

const API = `https://api.github.com/repos/${REPO.split("/").slice(3).join("/")}`;

/** Asks GitHub about this project. It works without GITHUB_TOKEN, but GitHub then answers only 60 times an hour, which a busy build shares with strangers. The token only needs to read public repositories. */
export async function github<T>(path: string, init: RequestInit): Promise<T> {
  const token = process.env.GITHUB_TOKEN, ask = (own?: string) => fetch(`${API}/${path}`, { ...init, headers: { Accept: "application/vnd.github+json", ...(own && { Authorization: `Bearer ${own}` }) }, signal: AbortSignal.timeout(10_000) });
  let r = await ask(token);
  if (r.status === 401 && token) {
    console.warn("GitHub refused GITHUB_TOKEN. It may have expired. Asking without it.");
    r = await ask();
  }
  if (!r.ok) throw new Error(`GitHub answered ${r.status}`);
  return r.json() as Promise<T>;
}
