"use client";
import { useEffect, useRef, useState } from "react";
import { FITS, NOTE, type Reported, REPORTS, type Tag, TAGS } from "@/lib/report";
import { useText } from "./text";

export const Icon = ({ path, size = 22 }: { path: string; size?: number }) => <svg className="shrink-0" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={path} /></svg>;
export const FLAG = "M5 21V4h13l-2.500 4.500L18 13H5", TICK = "M5 12.500l4.500 4.500L19 7.500";

type Outcome = "sent" | "already" | "often" | "failed";
export async function send(id: string, place: string, on: string, tags: Tag[], note?: string): Promise<Outcome> {
  try {
    const r = await fetch("/api/reports", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, place, on, tags, note, version: /^[0-9a-f]{40}$/.test(process.env.LIVE_COMMIT ?? "") ? process.env.LIVE_COMMIT : "" }), signal: AbortSignal.timeout(20_000) });
    return r.status === 202 ? "sent" : r.status === 409 ? "already" : r.status === 429 ? "often" : "failed";
  } catch { return "failed"; }
}

/** One answer for each place, asked for when the first of its buildings is opened. What this visitor sent is added here, because the answer is a few minutes old. */
const asked = new Map<string, Promise<Reported>>();
const ask = (place: string) => { let a = asked.get(place); if (!a) asked.set(place, (a = fetch(`/api/reports/${place}`).then((r) => (r.ok ? r.json() : {})).catch(() => ({})))); return a; };
/** What people reported about a building, the most often first, and a way to add what this visitor just sent. */
export function useReported(place: string, on: string): { list: [Tag, number][]; /** What the prompt can name. */ known: Tag[]; add: (tags: Tag[]) => void } {
  const [all, setAll] = useState<{ on: string; n: Partial<Record<Tag, number>> } | null>(null);
  useEffect(() => { if (!REPORTS) return; let here = true; void ask(place).then((r) => { if (here) setAll({ on, n: r[on] ?? {} }); }); return () => { here = false; }; }, [place, on]);
  const add = (tags: Tag[]) => void ask(place).then((r) => { const n = { ...r[on] }; for (const t of tags) n[t] = (n[t] ?? 0) + 1; r[on] = n; setAll({ on, n }); });
  const list = all?.on === on ? TAGS.flatMap((t): [Tag, number][] => (all.n[t] ? [[t, all.n[t]]] : [])).sort((a, b) => b[1] - a[1]) : [];
  return { list, known: list.flatMap(([t]) => (t === "other" ? [] : [t])), add };
}

/** What people reported about this building. Whoever sees it too taps it, which sends the same report. Give it a `key` for each building. */
export function ReportedHere({ place, on, list, known, add }: { place: string; on: string } & ReturnType<typeof useReported>) {
  const { t } = useText(), [state, setState] = useState<"" | "busy" | Outcome>(""), id = useRef("");
  if (!list.length) return null;
  const agree = async (tag: Tag) => { id.current = crypto.randomUUID(); setState("busy"); const got = await send(id.current, place, on, [tag]); if (got === "sent") add([tag]); setState(got); };
  return (
    <section aria-labelledby="reported-title" className="grid gap-2.5 rounded-lg bg-[#e4eefa] p-4 text-[#0f2f57]">
      <h3 id="reported-title" className="flex items-center gap-2 text-lg leading-snug font-semibold"><Icon path={FLAG} size={20} />{t("reported.title")}</h3>
      <div className="flex flex-wrap gap-2">
        {list.map(([tag, n]) => tag === "other" ? <span key={tag} className="flex min-h-11 items-center gap-2 px-1 text-base font-medium">{t("report.other")}<b className="tabular-nums">{n}</b></span> : <button key={tag} disabled={state === "busy" || state === "sent" || state === "already"} onClick={() => void agree(tag)} className="flex min-h-11 items-center gap-2 rounded-lg border border-[#1d5fae]/40 bg-white px-3.5 text-base font-medium enabled:hover:border-[#1d5fae]">{t(`report.${tag}`)}<b className="tabular-nums">{n}</b></button>)}
      </div>
      {known.length > 0 && <p role="status" className="text-[15px]">{t(state === "" || state === "busy" ? "reported.too" : `report.${state}`)}</p>}
    </section>
  );
}

/** "Report what's wrong": someone taps what applies and sends it. Give it a `key` for each building, so a report never moves to the next one. */
export function ReportWrong({ place, on, onSent }: { place: string; on: string; onSent: (tags: Tag[]) => void }) {
  const { t } = useText(), [step, setStep] = useState<"closed" | "open" | "sending" | Outcome>("closed"), [tags, setTags] = useState<Tag[]>([]), [note, setNote] = useState(""), other = tags.includes("other");
  const form = useRef<HTMLElement>(null), opener = useRef<HTMLButtonElement>(null), thanks = useRef<HTMLParagraphElement>(null), id = useRef(""), was = useRef(step);
  // What had the focus goes away with each step, so the focus moves along.
  useEffect(() => {
    if (was.current === "closed" && step === "open") form.current?.focus();
    if (was.current !== "closed" && step === "closed") opener.current?.focus();
    if (step === "sent" || step === "already") thanks.current?.focus();
    was.current = step;
  }, [step]);
  if (!REPORTS) return null;
  if (step === "sent" || step === "already") return <p ref={thanks} tabIndex={-1} role="status" className="flex min-h-16 items-center gap-2.5 rounded-lg bg-[#e3f1ea] px-5 text-lg font-semibold text-[#0f4a33] outline-none"><Icon path={TICK} />{t(`report.${step}`)}</p>;
  if (step === "closed") return (
    <button ref={opener} onClick={() => { id.current = crypto.randomUUID(); setTags([]); setNote(""); setStep("open"); }} className="flex min-h-16 items-center justify-center gap-2.5 rounded-lg bg-[#1d5fae] px-5 text-xl font-semibold tracking-tight text-white hover:brightness-110">
      <Icon path={FLAG} />{t("report")}
    </button>
  );
  const busy = step === "sending";
  const press = async () => { setStep("sending"); const got = await send(id.current, place, on, tags, other ? note : undefined); if (got === "sent") onSent(tags); setStep(got); };
  return (
    <section ref={form} tabIndex={-1} aria-labelledby="report-title" className="grid gap-3 rounded-lg border border-line bg-surface p-4 outline-none">
      <h3 id="report-title" className="text-lg leading-snug font-semibold">{t("report.title")}</h3>
      <div className="flex flex-wrap gap-2">
        {FITS.building.map((tag) => {
          const chosen = tags.includes(tag);
          return <button key={tag} aria-pressed={chosen} disabled={busy} onClick={() => setTags(chosen ? tags.filter((x) => x !== tag) : [...tags, tag])} className={`flex min-h-11 items-center gap-1.5 rounded-lg border px-3.5 text-base font-medium ${chosen ? "border-[#1d5fae] bg-[#1d5fae] text-white" : "border-line bg-page hover:border-ink"}`}>{chosen && <Icon path={TICK} size={16} />}{t(`report.${tag}`)}</button>;
        })}
      </div>
      {other && <label className="grid gap-1.5">
        <span className="font-semibold">{t("report.note")}</span>
        <textarea autoFocus rows={3} maxLength={NOTE} value={note} disabled={busy} onChange={(e) => setNote(e.target.value)} aria-describedby="report-note" className="ph-no-capture w-full resize-none rounded-lg border border-line bg-page px-3 py-2 text-base" />
        <span id="report-note" className="text-[15px] text-muted">{t("report.note.who")}</span>
      </label>}
      {(step === "failed" || step === "often") && <p role="alert">{t(`report.${step}`)}</p>}
      <div className="flex gap-2">
        <button onClick={() => setStep("closed")} disabled={busy} className="min-h-12 rounded-lg border border-line bg-page px-5 font-semibold hover:border-ink">{t("ride.cancel")}</button>
        <button onClick={() => void press()} disabled={busy || !tags.length || (other && !note.trim())} className="min-h-12 flex-1 rounded-lg bg-ink px-5 font-semibold text-page hover:opacity-85 disabled:opacity-40">{t(busy ? "report.sending" : "report.send")}</button>
      </div>
    </section>
  );
}
