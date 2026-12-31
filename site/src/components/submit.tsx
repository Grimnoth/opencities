"use client";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { signOut } from "@/components/account";
import { LINK } from "@/components/dev";
import { distinctRules, kindsText, type RulePlan } from "@/components/rules";
import { T, useText } from "@/components/text";
import { decide as sendAll, undo } from "@/lib/ask";
import { mapPage } from "@/lib/about";
import { REPO } from "@/lib/brand";
import { doesOf, wordsOf, type Answer, type No, type Said, type Undo } from "@/lib/decide";
import { idsIn, type Item } from "@/lib/decisions";
import type { Key } from "@/lib/language";
import { letsIn, type RulesNow } from "@/lib/rules";

// Submit on /dev/approvals-queue: the question before it, what became of each decision, and how to take one back. /api/decide does the work, and lib/decide.ts has the rules.

/** A decision with the pull request that it is about. */
export type One = { said: Said; i: Item; rules: RulePlan[] };
/** One that was submitted, and answered at `at`, which was `heard` by the server's clock. Without an answer it is still being sent. */
export type Sent = One & { answer: Answer | null; /** It is on GitHub, and only the last look at it is missing. */ wrote?: true; /** Why Undo couldn't take it back. What was sent still stands. */ stuck?: No; at: number; heard: number };
export const MAIN = "rounded-lg bg-ink px-4 py-2 font-semibold text-page disabled:opacity-50", SECOND = "rounded-lg border border-line px-4 py-2 font-semibold text-link disabled:opacity-50";

/** Sends decisions, and forgets who is signed in when GitHub has ended it, so that the page doesn't say that somebody is. */
export async function decide(...what: Parameters<typeof sendAll>) { if (await sendAll(...what)) await signOut(); }

const WORDS: Partial<Record<No["why"], Key>> = { moved: "dev.decisions.moved", card: "dev.decisions.moved", draft: "dev.why.draft", hold: "dev.state.hold", claude: "dev.why.claude", waiting: "dev.status.claude", changes: "dev.why.changes" };
/** Why one can't be sent. */
export function Because({ no }: { no: No }) {
  const { t } = useText();
  return no.why === "assigned" ? <>{t("dev.assigned")} <span dir="ltr">{no.who}</span></> : <T k={WORDS[no.why] ?? `dev.cannot.${no.why}` as Key} values={{ who: no.who ?? "" }} />;
}
/** Where to look before deciding again: the new commits, the pull request with the same commit, or the pull request itself. */
export const whereTo = (d: Said, no: No, head = d.head) => ((no.why === "moved" || no.why === "stale") && head !== d.sha ? `${REPO}/pull/${d.number}/files/${d.sha}..${head}` : `${REPO}/pull/${no.why === "twin" ? no.who!.slice(1) : d.number}`);
export const Name = ({ o }: { o: One }) => <><a className="text-link no-underline hover:underline" href={`${REPO}/pull/${o.said.number}`} target="_blank" rel="noopener noreferrer" dir="ltr">#{o.said.number}</a> <span dir="auto">{o.i.title}</span></>;

/** A button that takes a Go back or opens a closed one again, and says what became of it. */
export function UndoIt({ u, done }: { u: Undo; done?: (a: Answer) => void }) {
  const { t } = useText(), [busy, setBusy] = useState(false), [answer, setAnswer] = useState<Answer | null>(null);
  const run = async () => {
    setBusy(true); setAnswer(null);
    const a = await undo(u);
    if ("why" in a && a.why === "signin") await signOut();
    setBusy(false); setAnswer(a); done?.(a);
  };
  if (answer && "ok" in answer) return <span role="status" className="text-base text-muted">{t(u.what === "back" ? "dev.submit.taken" : "dev.submit.reopened")}</span>;
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-base">
      <button type="button" className="rounded-lg border border-line px-3 py-1.5 font-medium text-link disabled:opacity-50" disabled={busy} onClick={run}>{t(u.what === "back" ? "dev.submit.back" : "dev.submit.reopen")}</button>
      {answer && <span role="alert" className="text-bad"><Because no={answer} /></span>}
    </span>
  );
}

/** What a card says, with every map id in it leading to its page on OpenStreetMap. The page never shows the name itself. */
export const Ids = ({ says }: { says: string }) => idsIn(says).map(({ words, id }, n) => (id ? <a key={n} className={LINK} href={mapPage(words)} target="_blank" rel="noopener noreferrer" draggable={false} dir="ltr">{words}</a> : words));
/** What a card says has to happen before its Go. */
export const First = ({ says }: { says: string }) => <p className="text-base"><b><T k="dev.decisions.first" /></b> <span dir="auto"><Ids says={says} /></span></p>;

const PARTS = [["go", "text-good", "dev.submit.live"], ["not yet", "text-unsure", "dev.submit.notyet"], ["no", "text-bad", "dev.submit.no"]] as const;
/** The question before anything is sent. It asks GitHub first which of them can be. */
export function Confirm({ list, me, now, needs, close, saw, told, undone, send }: { list: One[]; me: string; now: RulesNow | null; needs: Item[]; close: () => void; saw: (d: Said, at: number) => void; told: (a: Answer) => void; undone: (a: Answer) => void; send: (list: One[], asked: number) => void }) {
  const text = useText(), { t, count } = text, box = useRef<HTMLDialogElement>(null), [answers, setAnswers] = useState<Record<number, Answer & { at: number }>>({}), [asked, setAsked] = useState(false);
  useEffect(() => {
    let gone = false;
    if (!box.current?.open) box.current?.showModal();
    void decide(null, list.map((o) => o.said), (a, at) => { if (!gone) { setAnswers((all) => ({ ...all, [a.number]: { ...a, at } })); told(a); } }).then(() => { if (!gone) setAsked(true); });
    return () => { gone = true; };
  }, [list]);
  const no = (o: One) => { const a = answers[o.said.number]; return a && "why" in a ? a : null; }, good = list.filter((o) => !no(o)), bad = list.filter(no), leave = () => box.current?.close(), rules = distinctRules(good.flatMap((o) => o.rules));
  const kinds = rules.flatMap((r) => "kind" in r.change ? [r.change.kind] : []), submitted = new Set(good.filter((o) => doesOf(o.said.choice) === "go").map((o) => o.said.number));
  const more = now && kinds.length ? letsIn(needs.filter((i) => !submitted.has(i.number)), now, kinds) : [];
  const part = (key: string, tone: string, title: string, some: One[], line: (o: One) => ReactNode, more?: ReactNode) => some.length > 0 && (
    <section key={key} className="grid gap-1.5 border-t border-line pt-3">
      <h3 className={`font-semibold ${tone}`}>{title}: {some.length}</h3>
      {more}
      <ul className="grid gap-2">{some.map((o) => <li key={o.said.number}><Name o={o} />{line(o)}</li>)}</ul>
    </section>
  );
  const note = (o: One) => wordsOf(o.said) && <p className="mt-1 rounded-lg border border-line px-3 py-2 whitespace-pre-wrap break-words" dir="auto">{wordsOf(o.said)}</p>;
  return (
    <dialog ref={box} onClose={close} onClick={(e) => { if (e.target === box.current) leave(); }} aria-labelledby="submit" className="ph-no-capture m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl overflow-y-auto overscroll-contain rounded-2xl border border-line bg-page p-0 text-ink shadow-2xl backdrop:bg-black/50">
      <div className="grid gap-3 p-5 pb-0 text-base">
        <h2 id="submit" className="text-2xl font-semibold">{count("dev.submit", good.length)}</h2>
        {PARTS.map(([does, tone, k]) => {
          const some = good.filter((o) => doesOf(o.said.choice) === does);
          return part(does, tone, t(k), some, (o) => <>{(answers[o.said.number] as { conflicts?: true } | undefined)?.conflicts && <p className="text-muted">{t("dev.conflicts.go")}</p>}{does === "go" && o.i.card?.first && <First says={o.i.card.first} />}{note(o)}</>, does === "go" && <p className="text-muted">{t("dev.submit.soon")}{some.some((o) => wordsOf(o.said)) && <> {t("dev.submit.gonote")}</>}</p>);
        })}
        {part("cannot", "text-muted", t("dev.submit.cannot"), bad, (o) => <><p className="text-muted"><Because no={no(o)!} />{no(o)!.why !== "down" && no(o)!.why !== "signin" && <> · <a className={`whitespace-nowrap ${LINK}`} href={whereTo(o.said, no(o)!)} target="_blank" rel="noopener noreferrer" onClick={() => saw(o.said, answers[o.said.number].at)}>{t("dev.submit.see")}</a></>}</p>{no(o)!.why === "still" && <div className="mt-1.5"><UndoIt u={{ number: o.said.number, sha: o.said.sha, what: "back" }} done={undone} /></div>}</>)}
        {rules.length > 0 && (
          <section className="grid gap-2 border-t border-line pt-3">
            <h3 className="font-semibold">{count("dev.rules.confirm", rules.length)}</h3>
            <ul className="grid gap-2">{rules.map((rule) => <li key={rule.key} className="flex flex-wrap justify-between gap-x-4">{"kind" in rule.change ? <><span>{kindsText([rule.change.kind], text)}</span><span className="text-muted">{t("dev.rules.itself")}</span></> : "known" in rule.change ? t("dev.rules.learns", { words: rule.change.words ?? "" }) : null}</li>)}</ul>
            {more.length > 0 && <p className="font-semibold">{count("dev.rules.more", more.length, { pulls: more.map((x) => `#${x}`).join(", ") })}</p>}
          </section>
        )}
        <p className="border-t border-line pt-3 text-muted"><T k="dev.submit.public" values={{ who: `\u2068@${me}\u2069` }} /></p>
        <div className="sticky bottom-0 -mx-5 flex flex-wrap items-center gap-3 border-t border-line bg-page px-5 py-3">
          <button type="button" className={MAIN} disabled={!asked || !good.length} onClick={() => { leave(); send(good, Math.min(...good.map((o) => answers[o.said.number].at))); }}>{t("dev.submit.yes")}</button>
          <button type="button" className={SECOND} onClick={leave}>{t("dev.submit.cancel")}</button>
          {!asked && <span role="status" className="text-muted">{t("dev.submit.checking")}</span>}
        </div>
      </div>
    </dialog>
  );
}
