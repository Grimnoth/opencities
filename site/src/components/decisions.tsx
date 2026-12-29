"use client";
import { useEffect, useMemo, useState } from "react";
import { T, useText } from "@/components/text";
import { REPO } from "@/lib/brand";
import { answers, cardKeyOf, copied, optionsOf, PLAIN, restore, shaOf, type Board, type Choice, type Group, type Item } from "@/lib/decisions";
import type { Key } from "@/lib/language";

// The cards of /dev/decisions. Everything a card says came from a comment on GitHub, so it is shown as plain text, never as Markdown or HTML, and in the language its agent wrote it in.
// Nothing here sends anything: the choices and notes stay in this browser's storage until the reader copies them or forgets them.
// The whole board is `ph-no-capture`, and analytics.ts doesn't start on this page at all.

const KEY = "opencities.decisions", WHO = "opencities.decisions.who";
const LINK = "font-medium text-link underline", CHIP = "rounded-md border border-line px-1.5 py-0.5 font-mono text-xs uppercase tracking-wide text-muted";
const GROUPS: Group[] = ["decide", "stale", "claude", "plain"];
const WORD: Record<(typeof PLAIN)[number], Key> = { "Go": "dev.decisions.choice.go", "Not yet": "dev.decisions.choice.notyet", "No": "dev.decisions.choice.no" };
const read = <T,>(key: string, or: T): T => { try { return JSON.parse(localStorage.getItem(key) ?? "null") ?? or; } catch { return or; } };
const keep = (key: string, value: unknown) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage is blocked */ } };
const short = (sha: string) => <code dir="ltr">{sha.slice(0, 9)}</code>;

function Card({ i, c, set }: { i: Item; c: Choice | undefined; set: (c: Choice) => void }) {
  const { t } = useText(), card = i.card, sha = shaOf(i), key = cardKeyOf(i), options = optionsOf(i), chosen = answers(c, i) ? c : undefined;
  const put = (more: Partial<Choice>) => set({ sha, card: key, choice: chosen?.choice ?? "", note: chosen?.note ?? "", settled: chosen?.settled ?? [], ...more });
  // The plain choices are the site's own words, so they are translated, on a card too. A card's own choices are shown as its agent wrote them.
  const label = (o: string) => (Object.hasOwn(WORD, o) ? t(WORD[o as keyof typeof WORD]) : o);
  return (
    <section id={`pr-${i.number}`} className={`grid scroll-mt-20 gap-3 rounded-xl border border-line bg-surface p-5 ${i.group === "stale" ? "opacity-90" : ""}`}>
      <header className="grid gap-1">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className={CHIP} dir="auto">{card?.kind || t(`dev.kind.${i.kind}`)}</span>
          <h3 className="min-w-0 flex-1 text-xl font-semibold" dir="auto">
            <a className="text-link no-underline hover:underline" href={`${REPO}/pull/${i.number}`} target="_blank" rel="noopener noreferrer"><span dir="ltr">#{i.number}</span></a> {i.title}
          </h3>
        </div>
        <p className="flex flex-wrap gap-x-3 text-sm text-muted">
          {i.author && <span dir="ltr">{i.author}</span>}
          <span>{short(sha)}</span>
          {i.why.map((w) => <span key={w}>{w === "card" && card ? <T k="dev.decisions.why.card" values={{ who: card.by }} /> : t(`dev.decisions.why.${w}`)}</span>)}
          <span dir="ltr">{i.checks.map((ch) => <span key={ch.name} className="me-2">{ch.result === "pass" ? "✓" : ch.result === "fail" ? "✗" : "…"}{ch.name}</span>)}</span>
          <span>Claude: {t(`dev.claude.${i.claude}`)}</span>
          {i.assigned.length > 0 && <span>{t("dev.assigned")} <span dir="ltr">{i.assigned.join(", ")}</span></span>}
        </p>
      </header>
      {i.group === "stale" && card && <p className="rounded-lg border border-[#9a6700] p-3 text-base"><T k="dev.decisions.stale" values={{ card: `\u2066${card.sha.slice(0, 9)}\u2069`, head: `\u2066${i.head.slice(0, 9)}\u2069` }} /></p>}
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
      {card?.first && <p className="text-base"><b><T k="dev.decisions.first" /></b> <span dir="auto">{card.first}</span></p>}
      {card && card.questions.length > 0 && (
        <fieldset className="m-0 grid gap-1.5 border-0 p-0 text-base">
          <legend className="mb-1.5 p-0 font-bold"><T k="dev.decisions.questions" /></legend>
          {card.questions.map((q) => (
            <label key={q} className="flex cursor-pointer items-baseline gap-2">
              <input type="checkbox" className="accent-link" checked={!!chosen?.settled?.includes(q)} onChange={(e) => put({ settled: [...(chosen?.settled ?? []).filter((s) => s !== q), ...(e.target.checked ? [q] : [])] })} />
              <span dir="auto">{q}</span>
            </label>
          ))}
        </fieldset>
      )}
      {(card?.recommendation || card?.why) && <p className={`text-base ${card.claude ? "" : "text-[#1d6b4c]"}`}><b><T k={card.claude ? "dev.decisions.suggests" : "dev.decisions.recommendation"} /></b> <span dir="auto">{[card.recommendation, card.why].filter(Boolean).join(". ")}</span></p>}
      {card?.draft && (
        <details className="text-base">
          <summary className="cursor-pointer font-medium"><T k="dev.decisions.draft" /></summary>
          <p className="mt-1.5 select-all rounded-lg border border-line p-3" dir="auto">{card.draft}</p>
        </details>
      )}
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={i.title || `#${i.number}`}>
        {[...options, ""].map((o) => (
          <label key={o || "later"} className="cursor-pointer rounded-full border border-line px-3.5 py-1.5 font-medium has-[:checked]:border-link has-[:checked]:shadow-[inset_0_0_0_1px_var(--color-link)]">
            <input type="radio" className="me-1.5 accent-link" name={`c-${i.number}`} value={o} checked={(chosen?.choice ?? "") === o} onChange={() => put({ choice: o })} />
            {o ? <span dir="auto">{label(o)}</span> : <span className="font-normal text-muted"><T k="dev.decisions.later" /></span>}
            {o && o === card?.recommendation && <span className={`ms-1.5 text-xs ${card.claude ? "text-muted" : "font-semibold text-[#1d6b4c]"}`}><T k={card.claude ? "dev.decisions.suggested" : "dev.decisions.recommended"} /></span>}
          </label>
        ))}
      </div>
      <textarea className="ph-no-capture w-full resize-y rounded-lg border border-line bg-transparent px-3 py-2 text-base" rows={2} dir="auto" maxLength={4000}
        placeholder={t("dev.decisions.note")} value={chosen?.note ?? ""} onChange={(e) => put({ note: e.target.value })} />
    </section>
  );
}

export function DecisionBoard({ b }: { b: Board }) {
  const { t } = useText();
  const [choices, setChoices] = useState<Record<number, Choice>>({}), [who, setWho] = useState(""), [said, setSaid] = useState<"" | "copied" | "manual">(""), [text, setText] = useState("");
  // What this browser kept, only for the same commits. Read after the first paint, so the server's page and the browser's agree.
  useEffect(() => { setChoices(restore(b.items, read(KEY, {}))); setWho(String(read(WHO, ""))); }, [b.items]);
  const change = (number: number, c: Choice) => setChoices((all) => { const next = { ...all, [number]: c }; keep(KEY, next); return next; });
  const shown = useMemo(() => b.items.filter((i) => !who || i.assigned.some((a) => a.toLowerCase() === who)), [b.items, who]);
  const done = shown.filter((i) => answers(choices[i.number], i) && choices[i.number].choice).length;
  const take = () => setChoices((all) => {
    const next = { ...all };
    for (const i of shown) if (i.card?.recommendation && i.group === "decide" && !(answers(next[i.number], i) && next[i.number].choice)) next[i.number] = { sha: shaOf(i), card: cardKeyOf(i), choice: i.card.recommendation, note: answers(next[i.number], i) ? next[i.number].note : "", settled: answers(next[i.number], i) ? next[i.number].settled : [] };
    keep(KEY, next);
    return next;
  });
  const copy = async () => {
    const json = JSON.stringify(copied(b, shown, choices, who || null, new Date()), null, 2);
    setText(json);
    try { await navigator.clipboard.writeText(json); setSaid("copied"); } catch { setSaid("manual"); }
  };
  const forget = () => { try { localStorage.removeItem(KEY); } catch { /* storage is blocked */ } setChoices({}); setText(""); setSaid(""); };
  const people = [...new Set([...b.trusted, ...b.items.flatMap((i) => i.assigned.map((a) => a.toLowerCase()))])].sort();
  return (
    <div className="ph-no-capture grid gap-5">
      <p className="text-base text-muted">{t("dev.read", { when: `\u2068${new Date(b.at).toISOString().slice(0, 16).replace("T", " ")} UTC\u2069` })}</p>
      <label className="flex flex-wrap items-center gap-2 text-base">
        <T k="dev.decisions.who" />
        <select className="rounded-lg border border-line bg-surface px-2 py-1" value={who} onChange={(e) => { setWho(e.target.value); keep(WHO, e.target.value); }}>
          <option value="">{t("dev.decisions.everyone")}</option>
          {people.map((p) => <option key={p} value={p}>{t("dev.decisions.mine", { who: p })}</option>)}
        </select>
      </label>
      {b.cut && <p className="text-base text-muted"><T k="dev.decisions.cut" /></p>}
      {shown.length === 0 && <p className="rounded-xl border border-line bg-surface p-5"><T k="dev.decisions.none" /></p>}
      {GROUPS.map((g) => {
        const some = shown.filter((i) => i.group === g);
        return some.length > 0 && (
          <section key={g} id={g} className="grid gap-4">
            <h2 className="text-2xl font-semibold">{t(`dev.decisions.group.${g}`)} <span className="text-muted">{some.length}</span></h2>
            {some.map((i) => <Card key={i.number} i={i} c={choices[i.number]} set={(c) => change(i.number, c)} />)}
          </section>
        );
      })}
      {said === "manual" && <textarea readOnly dir="ltr" className="h-64 w-full rounded-lg border border-line bg-surface p-3 font-mono text-sm" value={text} onFocus={(e) => e.target.select()} aria-label={t("dev.decisions.manual")} />}
      <div className="fixed inset-x-0 bottom-0 z-10 flex flex-wrap items-center justify-center gap-3 border-t border-line bg-surface px-4 py-3 text-base">
        <span className="min-w-36 text-muted">{t("dev.decisions.decided", { done, all: shown.length })}</span>
        {shown.some((i) => i.card?.recommendation && i.group === "decide") && <button type="button" className="rounded-lg border border-line px-4 py-2 font-semibold text-link" onClick={take}><T k="dev.decisions.take" /></button>}
        <button type="button" className="rounded-lg bg-ink px-4 py-2 font-semibold text-page" onClick={copy}><T k="dev.decisions.copy" /></button>
        <button type="button" className="px-2 py-2 text-muted underline" onClick={forget}><T k="dev.decisions.forget" /></button>
        {said && <span role="status" className="w-full text-center text-sm">{t(said === "copied" ? "dev.decisions.copied" : "dev.decisions.manual")}</span>}
      </div>
    </div>
  );
}
