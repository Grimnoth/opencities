"use client";
import { type MouseEvent, useEffect, useMemo, useRef, useState } from "react";
import { SignIn, useAccount } from "@/components/account";
import { ago, LINK, MARK, number, TONE, user } from "@/components/dev";
import { Dot, Fresh, landedLive, Main, Pull, Spot, Status, useClock, useLive, useTrains } from "@/components/pulls";
import { distinctRules, kindsText, undoRule, useRules, type RulePlan, type RuleResult } from "@/components/rules";
import { Because, Confirm, decide, First, Ids, MAIN, Name, SECOND, UndoIt, type One as Decided, type Sent } from "@/components/submit";
import { Swipe } from "@/components/swipe";
import { T, useText } from "@/components/text";
import { Count, NotSent, NotUndone, Toast } from "@/components/toast";
import { alone, ask as request, undo } from "@/lib/ask";
import { REPO } from "@/lib/brand";
import { aged, doesOf, doneGo, goOf, isSent, saidOf, withoutGo, type Answer, type No, type Outcome, type Release } from "@/lib/decide";
import { answers, approvedBefore, barred, canRelease, cardKeyOf, clashes, backOf, copied, frontOf, glanceOf, keptOf, optionsOf, PLAIN, pointsOf, refreshed, restore, SECTIONS, shaOf, withPoint, type Choice, type Item, type Review } from "@/lib/decisions";
import { addressIn, type Key } from "@/lib/language";
import { GITHUB } from "@/lib/logos";
import { isGone, type Merged, type Tab, TABS } from "@/lib/queue";
import { FIXED, kindsBy, mayChoose, offers, offersRule, rulesTab, standsNow, type Changed, type Choice as RuleChoice, type RuleItem, type RulesNow } from "@/lib/rules";
import { againTab, placeOf, type Trains } from "@/lib/trains";

// The list of /dev/approvals-queue: what needs a person as short rows in five parts, each of which opens to its card, and everything else as rows that fold open to one. While the page is open, it asks /api/queue where each one stands now, and /api/trains which approvals no longer count.
// Everything a card says came from a comment on GitHub, so it is shown as plain text, never as Markdown or HTML, and in the language its agent wrote it in.
// The choices and notes stay in this browser's storage until the reader submits or forgets them. Somebody who is signed in and in "Who can merge" can submit them (submit.tsx), and everybody can copy them.
// The whole list is `ph-no-capture`, and analytics.ts doesn't start on this page at all.

const KEY = "opencities.decisions", WHO = "opencities.decisions.who", OLD = "opencities.decisions.answered";

function Holds({ items, b, me, since, again }: { items: Item[]; b: Review; me: string | null; since: string; again: () => void }) {
  const { t, language } = useText(), [busy, setBusy] = useState(0), [result, setResult] = useState<{ n: number; sha: string; out: Outcome } | null>(null);
  const held = items.filter((i) => i.state === "hold");
  async function lift(i: Item, approve: boolean) {
    if (!i.hold || busy) return;
    const choice = approve ? goOf(i) : "Go";
    if (!choice) return;
    const n = i.number, sha = i.head, decision = { number: n, head: sha, sha, read: b.at, main: b.queue.tip ?? "", card: cardKeyOf(i), choice, note: "" };
    const note = i.record?.event === i.hold.id ? i.record : null;
    const release: Release = { decision, approve, event: i.hold.id, record: note?.key ?? "", confirmed: false };
    const send = async (): Promise<Outcome> => {
      const r = await request({ release });
      if (r?.ok) return r.json();
      return { released: r?.status === 401 || !release.confirmed ? false : null, blocked: { why: r?.status === 401 ? "signin" : "look" } };
    };
    setBusy(n);
    setResult(null);
    try {
      const check = await send();
      if (check.blocked) return setResult({ n, sha, out: check });
      const action = t(approve ? "dev.hold.approve" : "dev.hold.release");
      const first = approve && i.card?.first ? `\n${t("dev.decisions.first")} ${i.card.first}` : "";
      const details = [note?.reason || t("dev.hold.none"), note?.owner && `${t("dev.hold.owner")} ${note.owner}`, note?.condition && `${t("dev.hold.when")} ${note.condition}`].filter(Boolean).join("\n");
      if (!window.confirm(`${action} #${n} · ${i.head}\n${i.title}\n${details}\n${approve ? decision.choice : ""}${first}\n${t("dev.hold.warn")}\n${t("dev.submit.public", { who: `@${me}` })}`)) return;
      release.confirmed = true;
      setResult({ n, sha, out: await alone(send) });
    } catch {
      setResult({ n, sha, out: { released: null } });
    } finally { setBusy(0); again(); }
  }
  const out = result?.out, a = out?.approval;
  return (
    <section className="rounded-xl border border-line bg-surface px-4 py-3 text-base">
      <h2 className="font-semibold">{t("dev.state.hold")} · {number(language, held.length)}{b.cut && "+"}</h2>
      {held.map((i) => {
        const h = i.hold, note = h && i.record?.event === h.id ? i.record : null;
        const can = canRelease(i, me, b.full);
        return <div key={i.number} className="mt-3 grid gap-1 border-t border-line pt-3">
          <p><Pull n={i.number} /> <bdi>{i.title}</bdi> · {h?.by ? user(h.by) : "?"} · {h ? <time dateTime={h.at} title={h.at}>{ago(language, h.at, since)}</time> : "?"} {h && Date.parse(since) - Date.parse(h.at) > 86_400_000 && <strong className="text-unsure">{t("dev.hold.old")}</strong>}</p>
          <p dir="auto">{note?.reason || t("dev.hold.none")}</p>
          {note?.owner && <p>{t("dev.hold.owner")} <bdi>{note.owner}</bdi></p>}
          {note?.condition && <p>{t("dev.hold.when")} <bdi>{note.condition}</bdi></p>}
          {i.cleared ? <div>{t("dev.hold.marked")} {can && <UndoIt u={{ number: i.number, sha: i.head, what: "back" }} done={again} />}</div>
            : !h ? <p>{t("dev.cannot.look")}</p> : can && <div className="flex flex-wrap gap-2">
              <button type="button" className={SECOND} disabled={!!busy} onClick={() => void lift(i, false)}>{t("dev.hold.release")}</button>
              {b.queue.tip && goOf(i) && !barred({ ...i, state: "reviewer" }, me, b.full) && <button type="button" className={SECOND} disabled={!!busy} onClick={() => void lift(i, true)}>{t("dev.hold.approve")}</button>}
            </div>}
        </div>;
      })}
      <p role="status">{busy ? `#${busy} · ${t("dev.submit.checking")}` : result && out && <>#{result.n} · {out.released === null ? t("dev.hold.unknown") : <>
        {out.released && t("dev.hold.done")} {out.blocked === "marked" ? t("dev.hold.marked") : out.blocked && <Because no={out.blocked} />}
        {a && ("why" in a ? <Because no={a} /> : t(a.ok === "train" ? "dev.toast.approved" : "dev.submit.taken"))}
        {a && (("ok" in a && a.ok === "train") || ("why" in a && a.why === "still")) && <UndoIt key={result.sha} u={{ number: a.number, sha: result.sha, what: "back" }} done={again} />}
      </>}</>}</p>
    </section>
  );
}
const CHIP = "rounded-md border border-line px-1.5 py-0.5 font-mono text-xs uppercase tracking-wide text-muted", PILL = "inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line px-3.5 text-base font-medium text-ink no-underline aria-[current=true]:border-ink aria-[current=true]:bg-ink aria-[current=true]:text-page";
const WORD: Record<(typeof PLAIN)[number], Key> = { "Go": "dev.decisions.choice.go", "Not yet": "dev.decisions.choice.notyet", "No": "dev.decisions.choice.no" };
const read = <V,>(key: string, or: V): V => { try { return JSON.parse(localStorage.getItem(key) ?? "null") ?? or; } catch { return or; } };
const keep = (key: string, value: unknown) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage is blocked */ } };
/** The tabs that the page shows. What lands by itself and what landed are under "All", and /dev/merge-queue has the rest. */
const SHOWN = ["person", "author", "all"] as const;
type Shown = (typeof SHOWN)[number];
type RulePick = { checked: boolean; mode: "known" | "kinds"; words: string };
/** What the box beside a Go needs. */
type Rulable = { now: RulesNow | null; rulesAllowed: boolean; rule: RulePick | undefined; setRule: (pick: RulePick) => void };
type RuleAction = { busy?: boolean; error?: string; done?: boolean };
const rulePickKey = (i: Pick<Item, "number" | "head">) => `${i.number}@${i.head}`;
const rulesChanged = (answer: Changed | null): answer is RulesNow => !!answer && "rules" in answer;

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
const ASKS = { card: "dev.decisions.why.card", approved: "dev.why.approved", started: "dev.here.started", ready: "dev.here.ready", answered: "dev.here.answered" } as const;
function Asks({ i, now }: { i: RuleItem; now: RulesNow | null }) {
  const text = useText(), { t } = text, a = i.ask;
  if (a && i.ruleAsk && now) return <>{i.ruleAsk === "kinds" ? t("dev.rules.reason", { kinds: kindsText(kindsBy(i, now), text) }) : t(`dev.rules.${i.ruleAsk}.reason`)}</>;
  return !a ? null : a.k === "changed" ? <T k="dev.train.changed" values={{ file: a.file }} /> : "who" in a ? <T k={ASKS[a.k]} values={{ who: a.who }} /> : <>{t(a.k === "kind" ? clashes(i) ? "dev.why.conflicts" : `dev.here.${i.kind}` : a.k === "slow" ? "dev.status.slow" : "dev.decisions.why.unsure")}</>;
}
function Why({ i, now }: { i: RuleItem; now: RulesNow | null }) {
  const { t } = useText();
  return i.ask && <p className="border-s-4 border-unsure ps-3 text-base"><b>{t("dev.here")}</b> <Asks i={i} now={now} /></p>;
}
// The plain choices are the site's own words, so they are translated, on a card too. A card's own choices are shown as its agent wrote them.
const Label = ({ o }: { o: string }) => (Object.hasOwn(WORD, o) ? <T k={WORD[o as keyof typeof WORD]} /> : <span dir="auto">{o}</span>);
/** Why a Go would be refused as things are now, said before anybody chooses one. */
const NoGo = ({ no }: { no: No }) => <><b className="font-semibold"><T k="dev.decisions.nogo" /></b> <Because no={no} /></>;
/** For whoever approved an earlier version: that they did, and what is new. */
const Before = ({ i, c }: { i: Item; c: Choice | undefined }) => { const old = approvedBefore(c, i); return old && <span className="block text-base [&+*]:mt-2"><T k="dev.decisions.before" links={{ a: `${REPO}/compare/${old}...${i.head}` }} /></span>; };

function RuleOffer({ i, chosen, now, allowed, pick, set }: { i: Item; chosen: Choice | undefined; now: RulesNow | null; allowed: boolean; pick: RulePick | undefined; set: (pick: RulePick) => void }) {
  const text = useText(), { t } = text, unsure = i.claude === "unsure";
  if (!now || doesOf(chosen?.choice ?? "") !== "go" || !offersRule(i, now, allowed)) return null;
  const kinds = offers(i, now) ?? [];
  const value = pick ?? { checked: false, mode: "known", words: "" }, kindWords = kindsText(kinds, text, true), known = unsure && (value.mode === "known" || !kinds.length), short = value.checked && known && value.words.trim().length < 10;
  return (
    <div className="grid gap-3 rounded-lg border border-line bg-page p-4 text-base">
      <label className="flex items-start gap-2 font-semibold"><input type="checkbox" className="mt-1 accent-link" checked={value.checked} onChange={(e) => set({ ...value, checked: e.target.checked })} /><span>{t(unsure ? "dev.rules.this" : "dev.rules.choose", { kinds: kindWords })}</span></label>
      {value.checked && !unsure && <p>{t("dev.rules.lands")}</p>}
      {value.checked && unsure && (
        <div className="grid gap-3">
          {kinds.length > 0 ? <label className="flex items-start gap-2"><input type="radio" className="mt-1 accent-link" name={`rule-${i.number}`} checked={value.mode === "known"} onChange={() => set({ ...value, mode: "known" })} /><span>{t("dev.rules.only")}</span></label> : <p>{t("dev.rules.only")}</p>}
          {known && <input type="text" dir="auto" maxLength={140} className="ph-no-capture w-full rounded-lg border border-line bg-transparent px-3 py-2" placeholder={t("dev.rules.placeholder")} value={value.words} onChange={(e) => set({ ...value, words: e.target.value })} />}
          {short && <p className={`text-sm ${value.words ? "text-bad" : "text-muted"}`}>{t("dev.rules.short")}</p>}
          {kinds.length > 0 && <label className="flex items-start gap-2"><input type="radio" className="mt-1 accent-link" name={`rule-${i.number}`} checked={value.mode === "kinds"} onChange={() => set({ ...value, mode: "kinds" })} /><span>{t("dev.rules.every", { kinds: kindWords })}</span></label>}
        </div>
      )}
    </div>
  );
}

/** Whether whoever is signed in made it. */
const useMine = (i: Item) => { const login = useAccount()?.who?.login; return !!login && login.toLowerCase() === i.author?.toLowerCase(); };
const toAuthor = (choice = "") => ["not yet", "no"].includes(doesOf(choice) ?? "");
/** The note that goes with a new choice. Not yet and No start with the card's own draft to the author, which goes again with a Go, unless somebody has changed it. */
const noteFor = (i: Item, choice: string, note: string) => (toAuthor(choice) ? (note.trim() ? note : i.card?.draft ?? "") : note === i.card?.draft ? "" : note);
/** What somebody has to answer first, with what the answer hangs on: the question on the front of a card, and all of them at the top of an open one. */
function Question({ i, all }: { i: Item; all?: boolean }) {
  const f = frontOf(i);
  return f && (
    <div className="grid gap-1.5">
      {f.asks && (all ? i.card!.questions : [f.asks]).map((q, n) => <p key={n} className="text-xl leading-snug font-semibold" dir="auto"><Ids says={q} />{!all && f.of > 1 && <span className="text-base font-normal text-muted" dir="ltr"> 1/{f.of}</span>}</p>)}
      {f.fact && <p className={f.asks ? "text-base" : "text-xl leading-snug font-semibold"} dir="auto"><Ids says={f.fact} /></p>}
    </div>
  );
}
/** What the card would do, in one word, for the front of it. */
function Suggests({ i }: { i: Item }) {
  const c = i.card;
  return c?.recommendation ? <span className="text-ink"><span className="font-normal text-muted"><T k={c.claude ? "dev.decisions.suggests" : "dev.decisions.recommendation"} /></span> <Label o={c.recommendation} /></span> : null;
}
/** Everything a decision needs: what the card says, its pictures, and the choices. `next` is called after a choice by hand that needs nothing more, and `brief` leaves out all but the choices. */
function Body({ i, c, set, now, rulesAllowed, rule, setRule, no, next, brief }: Rulable & { i: Item; c: Choice | undefined; set: (c: Choice) => void; no?: No | null; next?: () => void; brief?: boolean }) {
  const { t } = useText(), may = !!useAccount()?.who?.may, card = i.card, sha = shaOf(i), key = cardKeyOf(i), options = optionsOf(i), chosen = answers(c, i) ? c : undefined, view = `${sha} ${key}`, [saw, setSaw] = useState(view);
  const fresh: Choice = { sha, card: key, head: i.head, choice: chosen?.choice ?? "", note: c?.note ?? "" }, tells = may && toAuthor(chosen?.choice), byHand = useRef(false), note = c?.note ?? "", field = useRef<HTMLTextAreaElement>(null);
  // A choice is about what is on screen now. A note alone doesn't renew one that is about something older.
  const put = (more: Partial<Choice>) => { setSaw(view); set({ ...fresh, ...more }); };
  // The arrow keys choose too, on the way to another choice, so only a pointer goes on to the next one. Sending back stays for its note, and so does closing without one, and a Go beside which "Don't ask me again" appears.
  const mine = useMine(i), pick = (o: string) => {
    const does = doesOf(o), words = may ? noteFor(i, o, fresh.note) : fresh.note;
    put({ choice: o, note: words });
    if (byHand.current && ((does === "go" && !offersRule(i, now, rulesAllowed)) || (does === "no" && (!may || words.trim())))) next?.();
    // It can't be sent without one, so the field opens at once.
    else if (byHand.current && may && toAuthor(o) && !words.trim() && !mine) field.current?.focus();
  };
  return (
    <>
      {i.group === "stale" && card && <p className="rounded-lg border border-unsure p-3 text-base"><T k="dev.decisions.stale" values={{ card: `\u2066${card.sha.slice(0, 9)}\u2069`, head: `\u2066${i.head.slice(0, 9)}\u2069` }} /> <a className={LINK} href={`${REPO}/pull/${i.number}/files/${card.sha}..${i.head}`} target="_blank" rel="noopener noreferrer">{t("dev.submit.changed")}</a></p>}
      {((c?.choice && !chosen) || saw !== view) && <p role="status" className="rounded-lg border border-unsure p-3 text-base">{t(saw === view && c?.card === "old" ? "dev.cannot.old" : "dev.decisions.moved")}</p>}
      {!brief && <>
      {card?.claude && <p className="rounded-lg border border-line p-3 text-base text-muted"><T k="dev.decisions.claude" values={{ take: t("dev.decisions.take") }} /></p>}
      <Before i={i} c={c} />
      <Question i={i} all />
      {card ? <p dir="auto"><Ids says={card.summary} /></p> : <p className="text-base text-muted"><T k="dev.decisions.nocard" /></p>}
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
      {card && card.evidence.length > 0 && <ul className="list-disc ps-5 text-base">{card.evidence.map((e, n) => <li key={n} dir="auto"><Ids says={e} /></li>)}</ul>}
      {card?.risk && <p className="text-base"><b><T k="dev.decisions.risk" /></b> <span dir="auto"><Ids says={card.risk} /></span></p>}
      {card?.first && <First says={card.first} />}
      {(card?.recommendation || card?.why) && <p className={`text-base ${card.claude ? "" : "text-good"}`}><b><T k={card.claude ? "dev.decisions.suggests" : "dev.decisions.recommendation"} /></b> <span dir="auto">{[card.recommendation, card.why].filter(Boolean).join(". ")}</span></p>}
      {card?.draft && (
        <details className="text-base">
          <summary className="cursor-pointer font-medium"><T k="dev.decisions.draft" /></summary>
          <p className="mt-1.5 select-all rounded-lg border border-line p-3" dir="auto">{card.draft}</p>
        </details>
      )}
      </>}
      {no ? <p className="rounded-lg border border-unsure p-3 text-base"><NoGo no={no} /></p> : clashes(i) && <p className="rounded-lg border border-line p-3 text-base"><b><T k="dev.why.conflicts" />.</b> {t("dev.conflicts.go")}</p>}
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={i.title || `#${i.number}`} onPointerDown={() => { byHand.current = true; }} onKeyDown={() => { byHand.current = false; }}>
        {[...options, ""].map((o) => (
          <label key={o || "later"} className="flex min-h-11 cursor-pointer items-center rounded-full border border-line px-3.5 font-medium has-[:disabled]:cursor-default has-[:disabled]:opacity-45 has-[:checked]:border-link has-[:checked]:shadow-[inset_0_0_0_1px_var(--color-link)]">
            <input type="radio" className="me-1.5 accent-link" name={`c-${i.number}`} value={o} checked={(chosen?.choice ?? "") === o} disabled={may && !!no && doesOf(o) === "go"} onChange={() => pick(o)} />
            {o ? <Label o={o} /> : <span className="font-normal text-muted"><T k="dev.decisions.later" /></span>}
            {o && o === card?.recommendation && <span className={`ms-1.5 text-xs ${card.claude ? "text-muted" : "font-semibold text-good"}`}><T k={card.claude ? "dev.decisions.suggested" : "dev.decisions.recommended"} /></span>}
          </label>
        ))}
      </div>
      <RuleOffer i={i} chosen={chosen} now={now} allowed={rulesAllowed} pick={rule} set={setRule} />
      <textarea ref={field} className="ph-no-capture field-sizing-content max-h-[70dvh] min-h-20 w-full resize-y rounded-lg border border-line bg-transparent px-3 py-2 text-base" rows={Math.min(14, 2 + Math.floor(note.length / 60))} dir="auto" maxLength={4000}
        aria-label={t("dev.decisions.note")} placeholder={t(tells && !mine ? "dev.cannot.note" : "dev.decisions.note")} value={note} onChange={(e) => set({ ...(c ?? fresh), note: e.target.value })} />
      {toAuthor(chosen?.choice) && pointsOf(i).length > 0 && (
        <div className="grid gap-1.5 text-base">
          <p className="text-sm text-muted"><T k="dev.decisions.add" /></p>
          {pointsOf(i).map((p) => { const has = note.includes(p); return <button key={p} type="button" aria-pressed={has} className="flex min-h-11 items-center gap-2.5 rounded-lg border border-line px-3 py-2 text-start aria-pressed:border-link" onClick={() => set({ ...(c ?? fresh), note: withPoint(note, p) })}><span aria-hidden="true" className="w-4 shrink-0 text-center font-semibold text-link">{has ? "✓" : "+"}</span><span dir="auto">{p}</span></button>; })}
        </div>
      )}
      {tells && i.author && <p className="text-sm text-muted"><T k="dev.submit.author" values={{ who: `\u2068@${i.author}\u2069` }} /></p>}
    </>
  );
}
/** What a card says, large, where there is no picture to show. */
function Says({ i }: { i: Item }) {
  const { t } = useText(), card = i.card;
  return <><span className={`justify-self-start ${CHIP}`} dir="auto">{card?.kind || t(`dev.kind.${i.kind}`)}</span><p dir="auto">{card ? <Ids says={card.summary} /> : t("dev.decisions.nocard")}</p>{card?.risk && <p className="text-lg"><b>{t("dev.decisions.risk")}</b> <span dir="auto"><Ids says={card.risk} /></span></p>}</>;
}
type One = Rulable & { i: RuleItem; at: string; c: Choice | undefined; set: (c: Choice) => void; writes: boolean };
const VOICE = { pass: "good", unsure: "unsure", fail: "bad", reading: "go", none: "off", unread: "off" } as const;
/** What is in question or what changes, or else why a person is asked. */
const Line = ({ i, now }: { i: RuleItem; now: RulesNow | null }) => { const says = i.section === "answered" || i.section === "again" ? "" : glanceOf(i); return says ? <span dir="auto">{says}</span> : <Asks i={i} now={now} />; };
const Voice = ({ i }: { i: Item }) => { const { t } = useText(); return <span className="text-ink"><Spot tone={VOICE[i.claude]} /> {t("dev.claude")} {t(`dev.claude.${i.claude}`)}</span>; };
/** Whom it is assigned to, where only the front of a card shows, so that nobody approves over somebody without knowing. */
const Held = ({ i, me }: { i: Item; me: string | null }) => { const { t } = useText(), owners = i.owners ?? []; return owners.length > 0 && !owners.some((o) => o.toLowerCase() === me?.toLowerCase()) && <span>{t("dev.assigned")} <span dir="ltr">{owners.join(", ")}</span></span>; };
const Chosen = ({ o }: { o: string }) => <span className="max-w-full truncate rounded-full border border-link px-2.5 font-medium text-link"><Label o={o} /></span>;
/** One that needs a person: a short row with its picture, who made it, what Claude says and one reason, which opens to its card. */
function Card({ i, at, open, turn, next, no, me, ...body }: One & { open: boolean; turn: () => void; next: () => void; no: No | null; me: string | null }) {
  const { t } = useText(), picture = i.pictures[0], chosen = answers(body.c, i) && body.c.choice;
  return (
    <li id={`pr-${i.number}`} className="scroll-mt-20 border-b border-line last:border-0">
      <h3 className="m-0 font-normal">
        <button type="button" aria-expanded={open} onClick={turn} className="flex min-h-11 w-full cursor-pointer items-start gap-3 py-3 text-start">
          {picture ? <img src={picture.url} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-12 w-16 shrink-0 rounded-md border border-line object-cover lg:h-24 lg:w-36" /> : <span aria-hidden="true" className="h-12 w-16 shrink-0 rounded-md bg-line/50 lg:h-24 lg:w-36" />}
          <span className="grid min-w-0 flex-1 gap-0.5">
            <span className={`text-base font-medium ${open ? "" : "line-clamp-2"}`}><span className="text-muted" dir="ltr">#{i.number}</span> <span dir="auto">{i.title || t(`dev.kind.${i.kind}`)}</span></span>
            <span className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-sm text-muted">{chosen && <Chosen o={chosen} />}{i.author && <span dir="ltr">{i.author}</span>}<Voice i={i} />{!open && no?.why !== "assigned" && <Held i={i} me={me} />}</span>
            {!open && <span className="truncate text-sm">{no ? <span className="text-ink"><Spot tone="unsure" /> <NoGo no={no} /></span> : <Line i={i} now={body.now} />}</span>}
          </span>
          <span aria-hidden="true" className={`mt-1 shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`}>▾</span>
        </button>
      </h3>
      {open && (
        <div className="grid grid-cols-1 gap-3 pt-1 pb-6">
          <div className="grid gap-1.5">
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1"><span className={CHIP} dir="auto">{i.card?.kind || t(`dev.kind.${i.kind}`)}</span><a className={`inline-flex items-center text-base max-sm:min-h-11 ${LINK}`} href={`${REPO}/pull/${i.number}`} target="_blank" rel="noopener noreferrer">{t("dev.submit.see")}</a></p>
            <Status i={i} />
            <Facts i={i} at={at} />
          </div>
          <Why i={i} now={body.now} />
          <Body i={i} {...body} no={no} next={next} />
        </div>
      )}
    </li>
  );
}
/** One pull request in a few lines, which folds open to its card. The card is only made then, because there can be hundreds. */
function Row({ i, at, c, set, now, writes, rulesAllowed, rule, setRule, open, stay, undone, automatic, action, first, no }: One & { /** Why nobody can approve it yet. */ no: No | null; open: boolean; stay: () => void; undone: (a: NonNullable<Sent["answer"]>) => void; automatic: boolean; action: RuleAction | undefined; first: () => void }) {
  const text = useText(), { t } = text, may = !!useAccount()?.who?.may, [shown, setShown] = useState(open);
  useEffect(() => { if (open) setShown(true); }, [open]);
  return (
    <li id={`pr-${i.number}`} className="scroll-mt-20 border-b border-line py-3 last:border-0">
      <details open={shown} onToggle={(e) => { setShown(e.currentTarget.open); if (e.currentTarget.open) stay(); }}>
        <summary className="cursor-pointer text-base font-medium"><Pull n={i.number} /> <span dir="auto">{i.title}</span> <span className="text-sm font-normal text-muted">{t(`dev.kind.${i.kind}`)}</span></summary>
        {shown && <div className="grid grid-cols-1 gap-3 py-3 text-lg"><Why i={i} now={now} /><Body i={i} c={c} set={set} now={now} rulesAllowed={rulesAllowed} rule={rule} setRule={setRule} no={no} /></div>}
      </details>
      {no && <p className="text-base"><Spot tone="unsure" /> <NoGo no={no} /></p>}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1"><Status i={i} />{may && i.state === "train" && <UndoIt u={{ number: i.number, sha: i.head, what: "back" }} done={undone} />}</div>
      {automatic && now && <p className="text-sm text-muted">{kindsText(kindsBy(i, now), text)}</p>}
      {automatic && now && writes && i.state !== "train" && <button type="button" disabled={action?.busy} onClick={first} className="mt-2 min-h-10 w-fit rounded-lg border border-line px-4 font-semibold text-link disabled:opacity-50">{t("dev.rules.first")}</button>}
      {action?.error && <p role="alert" className="mt-1 text-sm text-bad">{action.error}</p>}
      <Facts i={i} at={at} />
    </li>
  );
}
/** One that landed: whether the site has it yet, and whose word let it in. */
function Done({ m, at, live, now, writes, action, next }: { m: Merged; at: string; live: boolean; now: RulesNow | null; writes: boolean; action: RuleAction | undefined; next: (kinds: RuleChoice[]) => void }) {
  const text = useText(), { t, language } = text, kinds = now && m.how === "itself" ? kindsBy(m, now) : [], show = kinds.length > 0 && !kinds.some((k) => (FIXED as readonly string[]).includes(k)), active = show ? kinds.filter((k): k is RuleChoice => (k in now!.rules.kinds) && standsNow(k as RuleChoice, now!).on) : [];
  return (
    <li className="grid gap-0.5 border-b border-line py-3 last:border-0">
      <p className="text-base font-medium"><Pull n={m.number} /> <span dir="auto">{m.title}</span></p>
      <Dot tone={live ? "good" : "go"}>{t(live ? "dev.landed.live" : "dev.tab.landed")} <span className="font-normal text-muted">{ago(language, m.at, at)}</span></Dot>
      <p className="text-sm text-muted">{m.author && <>{user(m.author)} · </>}<bdi>{m.how === "itself" ? t("dev.landed.itself") : m.by ? <T k={m.how === "go" ? "dev.landed.go" : "dev.landed.hand"} values={{ who: m.by }} /> : t("dev.landed.asked")}</bdi></p>
      {show && <p className="text-sm text-muted">{kindsText(kinds, text)}</p>}
      {show && writes && active.length > 0 && <button type="button" disabled={action?.busy} onClick={() => next(active)} className="mt-2 min-h-10 w-fit rounded-lg border border-line px-4 font-semibold text-link disabled:opacity-50">{t("dev.rules.next")}</button>}
      {show && action?.done && active.length === 0 && <p role="status" className="mt-1 text-sm text-muted">{t("dev.rules.undone")}</p>}
      {action?.error && <p role="alert" className="mt-1 text-sm text-bad">{action.error}</p>}
    </li>
  );
}
/** For this long after an answer, it says more than GitHub's own lists, which come a little later. */
const NEW = 90_000;

export function ReviewQueue({ b, first }: { b: Review; first: Trains | null }) {
  const { t, count, language } = useText(), { live, down, again } = useLive(b.queue.at, b.queue.at < b.at ? b.queue.at : b.at), { trains } = useTrains(first), account = useAccount(), { now: rulesNow, off: rulesOff, set: setRule } = useRules(), may = !!account?.who?.may && !!b.queue.tip;
  const [asking, setAsking] = useState<Decided[] | null>(null), [sent, setSent] = useState<Sent[]>([]);
  const [stored, setChoices] = useState<Record<number, Choice>>({}), [who, setWho] = useState(""), [old, setOld] = useState(false), [said, setSaid] = useState<"" | "copied" | "manual">(""), [text, setText] = useState("");
  const [picked, setPicked] = useState<Shown | "">("person"), [open, setOpen] = useState(0), [stay, setStay] = useState<Record<number, Tab>>({}), [toast, setToast] = useState<{ pulls: number[]; rules: string[]; undoing?: boolean } | null>(null);
  const at = live?.at ?? b.queue.at, since = useClock(at), clock = Date.parse(since);
  const [rulePicks, setRulePicks] = useState<Record<string, RulePick>>({}), [ruleSent, setRuleSent] = useState<RuleResult[]>([]), [ruleActions, setRuleActions] = useState<Record<string, RuleAction>>({}), alive = useRef(true);
  const sending = sent.some((s) => !s.answer) || ruleSent.some((r) => !r.answer);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  // What this browser kept. Read after the first paint, so the server's page and the browser's agree. Where storage is blocked, a new reading of the list keeps what is on the page.
  useEffect(() => { setChoices((all) => aged(restore(b.items, { ...all, ...read(KEY, {}) }), b.at)); setWho(String(read(WHO, ""))); setOld(read<unknown>(OLD, false) === true); }, [b.items]);
  // A computer gets the stack above the list. Only after what this browser kept is read, or the first card could be one that is answered already.
  useEffect(() => { const big = matchMedia("(min-width: 64rem)"), is = () => setWide(big.matches); is(); big.addEventListener("change", is); return () => big.removeEventListener("change", is); }, []);
  // What another tab keeps or takes back is so in this one too, and never comes back from here.
  useEffect(() => {
    const other = (e: StorageEvent) => { if (e.key === KEY || e.key === null) setChoices(aged(restore(b.items, read(KEY, {})), b.at)); };
    addEventListener("storage", other);
    return () => removeEventListener("storage", other);
  }, [b.items]);

  const undoing = !!toast?.undoing;
  useEffect(() => {
    if (!sending && !undoing) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [sending, undoing]);

  const all = useMemo(() => b.items.filter((i) => !isGone(live, i.number, b.queue.at)).map((i) => againTab(rulesTab(refreshed(i, live?.pulls[i.number]), rulesNow, Date.parse(live?.at ?? b.queue.at)), trains, b.queue.at)), [b.items, b.queue.at, live, rulesNow, trains]);
  // A Go for a commit that is cleared already is done, so it neither brings that pull request back to Needs a person nor is sent again. It stays kept, because the list can be minutes old: once the pull request needs a person again, its Go is back.
  const choices = useMemo(() => Object.fromEntries(Object.entries(stored).filter(([n]) => { const i = all.find((x) => x.number === +n); return !i || !doneGo(stored[+n], i); })) as Record<number, Choice>, [stored, all]);
  // One that is being sent, or was a moment ago, is in the merge queue and not a question again.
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
  // The open tab is in the address, as in #author, and #pr-123 opens the tab where that pull request is, whoever is chosen under "Show".
  // #swipe opens them one at a time, and going back closes that.
  const [swiping, setSwiping] = useState(false), [wide, setWide] = useState(false), [more, setMore] = useState(false), show = (to: Shown | "", n = 0) => { setPicked(to); setOpen(n); setStay({}); };
  useEffect(() => {
    const go = () => { const h = location.hash.slice(1); setSwiping(h === "swipe"); const n = +(/^pr-(\d+)$/.exec(h)?.[1] ?? 0); if (n) show("", n); else if (h === "landed") location.replace(addressIn(language, "/dev/merge-queue")); else show(h === "auto" ? "all" : (SHOWN as readonly string[]).includes(h) ? h as Shown : "person"); };
    // A phone starts with them one at a time, while there is one to answer. Any other address, and closing it, shows the list.
    const kept = restore(b.items, read(KEY, {}));
    if (!location.hash && matchMedia("(max-width: 40rem)").matches && b.items.some((i) => i.tab === "person" && i.section !== "answered" && !barred(i, null, b.full) && !(answers(kept[i.number], i) && kept[i.number].choice))) history.replaceState(null, "", "#swipe");
    go();
    addEventListener("hashchange", go);
    return () => removeEventListener("hashchange", go);
  }, []);
  const target = items.find((i) => i.number === open), homeOf = (i: Item): Shown => { const x = home(i); return x === "person" || x === "author" ? x : "all"; }, tab: Shown = picked || (target ? homeOf(target) : "all"), theirs = (i: Item) => i.assigned.some((a) => a.toLowerCase() === who), filter = who && target && !theirs(target) ? "" : who;
  // The card above it closes when another one opens, so the page goes to where that one is now. One that opens in full view stays put.
  useEffect(() => {
    const row = open ? document.getElementById(`pr-${open}`) : null, top = row?.getBoundingClientRect().top ?? 0;
    if (row && (top < 80 || top > innerHeight / 2)) row.scrollIntoView();
  }, [open, tab]);

  const hold = (i: Item) => setStay((all) => (all[i.number] ? all : { ...all, [i.number]: home(i) }));
  const change = (i: Item, c: Choice) => {
    hold(i);
    if (doesOf(c.choice) !== "go") setRulePicks((all) => { const next = { ...all }; delete next[rulePickKey(i)]; return next; });
    setChoices((all) => { const next = { ...all, [i.number]: keptOf(c, b) }; keep(KEY, next); return next; });
  };
  const saidIn = (list: Decided[], a: Answer) => list.find((o) => o.said.number === a.number)!.said;
  // One that is about an older card, or a main of long ago, has to be chosen again beside what is on the page now. Its note stays.
  const told = (a: Answer, list: Decided[]) => { const s = saidIn(list, a); if ("why" in a && (a.why === "card" || a.why === "old")) setChoices((all) => { if (!isSent(all[a.number], s)) return all; const next = { ...all, [a.number]: { ...all[a.number], card: a.why === "old" ? "old" : "?" } }; keep(KEY, next); return next; }); };
  const undone = (a: NonNullable<Sent["answer"]>) => { if ("ok" in a && a.ok === "back") setChoices((all) => { if (!all[a.number]) return all; const next = { ...all, [a.number]: withoutGo(all[a.number]) }; keep(KEY, next); return next; }); };
  // Somebody who opened what was said since they chose has seen it, so it no longer stands in the way.
  const saw = (n: number, at: number) => setChoices((all) => { if (!all[n] || !at) return all; const next = { ...all, [n]: { ...all[n], read: new Date(at).toISOString() } }; keep(KEY, next); return next; });
  const forgetOne = <V,>(all: Record<number, V>, n: number) => Object.fromEntries(Object.entries(all).filter(([k]) => +k !== n)) as Record<number, V>;
  const plansFor = (i: Item): RulePlan[] => {
    const pick = rulePicks[rulePickKey(i)];
    if (!rulesNow || !pick?.checked) return [];
    const offered = offers(i, rulesNow) ?? [];
    if (i.claude === "unsure" && (pick.mode === "known" || !offered.length)) {
      const words = pick.words.replace(/\s+/g, " ").trim();
      return words.length >= 10 ? [{ source: i.number, change: { known: i.number, words } }] : [];
    }
    return offered.map((kind) => ({ source: i.number, change: { kind, on: true } }));
  };
  const sentOf = (i: RuleItem): Decided => ({ i, said: saidOf(i, choices[i.number], b.at), rules: plansFor(i) });
  const send = async (list: Decided[], asked: number) => {
    const numbers = new Set(list.map((o) => o.said.number)), answersNow = new Map<number, Answer>(), work = async () => {
      await decide(asked, list.map((o) => o.said), (a, heard) => {
        answersNow.set(a.number, a);
        if (!alive.current) return;
        setSent((old) => old.map((s) => (s.said.number === a.number ? { ...s, answer: a, at: Date.now(), heard } : s)));
        const s = saidIn(list, a);
        told(a, list);
        if ("ok" in a) {
          setChoices((all) => { if (!isSent(all[a.number], s)) return all; const next = forgetOne(all, a.number); keep(KEY, next); return next; });
          setStay((all) => forgetOne(all, a.number));
          setRulePicks((all) => { const next = { ...all }; delete next[rulePickKey(list.find((o) => o.said.number === a.number)!.i)]; return next; });
        }
      }, { wrote: (n) => { if (alive.current) setSent((old) => old.map((s) => (s.said.number === n ? { ...s, wrote: true } : s))); } });
      const works = distinctRules(list.flatMap((o) => o.rules)).filter((rule) => rule.sources.some((n) => { const answer = answersNow.get(n); return !!answer && "ok" in answer && answer.ok === "train"; }));
      for (const rule of works) {
        if (!alive.current) return;
        setRuleSent((old) => [...old.filter((r) => r.key !== rule.key), { ...rule, answer: null }]);
        const answer = await setRule(rule.change);
        if (alive.current) setRuleSent((old) => old.map((r) => r.key === rule.key ? { ...r, answer } : r));
      }
    };
    setSent((old) => [...list.map((o) => ({ ...o, answer: null, at: 0, heard: 0 })), ...old.filter((s) => !numbers.has(s.said.number))]);
    setSaid(""); setText("");
    setToast({ pulls: [...numbers], rules: distinctRules(list.flatMap((o) => o.rules)).map((r) => r.key) });
    // Another tab that never ends its own Submit would keep this one waiting for good. Nothing was sent then.
    await alone(work).catch(() => { if (alive.current) setSent((old) => old.map((s) => (numbers.has(s.said.number) && !s.answer ? { ...s, answer: { number: s.said.number, why: "down" }, at: Date.now() } : s))); });
    again();
  };
  const shown = items.filter((i) => !filter || theirs(i)), decided = (i: Item) => answers(choices[i.number], i) && !!choices[i.number].choice;
  const inTab = (x: Tab) => shown.filter((i) => home(i) === x);
  // What can't be approved yet is nobody's turn here, so it waits under All, with the reason, until it can. One that is open, or has an answer to what is on the page now, stays.
  const kept = (i: Item) => answers(choices[i.number], i) && !!(choices[i.number].choice || choices[i.number].note), me = may ? account!.who!.login : null, no = (i: Item) => barred(i, me, b.full), waiting = (i: Item) => !!no(i) && !kept(i) && i.number !== open;
  // Those that a maintainer has answered wait for their author, so they stay out of the list until somebody asks for them. One that is open, or was answered here later than that, shows anyway.
  const waits = inTab("person").filter((i) => i.section === "answered"), later = (i: Item) => answered(i) && (choices[i.number].read ?? "") > (i.spoke?.at ?? ""), aside = (i: Item) => !old && waits.includes(i) && !later(i) && !stay[i.number] && i.number !== open;
  const persons = inTab("person").filter((i) => !aside(i) && !waiting(i)), mine = shown.filter((i) => !waiting(i) && !aside(i) && (home(i) === "person" || answered(i))), done = mine.filter(decided).length;
  const taken = (i: Item) => !!i.card?.recommendation && i.group === "decide" && !(doesOf(i.card.recommendation) === "go" && no(i));
  // What Submit can send now. The others still need a note to the author, or something that a Go can't get past.
  const sends = (i: Item) => { const does = doesOf(choices[i.number].choice); return does === "go" ? !no(i) : !toAuthor(choices[i.number].choice) || !!choices[i.number].note.trim() || i.author?.toLowerCase() === me?.toLowerCase(); }, stuck = may ? mine.filter((i) => decided(i) && !sends(i)) : [], ready = done - stuck.length;
  const parts = SECTIONS.map((x) => ({ x, some: persons.filter((i) => i.section === x)})).filter((p) => p.some.length), order = parts.flatMap((p) => p.some);
  const turn = (i: Item) => { hold(i); setPicked(tab); setOpen(open === i.number ? 0 : i.number); };
  // After a choice: the next one that still waits for one. Those that a maintainer has answered wait for their author, so the way doesn't lead into them.
  const next = (i: Item) => { setPicked(tab); setOpen(order.slice(order.indexOf(i) + 1).find((n) => !decided(n) && (n.section !== "answered" || i.section === "answered"))?.number ?? 0); };
  // To swipe through: those that nobody has answered.
  const deck = order.filter((i) => i.section !== "answered"), left = deck.filter((i) => !decided(i)).length;
  // Through history.pushState, because Next.js doesn't notice a plain link to #swipe: the next refresh would drop it from the address, and Back would leave the page.
  const swipe = (e: MouseEvent) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); history.pushState(null, "", "#swipe"); setSwiping(true); };
  const stop = () => { if (location.hash === "#swipe") history.replaceState(null, "", "#person"); setSwiping(false); };
  const mark = (i: Item, choice: string) => change(i, { sha: shaOf(i), card: cardKeyOf(i), head: i.head, choice, note: may ? noteFor(i, choice, choices[i.number]?.note ?? "") : choices[i.number]?.note ?? "" });
  const back = (n: number, before: Choice | undefined) => {
    setRulePicks((all) => Object.fromEntries(Object.entries(all).filter(([k]) => !k.startsWith(`${n}@`))));
    setChoices((all) => { const next = before ? { ...all, [n]: before } : forgetOne(all, n); keep(KEY, next); return next; });
  };
  const ask = () => setAsking(mine.filter((i) => decided(i) && sends(i)).map(sentOf));
  const take = () => setChoices((all) => {
    const next = { ...all };
    for (const i of mine) if (i.card?.recommendation && taken(i) && !(answers(next[i.number], i) && next[i.number].choice)) next[i.number] = { sha: shaOf(i), card: cardKeyOf(i), head: i.head, read: b.at, main: b.queue.tip ?? "", choice: i.card.recommendation, note: may ? noteFor(i, i.card.recommendation, next[i.number]?.note ?? "") : next[i.number]?.note ?? "" };
    keep(KEY, next);
    return next;
  });
  const copy = async () => {
    const json = JSON.stringify(copied(b, mine, choices, filter || null, new Date()), null, 2);
    setText(json);
    try { await navigator.clipboard.writeText(json); setSaid("copied"); setTimeout(() => setSaid((now) => (now === "copied" ? "" : now)), 6000); } catch { setSaid("manual"); }
  };
  const forget = () => { try { localStorage.removeItem(KEY); } catch { /* storage is blocked */ } setChoices({}); setRulePicks({}); setText(""); setSaid(""); };
  const main = may ? "submit" : account?.on && !account.who && b.queue.tip ? "signin" : "copy";
  const people = [...new Set([...b.trusted, ...b.items.flatMap((i) => i.assigned.map((a) => a.toLowerCase()))])].sort();
  const extra = landed.length - b.queue.merged.length, counts: Record<Tab | "all", number> = { person: persons.length, auto: inTab("auto").length, author: inTab("author").length, landed: b.queue.mergedCount + extra, all: shown.length + b.queue.mergedCount + extra };
  const runRules = async (key: string, changes: Parameters<typeof setRule>[0][]) => {
    setRuleActions((all) => ({ ...all, [key]: { busy: true } }));
    let failed = false, refused: Changed | null = null;
    for (const change of changes) { const answer = await setRule(change); if (!rulesChanged(answer)) { failed = true; refused = answer; break; } }
    if (!alive.current) return false;
    setRuleActions((all) => ({ ...all, [key]: failed ? { error: refused && "why" in refused && refused.why === "role" ? t("dev.cannot.role") : t("dev.rules.failed") } : { done: true } }));
    return !failed;
  };
  const undoRuleResult = async (rule: RuleResult) => {
    setRuleSent((all) => all.map((r) => r.key === rule.key ? { ...r, busy: true, error: "" } : r));
    const answer = await setRule(undoRule(rule.change));
    if (!alive.current) return;
    setRuleSent((all) => all.map((r) => r.key !== rule.key ? r : rulesChanged(answer) ? { ...r, busy: false, undone: true } : { ...r, busy: false, error: answer && "why" in answer && answer.why === "role" ? t("dev.cannot.role") : t("dev.rules.failed") }));
  };
  // Everything that this Submit did and that can still be taken back: a Go, a closed one, and what it saved as a rule. A note that went to an author stays.
  const undos = (o: { pulls: number[]; rules: string[] }) => ({ pulls: sent.filter((s) => o.pulls.includes(s.said.number) && !!s.answer && "ok" in s.answer && (s.answer.ok === "train" || s.answer.ok === "closed")), rules: ruleSent.filter((r) => o.rules.includes(r.key) && !r.undone && rulesChanged(r.answer)) });
  /** What became of an Undo. When it fails, what was sent still stands, so its answer stays too. */
  const undoneOne = (s: Sent, a: Answer) => {
    setSent((old) => old.map((x) => (x.said.number !== s.said.number ? x : "why" in a ? { ...x, stuck: a } : { ...x, answer: a, stuck: undefined, at: Date.now() })));
    undone(a);
  };
  const undoAll = async (o: { pulls: number[]; rules: string[] }) => {
    setToast({ ...o, undoing: true });
    const { pulls, rules } = undos(o);
    for (const s of pulls) {
      // It goes on to the end when somebody leaves for another page, because half an Undo is worse than none.
      const a = await undo({ number: s.said.number, sha: s.said.sha, what: s.answer && "ok" in s.answer && s.answer.ok === "closed" ? "open" : "back" });
      if (alive.current) undoneOne(s, a);
    }
    for (const r of rules) await undoRuleResult(r);
    if (!alive.current) return;
    setToast(o);
    again();
  };
  // Those that GitHub or our own server refused stay on the page until somebody does something about them or closes the box. One that has landed since has nothing left to say.
  const refused = sent.filter((s) => !!s.answer && "why" in s.answer && !landed.some((m) => m.number === s.said.number)), badRules = ruleSent.filter((r) => !!r.answer && !rulesChanged(r.answer));
  const unmade = sent.filter((s) => s.stuck && !landed.some((m) => m.number === s.said.number)), stuckRules = ruleSent.filter((r) => r.error && !r.undone);
  const unsure = (s: Sent) => !!s.answer && "why" in s.answer && s.answer.why === "still";
  const retry = (s: Sent) => { const i = all.find((x) => x.number === s.said.number); if (i && answers(choices[i.number], i)) setAsking([sentOf(i)]); };
  const laneOf = (s: Sent) => { const i = b.items.find((x) => x.number === s.said.number); return i ? placeOf({ ...i, cleared: { who: "", at: "~" } }, null)?.lane ?? null : null; };
  const writes = mayChoose(account?.who, rulesNow, false), rulesAllowed = mayChoose(account?.who, rulesNow) && !!account?.who?.may;
  const oneProps = (i: RuleItem) => ({ i, at, c: choices[i.number], set: (c: Choice) => change(i, c), now: rulesNow, writes, rulesAllowed, rule: rulePicks[rulePickKey(i)], setRule: (pick: RulePick) => setRulePicks((all) => ({ ...all, [rulePickKey(i)]: pick })) });
  const rows = (some: RuleItem[], automatic = false, person = false) => <ul>{some.map((i) => <Row key={i.number} {...oneProps(i)} no={person ? no(i) : null} open={open === i.number} stay={() => hold(i)} undone={undone} automatic={automatic} action={ruleActions[`first:${i.number}`]} first={() => void runRules(`first:${i.number}`, [{ first: i.number, on: true }]).then((moved) => { if (moved) setStay((all) => forgetOne(all, i.number)); })} />)}</ul>;
  const landedRows = (some: Merged[]) => <ul>{some.map((m) => <Done key={m.number} m={m} at={at} live={landedLive(m, live)} now={rulesNow} writes={writes} action={ruleActions[`next:${m.number}`]} next={(kinds) => void runRules(`next:${m.number}`, kinds.map((kind) => ({ kind, on: false })))} />)}</ul>;
  const nothing = <p className="rounded-xl border border-line bg-surface p-5 text-base">{t(tab === "person" ? "dev.decisions.none" : "dev.empty")}</p>;
  const box = "rounded-xl border border-line bg-surface px-5 py-2";
  const swipes = {
    order: deck, find: (n: number) => items.find((i) => i.number === n), choices, can: (i: Item) => (no(i) ? "no" as const : goOf(i) ? "yes" as const : "which" as const), set: mark, back,
    line: (i: Item) => { const x = no(i); return x ? <><Spot tone="unsure" /> <NoGo no={x} /></> : frontOf(i) ? approvedBefore(choices[i.number], i) && <Before i={i} c={choices[i.number]} /> : <><Before i={i} c={choices[i.number]} /><Line i={i} now={rulesNow} /></>; }, word: (i: Item) => (frontOf(i) && i.card?.recommendation ? <Suggests i={i} /> : <Voice i={i} />), asks: (i: Item) => (frontOf(i) ? <Question i={i} /> : null), tells: (i: Item) => (may ? backOf(i) : null), mark: (i: Item) => <>{decided(i) && <Chosen o={choices[i.number].choice} />}{!wide && no(i)?.why !== "assigned" && <Held i={i} me={me} />}</>,
    sheet: (i: Item, all: boolean, next: () => void) => <>{all && <><Facts i={i} at={at} /><Why i={i} now={rulesNow} /></>}<Body {...oneProps(i)} no={no(i)} next={next} brief={!all} />{all && <p><a className={LINK} href={`${REPO}/pull/${i.number}`} target="_blank" rel="noopener noreferrer">{t("dev.submit.see")}</a></p>}</>,
  };
  return (
    <div className="ph-no-capture grid grid-cols-1 gap-5">
      {/* Those that GitHub may have, although nobody can say, never stand under "Not sent". */}
      {[{ some: refused.filter((s) => !unsure(s)), rules: badRules }, { some: refused.filter(unsure), rules: [] }].map(({ some, rules }, n) => (some.length > 0 || rules.length > 0) && <NotSent key={n} sent={some} rules={rules} head={(n) => all.find((x) => x.number === n)?.head} saw={(s) => saw(s.said.number, s.heard)} retry={retry} undone={(s, a) => { undoneOne(s, a); again(); }} close={() => { setSent((old) => old.filter((s) => !some.includes(s))); setRuleSent((old) => old.filter((r) => !rules.includes(r))); }} />)}
      {(unmade.length > 0 || stuckRules.length > 0) && <NotUndone sent={unmade} rules={stuckRules} undone={(s, a) => { undoneOne(s, a); again(); }} undoRule={(r) => void undoRuleResult(r)} close={() => { setSent((old) => old.map((s) => (s.stuck ? { ...s, stuck: undefined } : s))); setRuleSent((old) => old.map((r) => (r.error ? { ...r, error: "" } : r))); }} />}
      {toast && <Toast key={toast.pulls.join()} sent={sent.filter((s) => toast.pulls.includes(s.said.number))} rules={ruleSent.filter((r) => toast.rules.includes(r.key))} busy={sending || !!toast.undoing} high={more} lane={laneOf} can={undos(toast).pulls.length + undos(toast).rules.length > 0} undo={() => void undoAll(toast)} close={() => setToast(null)} />}
      {asking && account?.who && <Confirm list={asking} me={account.who.login} now={rulesNow} needs={inTab("person")} close={() => setAsking(null)} saw={(d, at) => saw(d.number, at)} told={(a) => told(a, asking)} undone={undone} send={(list, asked) => void send(list, asked)} />}
      {tab === "person" && !wide && left > 0 && <a href="#swipe" onClick={swipe} className={`flex min-h-14 items-center justify-center text-lg no-underline ${MAIN}`}>{t("dev.swipe", { n: number(language, left) })}</a>}
      <nav aria-label={t("dev.approvals-queue")} className="flex flex-wrap gap-2">
        {SHOWN.map((x) => <a key={x} href={`#${x}`} aria-current={x === tab} className={PILL} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); history.pushState(null, "", `#${x}`); show(x); }}>{t(`dev.tab.${x}`)} <b className="font-normal opacity-70">{number(language, counts[x])}</b></a>)}
      </nav>
      <Holds items={all} b={b} me={me} since={since} again={again} />
      {swiping ? <Swipe {...swipes} close={stop}
        send={main === "submit" ? <button type="button" className={`min-h-14 w-full text-lg ${MAIN}`} disabled={!ready || sending || undoing} onClick={() => { stop(); ask(); }}>{count("dev.submit", ready)}</button> : main === "signin" ? <SignIn className={`flex min-h-14 items-center justify-center text-lg no-underline ${MAIN}`}>{t("dev.submit.signin")}</SignIn> : null} />
        : wide && tab === "person" && deck.length > 0 && (
          <div className="mx-[calc(50%-50vw)] overflow-x-clip px-[max(2rem,calc(50vw-44rem))]">
            <Swipe key={filter} {...swipes} send={null} close={() => {}} wide={{ line: (i) => { const words = i.pictures.length ? i.card?.summary : ""; return !no(i) && words ? <><Before i={i} c={choices[i.number]} /><span className="line-clamp-6" dir="auto"><Ids says={words} /></span></> : swipes.line(i); }, about: (i) => <Facts i={i} at={at} />, says: (i) => <Says i={i} /> }} />
          </div>
        )}
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 text-[15px] text-muted">
        <Fresh at={at} since={since} list={b.queue.at} on={!!live && !down} />
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <label className="flex flex-wrap items-center gap-2">
            <T k="dev.decisions.who" />
            <select className="rounded-lg border border-line bg-surface px-2 py-1 text-ink" value={filter} onChange={(e) => { setWho(e.target.value); setPicked(tab); setOpen(0); keep(WHO, e.target.value); }}>
              <option value="">{t("dev.decisions.everyone")}</option>
              {people.map((p) => <option key={p} value={p}>{t("dev.decisions.mine", { who: p })}</option>)}
            </select>
          </label>
          {tab === "person" && waits.length > 0 && <label className="flex min-h-9 cursor-pointer items-center gap-2"><input type="checkbox" className="size-4 accent-ink" checked={old} onChange={(e) => { setOld(e.target.checked); keep(OLD, e.target.checked); }} />{t("dev.part.answered")} {number(language, waits.length)}</label>}
        </div>
      </div>
      {(rulesNow || (rulesOff && account?.who)) && <p className="-mt-3 text-base"><a className={LINK} href={addressIn(language, "/dev/approvals-queue/rules")}>{t("dev.rules")}</a>{rulesOff && <span className="text-muted"> · {t("dev.rules.off")}</span>}</p>}
      {b.cut && <p className="text-base text-muted"><T k="dev.decisions.cut" /></p>}
      {tab === "all" && <Main q={b.queue} />}
      {tab === "person" && (order.length ? parts.map(({ x, some }) => (
        <section key={x} className="grid grid-cols-1 gap-2">
          <h2 className="text-2xl font-semibold">{t(`dev.part.${x}`)} <span className="text-muted">{number(language, some.length)}</span></h2>
          <ul className="rounded-xl border border-line bg-surface px-5 max-sm:px-3">{some.map((i) => <Card key={i.number} {...oneProps(i)} open={open === i.number} turn={() => turn(i)} next={() => next(i)} no={no(i)} me={me} />)}</ul>
        </section>
      )) : nothing)}
      {tab === "author" && (inTab(tab).length ? <div className={box}>{rows(inTab(tab))}</div> : nothing)}
      {tab === "all" && TABS.map((x) => (
        <section key={x} className="grid grid-cols-1 gap-3">
          <h2 className="text-2xl font-semibold">{t(`dev.tab.${x}`)} <span className="text-muted">{number(language, x === "person" ? inTab(x).length : counts[x])}</span></h2>
          {x === "auto" && inTab(x).length > 0 && <p className="text-base text-muted">{t("dev.auto")}</p>}
          {x === "landed" && b.queue.mergedCount > b.queue.merged.length && <p className="text-sm text-muted">{t("dev.newest", { count: number(language, b.queue.merged.length) })}</p>}
          {(x === "landed" ? landed : inTab(x)).length > 0 && <div className={box}>{x === "landed" ? landedRows(landed) : rows(inTab(x), x === "auto", x === "person")}</div>}
        </section>
      ))}
      {said === "manual" && <textarea readOnly dir="ltr" className="h-64 w-full rounded-lg border border-line bg-surface p-3 font-mono text-sm" value={text} onFocus={(e) => e.target.select()} aria-label={t("dev.decisions.manual")} />}
      {mine.length > 0 && (tab === "person" || done > 0) && (
        <div className="fixed inset-x-0 bottom-0 z-10 flex flex-wrap items-center justify-center gap-x-3 border-t border-line bg-surface px-4 py-3 text-base max-sm:justify-between max-sm:py-1.5">
          <span className="text-muted sm:min-w-36"><span className="max-sm:sr-only">{t("dev.decisions.decided", { done: number(language, done), all: number(language, mine.length) })}</span><span className="sm:hidden" aria-hidden="true">{number(language, done)}/{number(language, mine.length)}</span></span>
          {/* One line on a phone: the rest is behind a button. */}
          <div className={`contents max-sm:order-last max-sm:w-full max-sm:flex-wrap max-sm:gap-x-4 ${more ? "max-sm:flex" : "max-sm:hidden"}`}>
            {mine.some(taken) && <button type="button" className={`max-sm:min-h-11 max-sm:border-0 max-sm:px-0 ${SECOND}`} onClick={take}><T k="dev.decisions.take" /></button>}
            {main !== "copy" && <button type="button" className="order-3 min-h-11 px-2 text-muted underline max-sm:px-0" onClick={copy}><T k="dev.decisions.copy" /></button>}
            {Object.keys(choices).length > 0 && <button type="button" className="order-3 min-h-11 px-2 text-muted underline max-sm:px-0" onClick={forget}><T k="dev.decisions.forget" /></button>}
          </div>
          {stuck.length > 0 && <button type="button" className="min-h-11 px-2 text-ink underline max-sm:px-0" onClick={() => { const [first] = stuck; hold(first); setPicked("person"); setOpen(first.number); setTimeout(() => (document.querySelector(`#pr-${first.number} textarea`) ?? document.getElementById(`pr-${first.number}`))?.scrollIntoView({ block: "center" }), 50); }}>{t("dev.submit.stuck", { n: number(language, stuck.length) })}</button>}
          <div className="flex items-center gap-1">
            {main === "submit" ? <button type="button" className={`min-h-11 ${MAIN}`} disabled={!ready || sending || undoing} onClick={ask}>{sending && toast ? <>{t("dev.submit.sending")} <Count sent={sent.filter((s) => toast.pulls.includes(s.said.number))} /></> : count("dev.submit", ready)}</button>
              : main === "signin" ? <SignIn className={`flex min-h-11 items-center gap-2 no-underline ${MAIN}`}><svg className="max-sm:hidden" width="20" height="20" viewBox="0 0 16 16" fill="currentColor" aria-hidden><path d={GITHUB} /></svg>{t("dev.submit.signin")}</SignIn>
              : <button type="button" className={`min-h-11 ${MAIN}`} onClick={copy}><T k="dev.decisions.copy" /></button>}
            <button type="button" aria-expanded={more} aria-label={t("dev.decisions.more")} title={t("dev.decisions.more")} className="flex size-11 items-center justify-center text-xl text-muted sm:hidden" onClick={() => setMore(!more)}>⋯</button>
          </div>
          {said && <span role="status" className="order-last w-full text-center text-sm">{t(said === "copied" ? "dev.decisions.copied" : "dev.decisions.manual")}</span>}
        </div>
      )}
    </div>
  );
}
