import { after } from "next/server";
import { batchOf, release, releaseOf, submit, undo, undoOf, type Answer, type Tools } from "@/lib/decide";
import { github, graph } from "@/lib/github";
import { appOf, canPush, fresh, keep, ownPage, sessionOf } from "@/lib/sign-in";

// Submit on /dev/approvals-queue: writes somebody's decisions on GitHub in their own name. See lib/decide.ts.
// Only our own pages may ask, and only for somebody who is signed in and in "Who can merge". Each answer is one line of JSON, sent as soon as it is known.
export const dynamic = "force-dynamic";
export const maxDuration = 300;
const QUIET = { "Cache-Control": "no-store" }, no = (status: number) => new Response(null, { status, headers: QUIET });
const REPO = "https://api.github.com/repos/william-wei-zhu/opencities";
/** Ten decisions with the longest notes stay far under this. */
const MOST = 200_000;

export async function POST(request: Request) {
  const app = appOf();
  if (!app || !process.env.GITHUB_TOKEN) return no(503);
  if (!ownPage(request) || !request.headers.get("content-type")?.startsWith("application/json")) return no(403);
  const session = sessionOf(request, app);
  if (!session?.token) return no(401);
  if (Number(request.headers.get("content-length") ?? MOST + 1) > MOST) return no(413);
  const body: unknown = await request.json().catch(() => null), batch = batchOf(body), back = undoOf(body);
  const lift = releaseOf(body);
  if ([batch, back, lift].filter(Boolean).length !== 1) return no(400);

  // Reading takes only the site's own token, so a first look renews nothing.
  let own = session.token;
  const headers = new Headers({ ...QUIET, "Content-Type": "application/x-ndjson" });
  if (!batch?.dry) {
    try {
      const f = await fresh(app, session);
      // The cookie stays: another tab may have renewed it a moment ago, and then the next try works.
      if (!f) return no(401);
      own = f.session.token!;
      if (f.renewed) headers.set("Set-Cookie", keep(app, f.session));
    } catch (e) { console.warn(`/api/decide: ${(e as Error).message}`); return no(503); }
  }
  const tools: Tools = {
    me: session.login, id: session.id, ask: graph,
    files: (number, page) => github(`pulls/${number}/files?per_page=100&page=${page}`, { cache: "no-store" }),
    marks: (sha, page) => github(`commits/${sha}/statuses?per_page=100&page=${page}`, { cache: "no-store" }),
    write: async (method, path, what) => {
      const r = await fetch(`${REPO}/${path}`, { method, cache: "no-store", headers: { Accept: "application/vnd.github+json", "Content-Type": "application/json", Authorization: `Bearer ${own}` }, body: method === "DELETE" ? undefined : JSON.stringify(what), signal: AbortSignal.timeout(10_000) }), said = await r.json().catch(() => null) as { html_url?: string } | null;
      return { ok: r.ok, status: r.status, url: said?.html_url };
    },
  };
  if (lift) {
    headers.set("Content-Type", "application/json");
    return Response.json(await release(lift, tools, async () => await canPush(own, fetch) === true), { headers });
  }
  // Somebody who closes the page has still submitted, so the work goes on without a reader.
  let work = Promise.resolve();
  const stream = new ReadableStream<Uint8Array>({
    start(to) {
      // An empty line sends the headers now, with the renewed cookie, so that the page's next request needn't wait for this one to end.
      to.enqueue(new TextEncoder().encode("\n"));
      const tell = (a: Answer | { wrote: number }) => { try { to.enqueue(new TextEncoder().encode(`${JSON.stringify(a)}\n`)); } catch { /* Nobody reads it any more. */ } };
      work = (back ? undo(back, tools).then(tell) : submit(batch!, tools, tell, (n) => tell({ wrote: n }))).then(() => { try { to.close(); } catch { /* The same. */ } });
    },
  });
  after(() => work);
  return new Response(stream, { headers });
}
