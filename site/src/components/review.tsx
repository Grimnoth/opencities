"use client";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { SignIn, useAccount } from "@/components/account";
import { ago, LINK, MARK, number, TONE, user } from "@/components/dev";
import { Because, Confirm, decide, First, MAIN, Name, SECOND, UndoIt, whereTo, type One as Decided, type Sent } from "@/components/submit";
import { T, useText } from "@/components/text";
import { alone } from "@/lib/ask";
import { REPO } from "@/lib/brand";
import { closedSince, doesOf, isSent, saidOf, withoutGo, type Answer } from "@/lib/decide";
import { answers, cardKeyOf, copied, keptOf, optionsOf, PLAIN, refreshed, restore, shaOf, type Choice, type Item, type Review } from "@/lib/decisions";
import type { Key } from "@/lib/language";
import { GITHUB } from "@/lib/logos";
import { type LiveAnswer, type Merged, type Tab, TABS, type Why } from "@/lib/queue";

// The list of /dev/queue: what needs a person as cards, and everything else as rows that fold open to one. While the page is open, it asks /api/queue where each one stands now.
// Everything a card says came from a comment on GitHub, so it is shown as plain text, never as Markdown or HTML, and in the language its agent wrote it in.
// The choices and notes stay in this browser's storage until the reader submits or forgets them. Somebody who is signed in and in "Who can merge" can submit them (submit.tsx), and everybody can copy them.
// The whole list is `ph-no-capture`, and analytics.ts doesn't start on this page at all.

const KEY = "opencities.decisions", WHO = "opencities.decisions.who", EVERY = 30_000;
const CHIP = "rounded-md border border-line px-1.5 py-0.5 font-mono text-xs uppercase tracking-wide text-muted", PILL = "inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line px-3.5 text-base font-medium text-ink no-underline aria-[current=true]:border-ink aria-[current=true]:bg-ink aria-[current=true]:text-page";
const WORD: Record<(typeof PLAIN)[number], Key> = { "Go": "dev.decisions.choice.go", "Not yet": "dev.decisions.choice.notyet", "No": "dev.decisions.choice.no" };
const read = <V,>(key: string, or: V): V => { try { return JSON.parse(localStorage.getItem(key) ?? "null") ?? or; } catch { return or; } };
const keep = (key: string, value: unknown) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage is blocked */ } };
type Shown = Tab | "all";
type Now = LiveAnswer & { at: string };

/** Where every pull request stands now, asked again every 30 seconds while somebody looks at the page, and at once when they come back to it or `again` is called. `down` says that the last try got no answer. */
function useLive(b: Review): { live: Now | null; down: boolean; again: () => void } {
  const again = useRef(() => {}), router = useRouter(), [live, setLive] = useState<Now | null>(null), [down, setDown] = useState(false), older = b.queue.at < b.at ? b.queue.at : b.at, list = useRef(older);
  useEffect(() => { if (older > list.current) list.current = older; }, [older]);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined, asking = false, over = false;
    const ask = async () => {
      if (asking || document.hidden) return;
      clearTimeout(timer);
      asking = true;
      try {
        const r = await fetch("/api/queue");
        if (!r.ok) throw new Error(String(r.status));
        const now = await r.json() as Now;
        if (over) return;
        // What landed or closed leaves the server's next list before this page has it, so it is remembered until then.
        setLive((was) => ({ ...now, pulls: { ...Object.fromEntries(Object.entries(was?.pulls ?? {}).filter(([, p]) => p.landing || p.closed)), ...now.pulls } })); setDown(false);
        // The server has read the whole list again, with new pull requests and cards. Each such reading is fetched once.
        if (now.read > list.current) { list.current = now.read; router.refresh(); }
      } catch { if (!over) setDown(true); }
      asking = false;
      if (!over) timer = setTimeout(ask, EVERY);
    };
    again.current = () => void ask();
    void ask();
    document.addEventListener("visibilitychange", ask);
    return () => { over = true; clearTimeout(timer); document.removeEventListener("visibilitychange", ask); };
  }, [router]);
  return { live: live && live.at > b.queue.at ? live : null, down, again: () => again.current() };
}

function WhyIs({ why }: { why: Why }) {
  const { t } = useText();
  return "who" in why ? <T k={`dev.why.${why.k}`} values={{ who: why.who }} /> : <>{t(`dev.why.${why.k}` as Key, "name" in why ? { name: `\u2068${t(`dev.check.${why.name}` as Key)}\u2069` } : {})}</>;
}
const DOT = { good: "text-good", bad: "text-bad", unsure: "text-unsure", go: "text-link", off: "text-muted" };
function Dot({ tone, children }: { tone: keyof typeof DOT; children: ReactNode }) {
  return <span className={`flex items-baseline gap-2 text-[15px] font-medium ${DOT[tone]}`}><span aria-hidden="true" className="size-[9px] shrink-0 rounded-full bg-current" /><span>{children}</span></span>;
}
/** Where an open pull request stands, in a few words beside a dot. */
function Status({ i }: { i: Item }) {
  const { t } = useText();
  if (i.state === "hold") return <Dot tone="off">{t("dev.state.hold")}</Dot>;
  if (i.state === "author") return <Dot tone="bad">{i.why.map((w, n) => <span key={n}>{n > 0 && " · "}<WhyIs why={w} /></span>)}</Dot>;
  if (i.state === "train") return <Dot tone="go">{i.why.map((w, n) => <WhyIs key={n} why={w} />)}</Dot>;
  if (i.slow) return <Dot tone="unsure">{t("dev.status.slow")}</Dot>;
  if (i.checks.some((c) => c.name !== "sizes" && c.result !== "pass")) return <Dot tone="go">{t("dev.status.checks")}</Dot>;
  if (i.claude === "unsure") return <Dot tone="unsure">{t("dev.status.unsure")}</Dot>;
  return i.claude === "pass" ? <Dot tone="good">{t("dev.status.ready")}</Dot> : <Dot tone="go">{t("dev.status.claude")}</Dot>;
}
/** Who made it, when, and what the checks say. */
function Facts({ i, at }: { i: Item; at: string }) {
  const { t, language } = useText();
  return (
    <p className="flex flex-wrap items-baseline gap-x-3 text-sm text-muted">
      <span>{i.author && <>{user(i.author)} · </>}{ago(language, i.created, at)} · <a className="text-inherit no-underline hover:underline" href={`${REPO}/pull/${i.number}/commits/${i.head}`} target="_blank" rel="noopener noreferrer" dir="ltr">{i.head.slice(0, 7)}</a></span>
      <span>{i.checks.map((c) => <span key={c.name} className="me-2" title={t(`dev.result.${c.result}`)}><span className={TONE[c.result]}>{MARK[c.result]}</span>{t(`dev.check.${c.name}` as Key)}</span>)}</span>
      <span>{t("dev.claude")} {t(`dev.claude.${i.claude}`)}</span>
      {i.labels.filter((l) => l !== "hold").map((l) => <span key={l} className="rounded-full border border-line px-2" dir="ltr">{l}</span>)}
      {i.assigned.length > 0 && <span>{t("dev.assigned")} <span dir="ltr">{i.assigned.join(", ")}</span></span>}
    </p>
  );
}
function Why({ i }: { i: Item }) {
  const { t } = useText(), a = i.ask;
  if (!a) return null;
  return (
    <p className="border-s-4 border-unsure ps-3 text-base">
      <b>{t("dev.here")}</b> {"who" in a ? <T k={a.k === "card" ? "dev.decisions.why.card" : a.k === "started" ? "dev.here.started" : "dev.why.approved"} values={{ who: a.who }} /> : t(a.k === "kind" ? `dev.here.${i.kind}` : a.k === "slow" ? "dev.status.slow" : "dev.decisions.why.unsure")}
    </p>
  );
}

const toAuthor = (choice = "") => ["not yet", "no"].includes(doesOf(choice) ?? "");
/** The note that goes with a new choice. Not yet and No start with the card's own draft to the author, which goes again with a Go, unless somebody has changed it. */
const noteFor = (i: Item, choice: string, note: string) => (toAuthor(choice) ? (note.trim() ? note : i.card?.draft ?? "") : note === i.card?.draft ? "" : note);
/** Everything a decision needs: what the card says, its pictures, and the choices. */
function Body({ i, c, set }: { i: Item; c: Choice | undefined; set: (c: Choice) => void }) {
  const { t } = useText(), may = !!useAccount()?.who?.may, card = i.card, sha = shaOf(i), key = cardKeyOf(i), options = optionsOf(i), chosen = answers(c, i) ? c : undefined, now = `${sha} ${key}`, [saw, setSaw] = useState(now);
  const fresh: Choice = { sha, card: key, head: i.head, choice: chosen?.choice ?? "", note: c?.note ?? "" }, tells = may && toAuthor(chosen?.choice);
  // A choice is about what is on screen now. A note alone doesn't renew one that is about something older.
  const put = (more: Partial<Choice>) => { setSaw(now); set({ ...fresh, ...more }); };
  // The plain choices are the site's own words, so they are translated, on a card too. A card's own choices are shown as its agent wrote them.
  const label = (o: string) => (Object.hasOwn(WORD, o) ? t(WORD[o as keyof typeof WORD]) : o);
  return (
    <>
      {i.group === "stale" && card && <p className="rounded-lg border border-unsure p-3 text-base"><T k="dev.decisions.stale" values={{ card: `\u2066${card.sha.slice(0, 9)}\u2069`, head: `\u2066${i.head.slice(0, 9)}\u2069` }} /> <a className={LINK} href={`${REPO}/pull/${i.number}/files/${card.sha}..${i.head}`} target="_blank" rel="noopener noreferrer">{t("dev.submit.changed")}</a></p>}
      {((c?.choice && !chosen) || saw !== now) && <p role="status" className="rounded-lg border border-unsure p-3 text-base">{t("dev.decisions.moved")}</p>}
      {card?.claude && <p className="rounded-lg border border-line p-3 text-base text-muted"><T k="dev.decisions.claude" values={{ take: t("dev.decisions.take") }} /></p>}
      {card ? <p dir="auto">{card.summary}</p> : <p className="text-base text-muted"><T k="dev.decisions.nocard" /></p>}
      {i.pictures.length > 0 ? (
        <div className={`grid gap-3 ${i.pictures.length >= 3 ? "sm:grid-cols-3" : i.pictures.length === 2 ? "sm:grid-cols-2" : ""}`}>
          {i.pictures.map((p) => (
            <figure key={p.url} className="m-0 grid gap-1">
              <a href={p.url} target="_blank" rel="noopener noreferrer"><img src={p.url} alt={p.caption} loading="lazy" referrerPolicy="no-referrer" className="block w-full rounded-lg border border-line" /></a>
              {p.caption && <figcaption className="text-sm text-muted" dir="auto">{p.caption}</figcaption>}
            </figure>
          ))}
        </div>
      ) : <p className="text-base text-muted"><T k="dev.decisions.nopicture" /></p>}
      {card && card.evidence.length > 0 && <ul className="list-disc ps-5 text-base">{card.evidence.map((e, n) => <li key={n} dir="auto">{e}</li>)}</ul>}
      {card?.risk && <p className="text-base"><b><T k="dev.decisions.risk" /></b> <span dir="auto">{card.risk}</span></p>}
      {card?.first && <First says={card.first} />}
      {card && card.questions.length > 0 && (
        <div className="grid gap-1.5 text-base">
          <p className="font-bold"><T k="dev.decisions.questions" /></p>
          <ul className="list-disc ps-5">{card.questions.map((q, n) => <li key={n} dir="auto">{q}</li>)}</ul>
        </div>
      )}
      {(card?.recommendation || card?.why) && <p className={`text-base ${card.claude ? "" : "text-good"}`}><b><T k={card.claude ? "dev.decisions.suggests" : "dev.decisions.recommendation"} /></b> <span dir="auto">{[card.recommendation, card.why].filter(Boolean).join(". ")}</span></p>}
      {card?.draft && (
        <details className="text-base">
          <summary className="cursor-pointer font-medium"><T k="dev.decisions.draft" /></summary>
          <p className="mt-1.5 select-all rounded-lg border border-line p-3" dir="auto">{card.draft}</p>
        </details>
      )}
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={i.title || `#${i.number}`}>
        {[...options, ""].map((o) => (
          <label key={o || "later"} className="cursor-pointer rounded-full border border-line px-3.5 py-1.5 font-medium has-[:checked]:border-link has-[:checked]:shadow-[inset_0_0_0_1px_var(--color-link)]">
            <input type="radio" className="me-1.5 accent-link" name={`c-${i.number}`} value={o} checked={(chosen?.choice ?? "") === o} onChange={() => put({ choice: o, note: may ? noteFor(i, o, fresh.note) : fresh.note })} />
            {o ? <span dir="auto">{label(o)}</span> : <span className="font-normal text-muted"><T k="dev.decisions.later" /></span>}
            {o && o === card?.recommendation && <span className={`ms-1.5 text-xs ${card.claude ? "text-muted" : "font-semibold text-good"}`}><T k={card.claude ? "dev.decisions.suggested" : "dev.decisions.recommended"} /></span>}
          </label>
        ))}
      </div>
      <textarea className="ph-no-capture w-full resize-y rounded-lg border border-line bg-transparent px-3 py-2 text-base" rows={2} dir="auto" maxLength={4000}
        aria-label={t("dev.decisions.note")} placeholder={t(tells ? "dev.cannot.note" : "dev.decisions.note")} value={c?.note ?? ""} onChange={(e) => set({ ...(c ?? fresh), note: e.target.value })} />
      {tells && i.author && <p className="text-sm text-muted"><T k="dev.submit.author" values={{ who: `\u2068@${i.author}\u2069` }} /></p>}
    </>
  );
}
type One = { i: Item; at: string; c: Choice | undefined; set: (c: Choice) => void };
const Pull = ({ n }: { n: number }) => <a className="text-link no-underline hover:underline" href={`${REPO}/pull/${n}`} target="_blank" rel="noopener noreferrer" dir="ltr">#{n}</a>;
function Card({ i, at, c, set }: One) {
  const { t } = useText();
  return (
    <section id={`pr-${i.number}`} className="grid scroll-mt-20 grid-cols-1 gap-3 rounded-xl border border-line bg-surface p-5">
      <header className="grid gap-1.5">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className={CHIP} dir="auto">{i.card?.kind || t(`dev.kind.${i.kind}`)}</span>
          <h2 className="min-w-0 flex-1 text-xl font-semibold" dir="auto"><Pull n={i.number} /> {i.title}</h2>
        </div>
        <Status i={i} />
        <Facts i={i} at={at} />
      </header>
      <Why i={i} />
      <Body i={i} c={c} set={set} />
    </section>
  );
}
/** One pull request in a few lines, which folds open to its card. The card is only made then, because there can be hundreds. */
function Row({ i, at, c, set, open, stay, undone }: One & { open: boolean; stay: () => void; undone: (a: NonNullable<Sent["answer"]>) => void }) {
  const { t } = useText(), may = !!useAccount()?.who?.may, [shown, setShown] = useState(open);
  useEffect(() => { if (open) setShown(true); }, [open]);
  return (
    <li id={`pr-${i.number}`} className="scroll-mt-20 border-b border-line py-3 last:border-0">
      <details open={shown} onToggle={(e) => { setShown(e.currentTarget.open); if (e.currentTarget.open) stay(); }}>
        <summary className="cursor-pointer text-base font-medium"><Pull n={i.number} /> <span dir="auto">{i.title}</span> <span className="text-sm font-normal text-muted">{t(`dev.kind.${i.kind}`)}</span></summary>
        {shown && <div className="grid grid-cols-1 gap-3 py-3 text-lg"><Why i={i} /><Body i={i} c={c} set={set} /></div>}
      </details>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1"><Status i={i} />{may && i.state === "train" && <UndoIt u={{ number: i.number, sha: i.head, what: "back" }} done={undone} />}</div>
      <Facts i={i} at={at} />
    </li>
  );
}
/** One that landed: whether the site has it yet, and whose word let it in. */
function Done({ m, at, live }: { m: Merged; at: string; live: boolean }) {
  const { t, language } = useText();
  return (
    <li className="grid gap-0.5 border-b border-line py-3 last:border-0">
      <p className="text-base font-medium"><Pull n={m.number} /> <span dir="auto">{m.title}</span></p>
      <Dot tone={live ? "good" : "go"}>{t(live ? "dev.landed.live" : "dev.tab.landed")} <span className="font-normal text-muted">{ago(language, m.at, at)}</span></Dot>
      <p className="text-sm text-muted">{m.author && <>{user(m.author)} · </>}<bdi>{m.how === "itself" ? t("dev.landed.itself") : m.by ? <T k={m.how === "go" ? "dev.landed.go" : "dev.landed.hand"} values={{ who: m.by }} /> : t("dev.landed.asked")}</bdi></p>
    </li>
  );
}
/** main's newest checks and how far the release is behind it. */
function Main({ q }: { q: Review["queue"] }) {
  const { t, count } = useText();
  return <p className="text-[15px] text-muted">{q.main ? <><span className={TONE[q.main.result]}>{MARK[q.main.result]}</span> {t(`dev.main.${q.main.result === "none" ? "wait" : q.main.result}`)} <a className={LINK} href={`${REPO}/commit/${q.main.sha}`} target="_blank" rel="noopener noreferrer" dir="ltr">{q.main.sha.slice(0, 7)}</a></> : t("dev.main.none")}{q.running && <> · {t("dev.main.running")}</>}{q.behind !== null && <> · {count("dev.behind", q.behind)}</>}</p>;
}

/** For this long after an answer, it says more than GitHub's own lists, which come a little later. */
const NEW = 90_000;
/** What became of every decision that was submitted here. `all` are the open pull requests, and `landed` those that landed. */
function Happened({ sent, all, landed, live, clock, saw, undone, close }: { sent: Sent[]; all: Item[]; landed: Merged[]; live: Now | null; clock: number; saw: (s: Sent) => void; undone: (s: Sent, a: Sent["answer"]) => void; close: () => void }) {
  const { t } = useText(), SMALL = "rounded-lg border border-line px-3 py-1.5 text-base font-medium text-link no-underline";
  return (
    <section role="status" className="grid gap-1 rounded-xl border border-line bg-surface p-5">
      <div className="flex items-center justify-between gap-3"><h2 className="text-2xl font-semibold">{t("dev.submit.done")}</h2>{sent.every((s) => s.answer) && <button type="button" className="px-2 py-1 text-base text-muted underline" onClick={close}>{t("walk.close")}</button>}</div>
      <ul>
        {sent.map((s) => {
          const n = s.said.number, a = s.answer, i = all.find((x) => x.number === n), m = landed.find((x) => x.number === n), recent = clock - s.at < NEW;
          const see = (href: string, k: Key = "dev.submit.see") => <a className={SMALL} href={href} target="_blank" rel="noopener noreferrer" onClick={() => saw(s)}>{t(k)}</a>, undo = (what: "back" | "open") => <UndoIt u={{ number: n, sha: s.said.sha, what }} done={(x) => { if ("ok" in x) undone(s, x); }} />;
          const [state, more, buttons]: [ReactNode, ReactNode?, ReactNode?] = !a ? [<Dot key="s" tone="go">{t("dev.submit.sending")}</Dot>]
            : m && (!("why" in a) || a.why === "still") ? [<Dot key="s" tone={landedLive(m, live) ? "good" : "go"}>{t(landedLive(m, live) ? "dev.landed.live" : "dev.tab.landed")}</Dot>]
            : "why" in a ? [a.why === "down" || a.why === "still" ? <Dot key="s" tone="unsure"><Because no={a} /></Dot> : <Dot key="s" tone="bad">{t("dev.submit.failed")} <Because no={a} /></Dot>, null, a.why === "still" ? <>{see(whereTo(s.said, a, i?.head))}{undo("back")}</> : a.why === "down" || a.why === "signin" ? null : see(whereTo(s.said, a, i?.head), a.why === "moved" ? "dev.submit.changed" : undefined)]
            : a.ok === "back" || a.ok === "open" ? [<Dot key="s" tone="off">{t(a.ok === "back" ? "dev.submit.taken" : "dev.submit.reopened")}</Dot>]
            : closedSince(a, live?.pulls[n]) ? [<Dot key="s" tone="off">{t("dev.submit.closed")}</Dot>, null, see(whereTo(s.said, { why: "closed" }))]
            // Later GitHub's own word counts, as when somebody pushed, or took it off the train.
            : !recent && i && i.state !== (a.ok === "closed" ? "" : a.ok) ? [<Status key="s" i={i} />]
            : a.ok === "train" ? [<Dot key="s" tone="go">{t("dev.submit.waiting")}</Dot>, t("dev.submit.usually"), undo("back")]
            : a.ok === "author" ? [<Dot key="s" tone="unsure">{t("dev.tab.author")}</Dot>, null, a.url && see(a.url)]
            : [<Dot key="s" tone="off">{t("dev.submit.closed")}</Dot>, null, <>{a.url && see(a.url)}{undo("open")}</>];
          return (
            <li key={n} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line py-3 first:border-0">
              <div className="grid min-w-60 flex-1 gap-0.5"><p className="text-base font-medium"><Name o={s} /></p>{state}{more && <p className="text-sm text-muted">{more}</p>}</div>
              {buttons && <div className="flex flex-wrap items-center gap-2">{buttons}</div>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
const landedLive = (m: Merged, live: Now | null) => !!m.commit && !!live?.waiting && !live.waiting.includes(m.commit);

export function ReviewQueue({ b }: { b: Review }) {
  const { t, count, language } = useText(), { live, down, again } = useLive(b), account = useAccount(), may = !!account?.who?.may && !!b.queue.tip;
  const [asking, setAsking] = useState<Decided[] | null>(null), [sent, setSent] = useState<Sent[]>([]), sending = sent.some((s) => !s.answer);
  const [choices, setChoices] = useState<Record<number, Choice>>({}), [who, setWho] = useState(""), [said, setSaid] = useState<"" | "copied" | "manual">(""), [text, setText] = useState("");
  const [picked, setPicked] = useState<Shown | "">("person"), [open, setOpen] = useState(0), [stay, setStay] = useState<Record<number, Tab>>({}), [how, setHow] = useState<"" | "itself" | "asked">(""), [clock, setClock] = useState(0);
  // What this browser kept. Read after the first paint, so the server's page and the browser's agree. Where storage is blocked, a new reading of the list keeps what is on the page.
  useEffect(() => { setChoices((all) => restore(b.items, { ...all, ...read(KEY, {}) })); setWho(String(read(WHO, ""))); }, [b.items]);
  // What another tab keeps or takes back is so in this one too, and never comes back from here.
  useEffect(() => {
    const other = (e: StorageEvent) => { if (e.key === KEY || e.key === null) setChoices(restore(b.items, read(KEY, {}))); };
    addEventListener("storage", other);
    return () => removeEventListener("storage", other);
  }, [b.items]);
  useEffect(() => { const tick = () => setClock(Date.now()), timer = setInterval(tick, 5000); tick(); return () => clearInterval(timer); }, [live]);

  useEffect(() => {
    if (!sending) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [sending]);

  const all = useMemo(() => b.items.filter((i) => !live?.pulls[i.number]?.landing && !live?.pulls[i.number]?.closed).map((i) => refreshed(i, live?.pulls[i.number])), [b.items, live]);
  // One that is being sent, or was a moment ago, shows under "What happened" and not as a question again.
  const items = useMemo(() => all.filter((i) => {
    const s = sent.find((x) => x.said.number === i.number), a = s?.answer;
    return !s || (!!a && ("why" in a || a.ok === "back" || a.ok === "open" || i.tab !== "person" || i.head !== s.said.head || clock - s.at >= NEW));
  }), [all, sent, clock]);
  const landed = useMemo(() => {
    const known = new Set(b.queue.merged.map((m) => m.number));
    return [...b.items.flatMap((i) => { const l = live?.pulls[i.number]?.landing; return l && !known.has(i.number) ? [{ number: i.number, title: i.title, author: i.author, ...l }] : []; }), ...b.queue.merged].sort((x, y) => y.at.localeCompare(x.at));
  }, [b, live]);
  // Somebody's answer brings a pull request to Needs a person, also when a new commit sends it elsewhere. One that they opened or answered stays where it is until they change the tab, so that it doesn't vanish from under their hands.
  const answered = (i: Item) => !!(choices[i.number]?.choice || choices[i.number]?.note), home = (i: Item): Tab => stay[i.number] ?? (answered(i) ? "person" : i.tab);
  // The open tab is in the address, as in #landed, and #pr-123 opens the tab where that pull request is, whoever is chosen under "Show".
  const show = (to: Shown | "", n = 0) => { setPicked(to); setOpen(n); setStay({}); };
  useEffect(() => {
    const go = () => { const h = location.hash.slice(1), n = +(/^pr-(\d+)$/.exec(h)?.[1] ?? 0); if (n) show("", n); else show(h === "all" || (TABS as readonly string[]).includes(h) ? h as Shown : "person"); };
    go();
    addEventListener("hashchange", go);
    return () => removeEventListener("hashchange", go);
  }, []);
  const target = items.find((i) => i.number === open), tab: Shown = picked || (target ? home(target) : "landed"), theirs = (i: Item) => i.assigned.some((a) => a.toLowerCase() === who), filter = who && target && !theirs(target) ? "" : who;
  useEffect(() => { if (open) document.getElementById(`pr-${open}`)?.scrollIntoView(); }, [open, tab]);

  const hold = (i: Item) => setStay((all) => (all[i.number] ? all : { ...all, [i.number]: home(i) }));
  const change = (i: Item, c: Choice) => { hold(i); setChoices((all) => { const next = { ...all, [i.number]: keptOf(c, b) }; keep(KEY, next); return next; }); };
  const saidIn = (list: Decided[], a: Answer) => list.find((o) => o.said.number === a.number)!.said;
  // One that is about an older card, or a main of long ago, has to be chosen again beside what is on the page now. Its note stays.
  const told = (a: Answer, list: Decided[]) => { const s = saidIn(list, a); if ("why" in a && a.why === "card") setChoices((all) => { if (!isSent(all[a.number], s)) return all; const next = { ...all, [a.number]: { ...all[a.number], card: "?" } }; keep(KEY, next); return next; }); };
  const undone = (a: NonNullable<Sent["answer"]>) => { if ("ok" in a && a.ok === "back") setChoices((all) => { if (!all[a.number]) return all; const next = { ...all, [a.number]: withoutGo(all[a.number]) }; keep(KEY, next); return next; }); };
  // Somebody who opened what was said since they chose has seen it, so it no longer stands in the way.
  const saw = (n: number, at: number) => setChoices((all) => { if (!all[n] || !at) return all; const next = { ...all, [n]: { ...all[n], read: new Date(at).toISOString() } }; keep(KEY, next); return next; });
  const forgetOne = <V,>(all: Record<number, V>, n: number) => Object.fromEntries(Object.entries(all).filter(([k]) => +k !== n)) as Record<number, V>;
  const sentOf = (i: Item): Decided => ({ i, said: saidOf(i, choices[i.number], b.at) });
  const send = async (list: Decided[], asked: number) => {
    const now = new Set(list.map((o) => o.said.number)), work = () => decide(asked, list.map((o) => o.said), (a, heard) => {
      setSent((old) => old.map((s) => (s.said.number === a.number ? { ...s, answer: a, at: Date.now(), heard } : s)));
      const s = saidIn(list, a);
      told(a, list);
      if ("ok" in a) { setChoices((all) => { if (!isSent(all[a.number], s)) return all; const next = forgetOne(all, a.number); keep(KEY, next); return next; }); setStay((all) => forgetOne(all, a.number)); }
    });
    setSent((old) => [...list.map((o) => ({ ...o, answer: null, at: 0, heard: 0 })), ...old.filter((s) => !now.has(s.said.number))]);
    setSaid(""); setText("");
    scrollTo({ top: 0 });
    await alone(work);
    again();
  };
  const shown = items.filter((i) => !filter || theirs(i)), decided = (i: Item) => answers(choices[i.number], i) && !!choices[i.number].choice;
  const inTab = (x: Tab) => shown.filter((i) => home(i) === x), mine = shown.filter((i) => home(i) === "person" || answered(i)), done = mine.filter(decided).length;
  const take = () => setChoices((all) => {
    const next = { ...all };
    for (const i of mine) if (i.card?.recommendation && i.group === "decide" && !(answers(next[i.number], i) && next[i.number].choice)) next[i.number] = { sha: shaOf(i), card: cardKeyOf(i), head: i.head, read: b.at, main: b.queue.tip ?? "", choice: i.card.recommendation, note: may ? noteFor(i, i.card.recommendation, next[i.number]?.note ?? "") : next[i.number]?.note ?? "" };
    keep(KEY, next);
    return next;
  });
  const copy = async () => {
    const json = JSON.stringify(copied(b, mine, choices, filter || null, new Date()), null, 2);
    setText(json);
    try { await navigator.clipboard.writeText(json); setSaid("copied"); } catch { setSaid("manual"); }
  };
  const forget = () => { try { localStorage.removeItem(KEY); } catch { /* storage is blocked */ } setChoices({}); setText(""); setSaid(""); };
  const people = [...new Set([...b.trusted, ...b.items.flatMap((i) => i.assigned.map((a) => a.toLowerCase()))])].sort();
  const at = live?.at ?? b.queue.at, since = clock ? new Date(Math.max(clock, Date.parse(at))).toISOString() : at;
  const extra = landed.length - b.queue.merged.length, counts: Record<Shown, number> = { person: inTab("person").length, auto: inTab("auto").length, author: inTab("author").length, landed: b.queue.mergedCount + extra, all: shown.length + b.queue.mergedCount + extra };
  const rows = (some: Item[]) => <ul>{some.map((i) => <Row key={i.number} i={i} at={at} c={choices[i.number]} set={(c) => change(i, c)} open={open === i.number} stay={() => hold(i)} undone={undone} />)}</ul>;
  const landedRows = (some: Merged[]) => <ul>{some.map((m) => <Done key={m.number} m={m} at={at} live={landedLive(m, live)} />)}</ul>;
  const nothing = <p className="rounded-xl border border-line bg-surface p-5 text-base">{t(tab === "person" ? "dev.decisions.none" : "dev.empty")}</p>;
  const box = "rounded-xl border border-line bg-surface px-5 py-2", itself = landed.filter((m) => m.how === "itself"), asked = landed.filter((m) => m.how !== "itself"), listed = how === "itself" ? itself : how === "asked" ? asked : landed;
  return (
    <div className="ph-no-capture grid grid-cols-1 gap-5">
      {sent.length > 0 && <Happened sent={sent} all={all} landed={landed} live={live} clock={clock} saw={(s) => saw(s.said.number, s.heard)} undone={(s, a) => { setSent((old) => old.map((x) => (x === s ? { ...x, answer: a, at: Date.now() } : x))); if (a) undone(a); again(); }} close={() => setSent([])} />}
      {asking && account?.who && <Confirm list={asking} me={account.who.login} close={() => setAsking(null)} saw={(d, at) => saw(d.number, at)} told={(a) => told(a, asking)} undone={undone} send={(list, asked) => void send(list, asked)} />}
      <nav aria-label={t("dev.queue")} className="flex flex-wrap gap-2">
        {([...TABS, "all"] as const).map((x) => <a key={x} href={`#${x}`} aria-current={x === tab} className={PILL} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); history.pushState(null, "", `#${x}`); show(x); }}>{t(`dev.tab.${x}`)} <b className="font-normal opacity-70">{number(language, counts[x])}</b></a>)}
      </nav>
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 text-[15px] text-muted">
        <p className="flex items-baseline gap-2"><span aria-hidden="true" className={`size-[9px] shrink-0 rounded-full ${live && !down ? "bg-good" : "bg-muted"}`} />{t(live && !down ? "dev.live" : "dev.live.old", { ago: `\u2068${ago(language, at, since)}\u2069` })}</p>
        <label className="flex flex-wrap items-center gap-2">
          <T k="dev.decisions.who" />
          <select className="rounded-lg border border-line bg-surface px-2 py-1 text-ink" value={filter} onChange={(e) => { setWho(e.target.value); setPicked(tab); setOpen(0); keep(WHO, e.target.value); }}>
            <option value="">{t("dev.decisions.everyone")}</option>
            {people.map((p) => <option key={p} value={p}>{t("dev.decisions.mine", { who: p })}</option>)}
          </select>
        </label>
      </div>
      {b.cut && <p className="text-base text-muted"><T k="dev.decisions.cut" /></p>}
      {(tab === "landed" || tab === "all") && <Main q={b.queue} />}
      {tab === "auto" && inTab("auto").length > 0 && <p className="text-base text-muted">{t("dev.auto")}</p>}
      {tab === "person" && (inTab("person").length ? inTab("person").map((i) => <Card key={i.number} i={i} at={at} c={choices[i.number]} set={(c) => change(i, c)} />) : nothing)}
      {(tab === "auto" || tab === "author") && (inTab(tab).length ? <div className={box}>{rows(inTab(tab))}</div> : nothing)}
      {tab === "landed" && (
        <>
          <div className="flex flex-wrap gap-2">
            {([["itself", itself], ["asked", asked]] as const).map(([x, some]) => <button key={x} type="button" aria-current={how === x} className={`${PILL} cursor-pointer`} onClick={() => setHow(how === x ? "" : x)}>{t(`dev.landed.${x}`)} <b className="font-normal opacity-70">{number(language, some.length)}</b></button>)}
          </div>
          {b.queue.mergedCount > b.queue.merged.length && <p className="text-sm text-muted">{t("dev.newest", { count: number(language, b.queue.merged.length) })}</p>}
          {listed.length ? <div className={box}>{landedRows(listed)}</div> : nothing}
        </>
      )}
      {tab === "all" && TABS.map((x) => (
        <section key={x} className="grid grid-cols-1 gap-3">
          <h2 className="text-2xl font-semibold">{t(`dev.tab.${x}`)} <span className="text-muted">{number(language, counts[x])}</span></h2>
          {counts[x] > 0 && <div className={box}>{x === "landed" ? landedRows(landed) : rows(inTab(x))}</div>}
        </section>
      ))}
      {said === "manual" && <textarea readOnly dir="ltr" className="h-64 w-full rounded-lg border border-line bg-surface p-3 font-mono text-sm" value={text} onFocus={(e) => e.target.select()} aria-label={t("dev.decisions.manual")} />}
      {mine.length > 0 && (tab === "person" || done > 0) && (
        <div className="fixed inset-x-0 bottom-0 z-10 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 border-t border-line bg-surface px-4 py-3 max-sm:py-2 text-base">
          <span className="text-muted max-sm:text-sm sm:min-w-36">{t("dev.decisions.decided", { done: number(language, done), all: number(language, mine.length) })}</span>
          {mine.some((i) => i.card?.recommendation && i.group === "decide") && <button type="button" className={`order-2 sm:order-none ${SECOND}`} onClick={take}><T k="dev.decisions.take" /></button>}
          {may && <button type="button" className={`order-3 sm:order-none ${MAIN}`} disabled={!done || sending} onClick={() => setAsking(mine.filter(decided).map(sentOf))}>{count("dev.submit", done)}</button>}
          {account?.on && !account.who && b.queue.tip && <SignIn className={`order-3 flex items-center gap-2 no-underline sm:order-none ${MAIN}`}><svg className="max-sm:hidden" width="20" height="20" viewBox="0 0 16 16" fill="currentColor" aria-hidden><path d={GITHUB} /></svg>{t("dev.submit.signin")}</SignIn>}
          <button type="button" className={`order-3 sm:order-none ${may || (account?.on && !account.who) ? "px-1 py-1 text-muted underline max-sm:text-sm sm:px-2" : MAIN}`} onClick={copy}><T k="dev.decisions.copy" /></button>
          {Object.keys(choices).length > 0 && <button type="button" className="px-2 py-1 text-muted underline max-sm:px-0 max-sm:text-sm" onClick={forget}><T k="dev.decisions.forget" /></button>}
          {said && <span role="status" className="order-4 w-full text-center text-sm">{t(said === "copied" ? "dev.decisions.copied" : "dev.decisions.manual")}</span>}
        </div>
      )}
    </div>
  );
}
