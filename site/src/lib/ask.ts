import { BATCH, doesOf, type Answer, type No, type Said, type Undo } from "./decide.ts";
import { signing, type Locks } from "./one.ts";

// How /dev/approvals-queue sends decisions to /api/decide and hears what became of them. The page's own part is components/submit.tsx.

type Ways = { post?: typeof fetch; locks?: Locks };

/**
 * Sends decisions to /api/decide, or null when no answer comes.
 * One request begins at a time, in all tabs, because each renewal of a sign-in ends the one before. The answer starts right after that, so nobody waits for a whole Submit to take a Go back.
 */
export async function ask(body: object, post: typeof fetch = fetch, locks?: Locks): Promise<Response | null> {
  const once = () => post("/api/decide", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  // Another tab may have renewed the sign-in a moment ago, and then the second try works.
  const twice = async () => { const first = await once(); return first?.status === 401 ? once() : first; };
  return signing(twice, locks);
}
/** Takes a Go back or opens a closed one again, and says what became of it. A Go that no answer came for may still land. */
export async function undo(u: Undo, ways: Ways = {}): Promise<Answer> {
  const r = await ask({ undo: u }, ways.post, ways.locks);
  return await r?.json().catch(() => null) ?? { number: u.number, why: r?.status === 401 ? "signin" : u.what === "back" ? "still" : "down" };
}
/** Runs one Submit at a time in all tabs, to the end of its answer, so that no two of them send the same decision. Take back never waits for it. */
export const alone = <T,>(work: () => Promise<T>, locks: Locks | undefined = navigator.locks): Promise<T> => (locks ? locks.request("opencities-submit", work) as Promise<T> : work());

/** With these our own server says that it did nothing at all. */
const NOTHING = [400, 403, 413, 503];
/** What to say about a decision that no answer came for. The server goes on without a reader, so a Go can still land, and the page has to offer to take it back. */
export const unheard = (d: Said, dry: boolean, status?: number): No => ({ why: status === 401 ? "signin" : !dry && doesOf(d.choice) === "go" && !NOTHING.includes(status ?? 0) ? "still" : "down" });

/** Asks for these decisions, a few at a time, and calls `tell` once for each as its answer comes, with the server's time. Without `asked` it is a dry run, which writes nothing. `asked` is the earliest of its times, in milliseconds. It gives back whether GitHub has ended the sign-in. */
export async function decide(asked: number | null, all: Said[], tell: (a: Answer, at: number) => void, { post, locks }: Ways = {}): Promise<boolean> {
  const dry = asked === null;
  let ended = false;
  for (let n = 0; n < all.length; n += BATCH) {
    const decisions = all.slice(n, n + BATCH), left = new Map(decisions.map((d) => [d.number, d])), reply = await ask(dry ? { dry, decisions } : { dry, asked: new Date(asked).toISOString(), decisions }, post, locks), heard = Date.parse(reply?.headers.get("date") ?? "");
    // The server's time of a dry run decides whether a Take back came later, so this browser's clock never stands in for it.
    const r = dry && reply?.ok && !heard ? null : reply, at = heard || Date.now();
    const say = (a: Answer) => { if (left.delete(a.number)) { ended ||= "why" in a && a.why === "signin"; tell(a, at); } };
    if (r?.ok && r.body) try {
      const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
      for (let rest = "", got = await reader.read(); !got.done; got = await reader.read()) {
        const lines = (rest + got.value).split("\n");
        rest = lines.pop()!;
        for (const l of lines) if (l) say(JSON.parse(l) as Answer);
      }
    } catch { /* The connection broke. The server goes on, and sending the same again writes nothing twice. */ }
    for (const d of [...left.values()]) say({ number: d.number, ...unheard(d, dry, r?.status) });
  }
  return ended;
}
