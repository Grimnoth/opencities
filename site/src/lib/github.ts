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

/** Asks GitHub in GraphQL, where one question covers what would take dozens of the others. It needs GITHUB_TOKEN. */
export async function graph(query: string): Promise<unknown> {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error("GitHub needs GITHUB_TOKEN for this");
  const ask = () => fetch("https://api.github.com/graphql", { method: "POST", cache: "no-store", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ query }), signal: AbortSignal.timeout(20_000) });
  let r = await ask();
  // A large question sometimes takes GitHub too long, and works the second time.
  if (r.status >= 500) r = await ask();
  if (!r.ok) throw new Error(`GitHub answered ${r.status}`);
  const { data, errors } = await r.json() as { data?: unknown; errors?: { message: string }[] };
  if (errors?.length || !data) throw new Error(`GitHub answered: ${errors?.[0]?.message ?? "nothing"}`);
  return data;
}

/** docs/reviewing.md as it is on main now, with "Who can merge", which can be newer than this version of the site. */
export async function guide(): Promise<string> {
  const said = await graph(`{ repository(owner: "${REPO.split("/")[3]}", name: "${REPO.split("/")[4]}") { object(expression: "main:docs/reviewing.md") { ... on Blob { text } } } }`) as { repository: { object: { text: string | null } | null } };
  if (!said.repository.object?.text) throw new Error("GitHub didn't give docs/reviewing.md");
  return said.repository.object.text;
}
