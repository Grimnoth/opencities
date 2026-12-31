import { graph } from "@/lib/github";
import { allowed, change, readNow, type Desk } from "@/lib/rule-desk";
import { changeOf, type Changed, type RulesNow } from "@/lib/rules";
import { appOf, fresh, keep, ownPage, sessionOf } from "@/lib/sign-in";

// "Don't ask me again" on /dev/approvals-queue: reads and changes which pull requests land by themselves. See lib/rule-desk.ts.
// Anybody may read that, because it is all public on GitHub. While RULES is off, only people who are signed in get it, marked as off, and nobody can change it. Only our own pages may change it, and only for somebody who is signed in and can write to the repository on GitHub. Letting more land takes somebody who can merge everything.
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const QUIET = { "Cache-Control": "no-store" }, no = (status: number) => new Response(null, { status, headers: QUIET });
const REPO = "https://api.github.com/repos/william-wei-zhu/opencities";
/** One change with its sentence stays far under this. */
const MOST = 2_000;
const off = () => process.env.RULES !== "on", second = () => process.env.SECOND_READ === "on";

/** The last good answer is kept a while, and requests that come together share one question, so that visitors can't use up what GitHub answers in an hour. A question that failed rests a moment too. */
const KEPT = 30_000, RESTS = 5_000;
let kept: { at: number; now: RulesNow } | null = null, asking: { until: number; now: Promise<RulesNow> } | null = null;
function current(): Promise<RulesNow> {
  if (kept && Date.now() - kept.at < KEPT) return Promise.resolve(kept.now);
  if (asking && Date.now() < asking.until) return asking.now;
  const mine = asking = { until: Infinity, now: readNow(graph, second()) };
  // A question from before a change must not come back over what the change left.
  mine.now.then((now) => { if (asking === mine) { kept = { at: Date.now(), now }; asking = null; } }, () => { mine.until = Date.now() + RESTS; });
  return mine.now;
}
/** Replaces what was kept after a change, or forgets it when GitHub may have taken the change without saying so. */
const remember = (now: RulesNow | null) => { kept = now && { at: Date.now(), now }; asking = null; };

export async function GET(request: Request) {
  const isOff = off();
  if (isOff && !sessionOf(request, appOf())) return no(404);
  if (!process.env.GITHUB_TOKEN) return no(503);
  try { const now = await current(); return Response.json(isOff ? { ...now, off: true } : now, { headers: QUIET }); }
  catch (e) { console.warn(`/api/rules: ${(e as Error).message}`); return no(503); }
}

export async function POST(request: Request) {
  if (off()) return no(404);
  const app = appOf();
  if (!app || !process.env.GITHUB_TOKEN) return no(503);
  if (!ownPage(request) || !request.headers.get("content-type")?.startsWith("application/json")) return no(403);
  const session = sessionOf(request, app);
  if (!session?.token) return no(401);
  if (Number(request.headers.get("content-length") ?? MOST + 1) > MOST) return no(413);
  const asked = changeOf(await request.json().catch(() => null)), secondRead = second();
  if (!asked || !allowed(asked, secondRead)) return no(400);

  let own: string;
  const headers = new Headers(QUIET);
  try {
    const f = await fresh(app, session);
    // The cookie stays: another tab may have renewed it a moment ago, and then the next try works.
    if (!f) return no(401);
    own = f.session.token!;
    // Every answer from here on carries it, also a refusal, because the one before can't be renewed again.
    if (f.renewed) headers.set("Set-Cookie", keep(app, f.session));
  } catch (e) { console.warn(`/api/rules: ${(e as Error).message}`); return no(503); }
  const post = (url: string, body: unknown) => fetch(url, { method: "POST", cache: "no-store", redirect: "error", headers: { Accept: "application/vnd.github+json", "Content-Type": "application/json", Authorization: `Bearer ${own}` }, body: JSON.stringify(body), signal: AbortSignal.timeout(10_000) });
  const desk: Desk = {
    id: session.id, ask: graph,
    asMe: async (query) => {
      const r = await post("https://api.github.com/graphql", { query });
      if (r.status === 401) return null;
      const said = await r.json().catch(() => null) as { data?: unknown; errors?: { message: string }[] } | null;
      if (!r.ok || !said?.data || said.errors) throw new Error(`GitHub answered ${said?.errors?.[0]?.message ?? r.status}`);
      return said.data;
    },
    write: async (path, body) => {
      const r = await post(`${REPO}/${path}`, body);
      return { ok: r.ok, status: r.status };
    },
  };
  const said = await change(asked, desk, secondRead).catch((e: Error): Changed => { console.warn(`/api/rules: ${e.message}`); return { why: "github" }; });
  if ("rules" in said) remember(said);
  else if (said.why === "github") remember(null);
  return Response.json(said, { headers });
}
