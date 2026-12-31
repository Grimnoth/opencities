"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { SignIn, useAccount } from "@/components/account";
import { Down } from "@/components/dev";
import { useText } from "@/components/text";
import { REPO } from "@/lib/brand";
import { itemsNow, type Item, type Review } from "@/lib/decisions";
import { localeOf, type Key, type Text } from "@/lib/language";
import { signing, type Locks } from "@/lib/one";
import { CHOICES, letsIn, mayChoose, standsNow, wouldLetIn, type Change, type Changed, type Choice, type Kind, type RulesNow } from "@/lib/rules";

const EVERY = 30_000;
const isNow = (answer: Changed | null): answer is RulesNow => !!answer && "rules" in answer;

/** Sends one rules change through the same sign-in lock as a decision, trying a renewed sign-in once. */
export async function changeRule(change: Change, post: typeof fetch = fetch, locks?: Locks): Promise<Changed | null> {
  const once = () => post("/api/rules", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(change) }).catch(() => null);
  const twice = async () => { const first = await once(); return first?.status === 401 ? once() : first; };
  const reply = await signing(twice, locks);
  if (!reply?.ok) return reply?.status === 401 ? { why: "signin" } : null;
  return reply.json().catch(() => null) as Promise<Changed | null>;
}

/** The rules as they stand now, refreshed while this page is visible. A successful change replaces them at once. Without an answer the last ones stay, and `down` says that there never was one. While all of it is off, `off` says so, and only a page that asks with `evenOff` gets what the choices would be. */
export function useRules(evenOff = false): { now: RulesNow | null; off: boolean; down: boolean; set: (change: Change) => Promise<Changed | null> } {
  const [now, setNow] = useState<RulesNow | null>(null), [off, setOff] = useState(false), [down, setDown] = useState(false), alive = useRef(true), rest = useRef(0);
  useEffect(() => {
    alive.current = true;
    let timer: ReturnType<typeof setTimeout> | undefined, asking = false;
    const ask = async () => {
      if (asking || document.hidden) return;
      clearTimeout(timer);
      asking = true;
      const asked = Date.now(), reply = await fetch("/api/rules").catch(() => null), answer = reply?.ok ? await reply.json().catch(() => null) as RulesNow | null : null, isOff = reply?.status === 404 || !!answer?.off;
      // What a change left stays for a while, because another server can keep an older answer for as long as EVERY.
      if (alive.current && asked >= rest.current) {
        if (answer || isOff) { setNow(isOff && !evenOff ? null : answer); setOff(isOff); }
        setDown(!answer && !isOff);
      }
      asking = false;
      // While they are off, it asks again only when somebody comes back to the page.
      if (alive.current && !isOff) timer = setTimeout(ask, EVERY);
    };
    const visible = () => { if (!document.hidden) void ask(); };
    void ask();
    document.addEventListener("visibilitychange", visible);
    return () => { alive.current = false; clearTimeout(timer); document.removeEventListener("visibilitychange", visible); };
  }, [evenOff]);
  const set = useCallback(async (change: Change) => {
    rest.current = Infinity;
    const answer = await changeRule(change);
    rest.current = isNow(answer) ? Date.now() + EVERY : 0;
    if (alive.current && isNow(answer)) setNow(answer);
    return answer;
  }, []);
  return { now, off, down: down && !now, set };
}

/** Names kinds either as headings or inside a sentence, joined in the reader's language. */
export function kindsText(kinds: readonly Kind[], text: Pick<Text, "t" | "language">, phrase = false): string {
  const locale = localeOf(text.language), names = kinds.map((kind) => text.t(`dev.rules.kind.${kind}`));
  const said = new Intl.ListFormat(locale, { style: "long", type: phrase ? "conjunction" : "unit" }).format(names);
  return phrase ? said : capital(said, text.language);
}
const capital = (said: string, language: Text["language"]) => said.charAt(0).toLocaleUpperCase(localeOf(language)) + said.slice(1);

export type RulePlan = { source: number; change: Change };
export type RuleWork = { key: string; change: Change; sources: number[] };
export type RuleResult = RuleWork & { answer: Changed | null; busy?: boolean; undone?: boolean; error?: string };
export const ruleKey = (change: Change) => "kind" in change ? `kind:${change.kind}` : "known" in change ? `known:${change.known}` : `first:${change.first}`;
/** Each kind or learned answer is sent once, even when more than one Go chose it. */
export function distinctRules(plans: RulePlan[]): RuleWork[] {
  const out = new Map<string, RuleWork>();
  for (const plan of plans) {
    const key = ruleKey(plan.change), was = out.get(key);
    if (was) { if (!was.sources.includes(plan.source)) was.sources.push(plan.source); }
    else out.set(key, { key, change: plan.change, sources: [plan.source] });
  }
  return [...out.values()];
}
export const undoRule = (change: Change): Change => "kind" in change ? { kind: change.kind, on: false } : "known" in change ? { known: change.known, words: null } : { first: change.first, on: false };

const date = (language: string, at: number) => new Intl.DateTimeFormat(localeOf(language), { month: "long", day: "numeric" }).format(new Date(at));
const failure = (answer: Changed | null, t: Text["t"]) => answer && "why" in answer && answer.why === "role" ? t("dev.cannot.role") : t("dev.rules.failed");

type Pending = { kind: Choice; pulls: number[] };
function TurnDialog({ pending, close, turn }: { pending: Pending; close: () => void; turn: () => void }) {
  const text = useText(), { t } = text, box = useRef<HTMLDialogElement>(null);
  useEffect(() => { box.current?.showModal(); }, []);
  return (
    <dialog ref={box} onClose={close} onClick={(e) => { if (e.target === box.current) box.current.close(); }} aria-labelledby="turn-rule" className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-line bg-page p-5 text-ink shadow-2xl backdrop:bg-black/50">
      <div className="grid gap-4">
        <h2 id="turn-rule" className="text-2xl font-semibold">{t("dev.rules.dialog", { kinds: kindsText([pending.kind], text, true) })}</h2>
        <p>{t("dev.rules.dialog.some", { pulls: pending.pulls.map((n) => `#${n}`).join(", ") })}</p>
        <div className="flex flex-wrap gap-3"><button type="button" className="rounded-lg bg-ink px-4 py-2 font-semibold text-page" onClick={() => { box.current?.close(); turn(); }}>{t("dev.rules.dialog.yes")}</button><button type="button" className="rounded-lg border border-line px-4 py-2 font-semibold text-link" onClick={() => box.current?.close()}>{t("dev.rules.dialog.cancel")}</button></div>
      </div>
    </dialog>
  );
}

/** The open pull requests that these kinds would let in now, by name. */
function Lets({ list }: { list: Item[] }) {
  const { t } = useText();
  if (!list.length) return <p className="text-sm text-muted">{t("dev.rules.lets.none")}</p>;
  return <div className="text-sm"><p className="text-muted">{t("dev.rules.lets")}</p><ul className="mt-1 grid sm:gap-1">{list.map((i) => <li key={i.number}><a className="flex min-h-11 items-center gap-2 text-link sm:min-h-6 no-underline hover:underline" href={`${REPO}/pull/${i.number}`} target="_blank" rel="noopener noreferrer"><span className="shrink-0" dir="ltr">#{i.number}</span><span className="min-w-0" dir="auto">{i.title}</span></a></li>)}</ul></div>;
}

/** The page that shows and changes every rule. While all of it is off, it only shows them, to people who are signed in. */
export function RulesPage({ b }: { b: Review | null }) {
  const text = useText(), { t, language } = text, account = useAccount(), { now, off, down, set } = useRules(true), may = !off && mayChoose(account?.who, now, false), mayLift = !off && mayChoose(account?.who, now);
  const alive = useRef(true), [busy, setBusy] = useState(""), [error, setError] = useState<Record<string, string>>({}), [said, setSaid] = useState<Record<string, string>>({}), [pending, setPending] = useState<Pending | null>(null), [items, setItems] = useState<Item[] | null>(b?.items ?? null);
  useEffect(() => () => { alive.current = false; }, []);
  // The lists follow the queue as often as the rules are read.
  useEffect(() => {
    let here = true;
    if (b && now) void itemsNow(b).then((list) => { if (here) setItems(list); });
    return () => { here = false; };
  }, [b, now]);
  const enter = account?.on && !account.who && <SignIn className="min-h-11 rounded-lg border border-line px-4 py-2 font-semibold text-link no-underline">{t("account.in")}</SignIn>;
  if (!now) return down ? <Down k="dev.down" /> : off ? <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface p-5 text-base"><div><h2 className="font-semibold">{t("dev.rules.off")}</h2><p className="text-muted">{t("dev.rules.off.in")}</p></div>{enter}</section> : null;
  const move = async (key: string, change: Change) => {
    setBusy(key); setError((all) => ({ ...all, [key]: "" })); setSaid((all) => ({ ...all, [key]: "" }));
    const answer = await set(change);
    if (!alive.current) return;
    const done = "kind" in change ? t(change.on ? "dev.rules.saved" : "dev.rules.undone") : "known" in change ? t("dev.rules.removed") : t("dev.rules.undone");
    setBusy(""); setError((all) => ({ ...all, [key]: isNow(answer) ? "" : failure(answer, t) })); setSaid((all) => ({ ...all, [key]: isNow(answer) ? done : "" }));
  };
  const choose = async (kind: Choice, on: boolean) => {
    if (on) setBusy(`kind:${kind}`);
    const pulls = on ? letsIn(await itemsNow(b), now, [kind]) : [];
    if (!alive.current) return;
    setBusy("");
    if (pulls.length) setPending({ kind, pulls }); else void move(`kind:${kind}`, { kind, on });
  };
  const rows: Kind[] = [...CHOICES, "new", "others"], left = CHOICES.filter((kind) => !standsNow(kind, now).on && (off || kind !== "code" || now.secondRead));
  return (
    <div className="ph-no-capture grid gap-5">
      {pending && <TurnDialog pending={pending} close={() => setPending(null)} turn={() => { const kind = pending.kind; setPending(null); void move(`kind:${kind}`, { kind, on: true }); }} />}
      <section className="rounded-xl border border-line bg-surface px-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line py-5 text-base">{off ? <div><h2 className="font-semibold">{t("dev.rules.off")}</h2><p>{t("dev.rules.off.about")}</p></div> : <p>{t("dev.rules.who")}</p>}{enter}</div>
        <p className="border-b border-line py-5 text-base text-muted">{t("dev.rules.note")}{items && <> {t("dev.rules.lets.note")}</>}</p>
        <ul>
          {rows.map((kind) => {
            const choice = (CHOICES as readonly Kind[]).includes(kind), fixed = !choice, state = choice ? standsNow(kind as Choice, now) : { on: false, back: null }, rule = choice ? now.rules.kinds[kind as Choice] : null, plain = fixed || !may || (kind === "code" && !now.secondRead), key = `kind:${kind}`;
            return (
              <li key={kind} className="grid min-w-0 gap-2 border-b border-line py-4 last:border-0 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                <div className="min-w-0"><h2 className="font-semibold">{kindsText([kind], text)}</h2>{state.back ? <p className="text-sm text-muted"><bdi>{t("dev.rules.back", { number: state.back })}</bdi></p> : rule?.by && rule.at ? <p className="text-sm text-muted"><bdi>{t("dev.rules.by", { who: `@${rule.by}`, when: date(language, rule.at) })}</bdi></p> : null}{kind === "code" && <p className="text-sm text-muted">{t("dev.rules.second")}</p>}{items && choice && !state.on && (off || kind !== "code" || now.secondRead) && <Lets list={wouldLetIn(items, now, [kind as Choice])} />}</div>
                {plain ? <p className="text-sm text-muted">{t(state.on ? "dev.rules.itself" : "dev.rules.asks")}</p> : (
                  <div className="flex min-h-10 w-fit overflow-hidden rounded-lg border border-line" role="group" aria-label={kindsText([kind], text)}>
                    {([false, true] as const).map((on) => <button key={String(on)} type="button" aria-pressed={state.on === on} disabled={busy === key || (on && !state.on && !mayLift)} onClick={() => void choose(kind as Choice, on)} className="min-h-10 px-3 text-sm font-medium focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-link aria-pressed:bg-ink aria-pressed:text-page disabled:opacity-50">{t(on ? "dev.rules.itself" : "dev.rules.asks.short")}</button>)}
                  </div>
                )}
                {error[key] && <p role="alert" className="text-sm text-bad sm:col-span-2">{error[key]}</p>}{said[key] && <p role="status" className="text-sm text-good sm:col-span-2">{said[key]}</p>}
              </li>
            );
          })}
          {items && left.length > 1 && <li className="grid gap-2 py-4"><h2 className="font-semibold">{capital(t("dev.rules.lets.all"), language)}</h2><Lets list={wouldLetIn(items, now, left)} /></li>}
        </ul>
      </section>
      {now.rules.known.length > 0 && (
        <section className="rounded-xl border border-line bg-surface p-5">
          <h2 className="border-b border-line pb-3 text-3xl"><span>{t("dev.rules.answers")}</span></h2>
          <ul>{now.rules.known.map((known) => {
            const key = `known:${known.number}`;
            return <li key={known.number} className="grid gap-2 border-b border-line py-4 last:border-0 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"><div><p className="font-semibold" dir="auto">“{known.words}”</p><p className="text-sm text-muted"><bdi>{t("dev.rules.from", { who: `@${known.by}`, when: date(language, known.at), number: known.number })}</bdi></p></div>{may && <button type="button" disabled={busy === key} onClick={() => void move(key, { known: known.number, words: null })} className="min-h-10 w-fit rounded-lg border border-line px-4 font-semibold text-link disabled:opacity-50">{t("dev.rules.remove")}</button>}{error[key] && <p role="alert" className="text-sm text-bad sm:col-span-2">{error[key]}</p>}</li>;
          })}</ul>
        </section>
      )}
      <section className="rounded-xl border border-line bg-surface p-5"><h2 className="text-3xl">{t("dev.rules.always")}</h2><p className="mt-3">{t("dev.rules.always.about")}</p></section>
    </div>
  );
}
