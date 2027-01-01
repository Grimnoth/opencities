"use client";
import { type ReactNode, useEffect, useState } from "react";
import { signOut } from "@/components/account";
import { number } from "@/components/dev";
import { kindsText, type RuleResult } from "@/components/rules";
import { Because, MAIN, Name, SECOND, UndoIt, whereTo, type Sent } from "@/components/submit";
import { useText } from "@/components/text";
import type { Answer } from "@/lib/decide";
import { addressIn } from "@/lib/language";
import { type Lane, LANES } from "@/lib/trains";

// What Submit on /dev/approvals-queue says afterwards: a short word at the bottom with a way to the merge queue and an Undo, which goes away by itself, and a box for those that weren't sent, which stays.

/** How long it stays once everything is done. It waits while somebody's pointer or keyboard is on it. */
const STAYS = 12_000;
/** With several it lists them, which takes longer to read. */
const LONG = 30_000;
/** How many of them are on GitHub, or answered, as in 7/20. */
export function Count({ sent }: { sent: Sent[] }) { const { language } = useText(); return <bdi className="tabular-nums">{number(language, sent.filter((s) => s.answer || s.wrote).length)}/{number(language, sent.length)}</bdi>; }
/** What one Submit did, in a few words. Those that weren't sent are in the other box. */
export function Toast({ sent, rules, busy, high, lane, can, undo, close }: { sent: Sent[]; rules: RuleResult[]; busy: boolean; /** The bar at the bottom shows its second line. */ high: boolean; lane: (s: Sent) => Lane | null; can: boolean; undo: () => void; close: () => void }) {
  const { t, language } = useText(), [held, setHeld] = useState(false), some = (ok: string) => sent.filter((s) => s.answer && "ok" in s.answer && s.answer.ok === ok), train = some("train"), n = (k: number) => number(language, k);
  const saved = rules.some((r) => r.answer && "rules" in r.answer && !r.undone), ended = sent.some((s) => s.answer && "why" in s.answer && s.answer.why === "signin"), back = some("back").length + some("open").length;
  const parts: [string, string][] = [["train", t("dev.toast.approved")], ["author", t("dev.tab.author")], ["closed", t("dev.submit.closed")], ["back", t("dev.submit.taken")], ["open", t("dev.submit.reopened")]], done = parts.filter(([ok]) => some(ok).length);
  const lanes = LANES.filter((l) => train.some((s) => lane(s) === l)), one = sent.length === 1, nothing = !busy && !done.length && !saved;
  useEffect(() => { if (busy || held) return; const timer = setTimeout(close, nothing ? 0 : one ? STAYS : LONG); return () => clearTimeout(timer); }, [busy, held, nothing, back]);
  useEffect(() => { if (ended) void signOut(); }, [ended]);
  const words = [...done.map(([ok, name]) => (one ? name : `${name}: ${n(some(ok).length)}`)), ...lanes.map((l) => (one || lanes.length === 1 ? t(`dev.lane.${l}`) : `${t(`dev.lane.${l}`)}: ${n(train.filter((s) => lane(s) === l).length)}`)), ...(saved ? [t("dev.rules.saved")] : [])];
  return (
    <div className={`pointer-events-none fixed inset-x-0 ${high ? "bottom-24 max-sm:bottom-44" : "bottom-24"} z-20 flex justify-center px-3`} onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
      <div className="pointer-events-auto flex max-w-full flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-ink py-2.5 ps-4 pe-2.5 text-base text-page shadow-2xl">
        <div className="grid gap-0.5"><p role="status">{busy ? <>{t("dev.submit.sending")} {sent.length > 1 && <Count sent={sent} />}</> : <>{one && <><bdi>#{sent[0].said.number}</bdi> </>}{words.join(" · ")}</>}</p>{!busy && !one && done.map(([ok, name]) => <p key={ok} className="text-sm opacity-75">{done.length > 1 && `${name}: `}<bdi>{some(ok).map((s) => `#${s.said.number}`).join(" ")}</bdi></p>)}</div>
        {!busy && (train.length > 0 || can) && (
          <span className="flex flex-wrap items-center gap-2">
            {train.length > 0 && <a className="flex min-h-11 items-center rounded-lg bg-page px-3.5 font-medium text-ink no-underline" href={`${addressIn(language, "/dev/merge-queue")}${train.length === 1 ? `#pr-${train[0].said.number}` : ""}`}>{t("dev.toast.view")}</a>}
            {can && <button type="button" className="min-h-11 cursor-pointer rounded-lg border border-current/40 px-3.5 font-medium" onClick={() => { setHeld(false); undo(); }}>{t("dev.swipe.undo")}</button>}
          </span>
        )}
        {!busy && <button type="button" aria-label={t("walk.close")} className="-ms-2 size-11 cursor-pointer rounded-lg text-xl leading-none" onClick={close}><span aria-hidden="true">×</span></button>}
      </div>
    </div>
  );
}

/** One row of the boxes below. */
const row = (key: string | number, name: ReactNode, why: ReactNode, buttons?: ReactNode) => <li key={key} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line py-3 first:border-0"><div className="grid min-w-60 flex-1 gap-0.5"><p className="text-base font-medium">{name}</p><p className="text-sm text-muted">{why}</p></div>{buttons && <div className="flex flex-wrap items-center gap-2">{buttons}</div>}</li>;
const ruleName = (r: RuleResult, text: ReturnType<typeof useText>) => <span dir="auto">{"kind" in r.change ? kindsText([r.change.kind], text) : "known" in r.change ? text.t("dev.rules.learns", { words: r.change.words ?? "" }) : ""}</span>;
function Box({ title, n, close, children }: { title: string; n: number; close: () => void; children: ReactNode }) {
  const { t, language } = useText();
  return <section role="alert" className="grid grid-cols-1 gap-1 rounded-xl border border-bad bg-surface p-5"><div className="flex items-center justify-between gap-3"><h2 className="text-xl font-semibold text-bad">{title} {number(language, n)}</h2><button type="button" className="min-h-11 px-2 text-base text-muted underline" onClick={close}>{t("walk.close")}</button></div><ul>{children}</ul></section>;
}
/** What Undo couldn't take back, so it still counts on GitHub. */
export function NotUndone({ sent, rules, undone, undoRule, close }: { sent: Sent[]; rules: RuleResult[]; undone: (s: Sent, a: Answer) => void; undoRule: (r: RuleResult) => void; close: () => void }) {
  const text = useText(), { t } = text;
  return (
    <Box title={t("dev.toast.stuck")} n={sent.length + rules.length} close={close}>
      {sent.map((s) => row(s.said.number, <Name o={s} />, <>{t("dev.toast.stands")}{s.stuck && s.stuck.why !== "down" && s.stuck.why !== "still" && s.stuck.why !== "signin" && <> <Because no={s.stuck} /></>}</>, <UndoIt u={{ number: s.said.number, sha: s.said.sha, what: s.answer && "ok" in s.answer && s.answer.ok === "closed" ? "open" : "back" }} done={(a) => { if ("ok" in a) undone(s, a); }} />))}
      {rules.map((r) => row(r.key, ruleName(r, text), <>{t("dev.toast.stands")} {r.error}</>, <button type="button" className={`text-base ${SECOND}`} disabled={r.busy} onClick={() => undoRule(r)}>{t("dev.swipe.undo")}</button>))}
    </Box>
  );
}
/** Those that weren't sent, with why and what to do. */
export function NotSent({ sent, rules, head, saw, retry, undone, close }: { sent: Sent[]; rules: RuleResult[]; head: (n: number) => string | undefined; saw: (s: Sent) => void; retry: (s: Sent) => void; undone: (s: Sent, a: Answer) => void; close: () => void }) {
  const text = useText(), { t } = text, SMALL = `inline-flex min-h-11 items-center text-base ${SECOND}`;
  return (
    <Box title={t(sent.length && sent.every((s) => s.answer && "why" in s.answer && s.answer.why === "still") ? "dev.submit.unsure" : "dev.submit.failed")} n={sent.length + rules.length} close={close}>
        {sent.map((s) => {
          const a = s.answer;
          if (!a || !("why" in a)) return null;
          const see = <a className={`${SMALL} no-underline`} href={whereTo(s.said, a, head(s.said.number))} target="_blank" rel="noopener noreferrer" onClick={() => saw(s)}>{t(a.why === "moved" ? "dev.submit.changed" : "dev.submit.see")}</a>;
          return row(s.said.number, <Name o={s} />, <Because no={a} />, a.why === "still" ? <>{see}<UndoIt u={{ number: s.said.number, sha: s.said.sha, what: "back" }} done={(x) => { if ("ok" in x) undone(s, x); }} /></> : a.why === "down" || a.why === "signin" ? a.why === "down" && <button type="button" className={`text-base ${MAIN}`} onClick={() => retry(s)}>{t("dev.toast.again")}</button> : see);
        })}
        {rules.map((r) => row(r.key, ruleName(r, text), (r.answer && "why" in r.answer && r.answer.why === "role" ? t("dev.cannot.role") : t("dev.rules.failed"))))}
    </Box>
  );
}
