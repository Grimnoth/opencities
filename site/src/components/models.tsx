"use client";
import { useState } from "react";
import type { Listed } from "@/lib/brand";
import type { Models as Data } from "@/lib/helpers";
import { localeOf } from "@/lib/language";
import { useText } from "./text";

const MOST = 12;
/** A tool signs with only its own name when it doesn't say which model it runs. */
const BARE = new Set(["Claude", "Codex", "Gemini", "Grok"]);
type Props = { data: Data; of: (ids: string[]) => Listed[]; company: string | null; onCompany: (c: string | null) => void; chosen: string | null; onChoose: (name: string | null) => void; onPlace: (p: Listed) => void; onHint: (id: string | null) => void };

/** The AI models that signed merged work, one row each, with a filter for the company that makes them. */
export function Models({ data, of, company, onCompany, chosen, onChoose, onPlace, onHint }: Props) {
  const { t, count, language } = useText(), [number] = useState(() => new Intl.NumberFormat(localeOf(language)));
  const companies = [...new Set(data.list.map((m) => m.company))], shown = data.list.filter((m) => !company || m.company === company), most = data.list[0]?.merged ?? 1;
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {[null, ...companies].map((c) => <button key={c ?? ""} aria-pressed={c === company} onClick={() => onCompany(c)} className={`min-h-11 rounded-full border px-4 text-base font-medium ${c === company ? "border-[#f3c56b] bg-[#f3c56b] text-black" : "border-line hover:bg-surface"}`}>{c ?? t("kind.all")}</button>)}
      </div>
      <ol className="grid gap-1">
        {shown.map((m) => {
          const on = m.name === chosen, places = of(m.places);
          return (
            <li key={m.name} className={`rounded-lg ${on ? "bg-surface outline-2 outline-[#f3c56b]" : "hover:bg-surface"}`}>
              <button aria-expanded={on} onClick={() => onChoose(on ? null : m.name)} className="flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-start sm:px-3">
                <span className={`grid size-9 shrink-0 place-items-center rounded-full font-semibold tabular-nums ${m.rank === 1 ? "bg-[#f3c56b] text-black" : ""}`}>{number.format(m.rank)}</span>
                <span className="grid min-w-0 flex-1 gap-1.5">
                  <span className="flex flex-wrap items-baseline justify-between gap-x-3 font-semibold"><span className="min-w-0 break-words" dir="auto">{m.name}</span><span className="tabular-nums">{number.format(m.merged)}</span></span>
                  <span className="text-base text-muted">{m.company}{BARE.has(m.name) && ` · ${t("models.unnamed")}`}</span>
                  <span aria-hidden className="h-1.5 overflow-hidden rounded-full bg-line"><span className="block h-full rounded-full bg-[#f3c56b]" style={{ width: `${Math.max(1, (100 * m.merged) / most)}%` }} /></span>
                </span>
              </button>
              {on && <div className="grid gap-2 px-3 pb-3 text-base">
                <p>{t("models.merged", { count: number.format(m.merged) })}<br />{t("models.people", { count: number.format(m.people) })}{places.length > 0 && <><br />{count("leaders.places", places.length)}</>}</p>
                <ul className="flex flex-wrap gap-2">
                  {places.slice(0, MOST).map((p) => <li key={p.id}><button onClick={() => onPlace(p)} onPointerEnter={() => onHint(p.id)} onPointerLeave={() => onHint(null)} className="flex min-h-11 items-center gap-2 overflow-hidden rounded-lg border border-line bg-page pe-3 font-medium hover:border-ink">{p.picture && <img src={`/places/${p.id}/preview-small.webp`} alt="" loading="lazy" className="h-11 w-14 object-cover" />}<span className={p.picture ? "" : "ps-3"}>{p.name}</span></button></li>)}
                </ul>
              </div>}
            </li>
          );
        })}
      </ol>
      <div className="grid gap-1.5 rounded-lg border border-line p-4 text-base">
        <p className="font-semibold">{t("models.silent", { count: number.format(data.silent), total: number.format(data.total) })}</p>
        <p className="text-muted">{t("models.sign")}</p>
      </div>
    </>
  );
}
