import { BATCH, doesOf, type Answer, type No, type Said, type Undo } from "./decide.ts";
import { signing, type Locks } from "./one.ts";

// How /dev/approvals-queue sends decisions to /api/decide and hears what became of them. The page's own part is components/submit.tsx.

type Ways = { post?: typeof fetch; locks?: Locks; quiet?: number };
/** The page stops waiting after this long without a word, in milliseconds. The server tells of each decision that it has written, and between two of them GitHub can take half a minute. */
export const QUIET = 60_000;

/**
 * Sends decisions to /api/decide, or null when no answer comes.
 * One request begins at a time, in all tabs, because each renewal of a sign-in ends the one before. The answer starts right after that, so nobody waits for a whole Submit to take a Go back.
 */
export async function ask(body: object, post: typeof fetch = fetch, locks?: Locks, signal?: AbortSignal): Promise<Response | null> {
  const once = () => post("/api/decide", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), ...(signal && { signal }) }).catch(() => null);
  // Another tab may have renewed the sign-in a moment ago, and then the second try works.
  const twice = async () => { const first = await once(); return first?.status === 401 ? once() : first; };
  return signing(twice, locks);
}
/** What this answers, or null once `off` ends the wait, also while another tab holds the sign-in. Whatever hasn't been asked by then never is, because the signal stops it too. */
const orNull = <T,>(work: Promise<T>, off: AbortSignal): Promise<T | null> => new Promise((done, fail) => { if (off.aborted) return done(null); off.addEventListener("abort", () => done(null), { once: true }); work.then(done, fail); });
/** Takes a Go back or opens a closed one again, and says what became of it. A Go that no answer came for may still land. */
export async function undo(u: Undo, ways: Ways = {}): Promise<Answer> {
  const off = AbortSignal.timeout(ways.quiet ?? QUIET), r = await orNull(ask({ undo: u }, ways.post, ways.locks, off), off);
  return await (r && orNull(r.json().catch(() => null), off)) ?? { number: u.number, why: r?.status === 401 ? "signin" : u.what === "back" ? "still" : "down" };
}
/** How long a Submit waits for the one of another tab, in milliseconds. A phone can put a tab to sleep in the middle of one. */
const TURN = 180_000;
/** Runs one Submit at a time in all tabs, to the end of its answer, so that no two of them send the same decision. Take back never waits for it. It fails, and never runs, when its turn doesn't come. */
export const alone = <T,>(work: () => Promise<T>, locks: Locks | undefined = navigator.locks): Promise<T> => (locks ? locks.request("opencities-submit", { signal: AbortSignal.timeout(TURN) }, work) as Promise<T> : work());

/** With these our own server says that it did nothing at all. */
const NOTHING = [400, 403, 413, 503];
/** What to say about a decision that no answer came for. The server goes on without a reader, so a Go can still land, and the page has to offer to take it back. */
export const unheard = (d: Said, dry: boolean, status?: number): No => ({ why: status === 401 ? "signin" : !dry && doesOf(d.choice) === "go" && !NOTHING.includes(status ?? 0) ? "still" : "down" });

/** When the page asks GitHub what became of those that no answer came for, in milliseconds after each other: two minutes in all, which is longer than the server usually needs for a few. */
const LOOKS = [3_000, 7_000, 15_000, 25_000, 30_000, 40_000];

/** Asks for these decisions, a few at a time, and calls `tell` once for each as its answer comes, with the server's time. Without `asked` it is a dry run, which writes nothing. `asked` is the earliest of its times, in milliseconds.
 * `wrote` hears of each approval that is on GitHub before its answer comes, because the server looks at them all once more at the end. It gives back whether GitHub has ended the sign-in.
 * A phone that shows another app ends the connection, while the server goes on. So for those that it heard nothing of, the page looks on GitHub before it says that they weren't sent. */
export async function decide(asked: number | null, all: Said[], tell: (a: Answer, at: number) => void, { post, locks, quiet = QUIET, looks = LOOKS, wrote }: Ways & { looks?: number[]; wrote?: (n: number) => void } = {}): Promise<boolean> {
  const dry = asked === null;
  let ended = false, silent = false;
  /** One request, to the end of its answer or of the page's patience. */
  const request = async (body: { dry: boolean; asked?: string; decisions: Said[] }, say: (a: Answer, at: number) => void) => {
    const off = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const patient = () => { clearTimeout(timer); timer = setTimeout(() => off.abort(), quiet); };
    patient();
    const reply = await orNull(ask(body, post, locks, off.signal), off.signal), heard = Date.parse(reply?.headers.get("date") ?? "");
    // The server's time of a dry run decides whether a Take back came later, so this browser's clock never stands in for it.
    const r = body.dry && reply?.ok && !heard ? null : reply, at = heard || Date.now();
    if (r?.ok && r.body) try {
      const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
      for (let rest = "", got = await orNull(reader.read(), off.signal); got && !got.done; got = await orNull(reader.read(), off.signal)) {
        patient();
        const lines = (rest + got.value).split("\n");
        rest = lines.pop()!;
        for (const l of lines) if (l) { const a = JSON.parse(l) as Answer | { wrote: number }; if ("wrote" in a) wrote?.(a.wrote); else say(a, at); }
      }
    } catch { /* The connection broke. The server goes on, and sending the same again writes nothing twice. */ }
    clearTimeout(timer);
    return r?.status;
  };
  for (let n = 0; n < all.length; n += BATCH) {
    const decisions = all.slice(n, n + BATCH), left = new Map(decisions.map((d) => [d.number, d]));
    const say = (a: Answer, at: number) => { if (left.delete(a.number)) { ended ||= "why" in a && a.why === "signin"; tell(a, at); } };
    // When nothing answers at all, nothing more is sent, so the others are as they were.
    if (silent) { for (const d of decisions) say({ number: d.number, why: "down" }, Date.now()); continue; }
    const status = await request(dry ? { dry, decisions } : { dry, asked: new Date(asked).toISOString(), decisions }, say);
    if (!dry && left.size && status !== 401 && !NOTHING.includes(status ?? 0)) {
      silent = true;
      for (const ms of looks) {
        await new Promise((done) => setTimeout(done, ms));
        // One that GitHub doesn't have yet is "ready", and the server may still be at it. One that has landed since was sent too.
        await request({ dry: true, decisions: [...left.values()] }, (a, at) => { silent = false; if ("ok" in a ? a.ok !== "ready" : a.why !== "down") say("why" in a && a.why === "merged" && doesOf(left.get(a.number)?.choice ?? "") === "go" ? { number: a.number, ok: "train" } : a, at); });
        if (!left.size) break;
      }
    }
    for (const d of [...left.values()]) say({ number: d.number, ...unheard(d, dry, status) }, Date.now());
  }
  return ended;
}
