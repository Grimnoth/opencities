"use client";
import { useMemo, useState } from "react";
import { type Listed, plain, REPO } from "@/lib/brand";
import { buildersOf, type OpenCity, type Part } from "@/lib/cities";
import { localeOf } from "@/lib/language";
import { contributePrompt, ideaPrompt } from "@/lib/prompts";
import { useAllClaims } from "./claims";
import { Copy } from "./copy";
import { useText } from "./text";

const BUTTON = "flex min-h-11 items-center justify-center rounded-lg border border-line px-4 text-base font-semibold hover:bg-surface";
const FIELD = "h-12 w-full min-w-0 rounded-lg border border-line bg-page px-3 text-base placeholder:text-muted";
/** How many cities show at first. */
const SOME = 12;

type StillOpenProps = { open: OpenCity[]; parts: Part[]; /** The part of the world shown, if not all of them. */ part: number | null; onPart: (k: number | null) => void; chosen: number | null; onChoose: (i: number | null) => void };
/** The large cities that nobody has built yet, each with a way to claim it and a prompt to build it. */
export function StillOpen({ open, parts, part, onPart, chosen, onChoose }: StillOpenProps) {
  const text = useText(), { t, language } = text, locale = localeOf(language), [asked, setAsked] = useState(""), [all, setAll] = useState(false), q = plain(asked.trim());
  const found = open.map((c, i) => ({ ...c, i })).filter((c) => (q ? plain(`${c.name} ${c.region}`).includes(q) : part === null || c.part === part)), few = found.slice(0, all ? undefined : SOME);
  const shown = chosen !== null && !few.some((c) => c.i === chosen) ? [{ ...open[chosen], i: chosen }, ...few] : few;
  // Every claim counts here, also one that shares its name with a place on the map. Until they are known, no city is called free.
  const claims = useAllClaims(), builders = useMemo(() => buildersOf(open, claims ?? []), [open, claims]);
  /** One of the cities that nobody is building. */
  const pick = () => { const nobody = open.flatMap((_, i) => (builders[i] ? [] : [i])); setAsked(""); onChoose(nobody[Math.floor(Math.random() * nobody.length)] ?? null); };
  const people = new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 });
  return (
    <div className="grid gap-4 pt-5">
      <div className="flex flex-wrap gap-2">
        <input type="search" value={asked} onChange={(e) => { setAsked(e.target.value); onChoose(null); }} placeholder={t("open.find")} aria-label={t("open.find")} autoComplete="off" className={`${FIELD} ph-no-capture flex-1 basis-52`} />
        <button onClick={pick} disabled={claims === undefined} className="disabled:opacity-60 flex min-h-12 items-center rounded-lg bg-[#f3c56b] px-4 text-base font-semibold whitespace-nowrap text-black hover:brightness-105 max-sm:grow max-sm:justify-center">{t("open.pick")}</button>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {parts.map((p, k) => (
          <button key={p.code} aria-pressed={part === k} onClick={() => { setAsked(""); setAll(false); onChoose(null); onPart(part === k ? null : k); }} className={`grid gap-1.5 rounded-lg border p-3 text-start text-base ${part === k ? "border-[#f3c56b] outline-2 outline-[#f3c56b]" : "border-line hover:bg-surface"}`}>
            <span className="font-semibold">{t(`part.${p.code}`)}</span>
            <span aria-hidden className="h-1.5 overflow-hidden rounded-full bg-line"><span className="block h-full rounded-full bg-[#f3c56b]" style={{ width: `${(100 * p.lit) / p.all}%` }} /></span>
            <span className="text-sm text-muted">{t("open.lit", { seen: p.lit, all: p.all })}</span>
          </button>
        ))}
      </div>
      <ol className="grid gap-1">
        {shown.map((c) => {
          const on = c.i === chosen, by = builders[c.i], full = [c.name, c.region].filter(Boolean).join(", "), size = Math.round(12 + 6 * Math.sqrt(c.people));
          return (
            <li key={c.i} className={`scroll-mt-[46svh] rounded-lg min-[900px]:scroll-mt-20 ${on ? "bg-surface outline-2 outline-[#f3c56b]" : "hover:bg-surface"}`}>
              <button aria-expanded={on} onClick={() => onChoose(on ? null : c.i)} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-start">
                <span aria-hidden className="grid w-12 shrink-0 place-items-center"><span className={`rounded-full border-2 ${by ? "border-[#e0a93b] bg-[#f3c56b]/60" : "border-[#4c8fd6] bg-[#4c8fd6]/15"}`} style={{ width: size, height: size }} /></span>
                <span className="min-w-0 flex-1"><span className="block font-semibold break-words">{c.name}</span>{(by || c.region) && <span className="block text-base break-words text-muted">{by ? t("claims.by", { user: by.user }) : c.region}</span>}</span>
                <span className="font-semibold tabular-nums">{people.format(c.people * 1e6)}</span>
              </button>
              {on && <div className="grid gap-3 px-3 pb-4 text-base">
                {claims === undefined ? <p role="status">{t("open.checking")}</p> : by ? <a href={by.url} target="_blank" rel="noopener noreferrer" className={`${BUTTON} justify-self-start bg-page`}>{by.name} · {t("claims.by", { user: by.user })}</a> : <>
                  {claims ? <p>{t("open.free", { name: c.name })}</p> : <p><a href={`${REPO}/issues`} target="_blank" rel="noopener noreferrer" className="text-link underline">{t("open.unsure")}</a></p>}
                  <a href={`${REPO}/issues/new?template=place.yml&title=${encodeURIComponent(full)}&name=${encodeURIComponent(full)}`} target="_blank" rel="noopener noreferrer" className={`${BUTTON} justify-self-start bg-page`}>{t("open.claim", { name: c.name })}</a>
                  <p className="text-muted">{t("open.claims")}</p>
                  <h3 className="pt-1 text-lg font-semibold">{t("with.ai")}</h3>
                  <Copy text={contributePrompt(text, { missing: full })} label={t("copy.prompt")} color="bg-[#0059d1] text-white hover:brightness-110" />
                </>}
              </div>}
            </li>
          );
        })}
      </ol>
      {!shown.length && <p>{t("open.none")}</p>}
      {few.length < found.length && <button onClick={() => setAll(true)} className={BUTTON}>{t("open.more")}</button>}
    </div>
  );
}

const CODE = `<div id="city" style="height: 500px"></div>
<script type="module">
  import { mountCity } from "https://opencities.dev/opencities.js";
  mountCity("#city", { place: "us/chicago" });
</script>`;
/** Ideas for apps, each in a place that suits it. */
export const IDEAS = [["with.1", "us/boston"], ["with.2", "nl/amsterdam"], ["with.3", "gb/london"], ["with.4", "fr/paris"], ["with.5", "hu/budapest"], ["with.6", "jp/tokyo"]] as const;

/** How to put a city into an app: a few lines of code, some ideas, and a prompt that says what to build. */
export function BuildWith({ places, onIdea }: { places: Map<string, Listed>; onIdea: (id: string) => void }) {
  const text = useText(), { t } = text, ideas = IDEAS.filter(([, id]) => places.has(id)), [idea, setIdea] = useState<string | null>(null), [where, setWhere] = useState<string | null>(null), ask = useState(() => ({ box: null as HTMLDivElement | null }))[0];
  const what = idea ?? (ideas[0] ? t(ideas[0][0]) : ""), place = where ?? (ideas[0] ? places.get(ideas[0][1])!.name : "");
  return (
    <div className="grid gap-4 pt-5 text-base">
      <p className="text-lg">{t("with.three")}</p>
      <Copy text={CODE} label={t("with.code")} title="HTML" />
      <h2 className="pt-3 text-3xl">{t("with.ideas")}</h2>
      <p className="text-muted">{t("with.ideas.about")}</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {ideas.map(([k, id]) => {
          const p = places.get(id)!, on = what === t(k);
          return (
            <button key={k} aria-pressed={on} onClick={() => { setIdea(t(k)); setWhere(p.name); onIdea(id); ask.box?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }} className={`group relative isolate flex min-h-32 flex-col justify-end gap-0.5 overflow-hidden rounded-lg bg-[#15202b] p-3 text-start text-white ${on ? "outline-3 outline-offset-2 outline-[#f3c56b]" : ""}`}>
              {p.picture && <img src={`/places/${id}/preview-small.webp`} alt="" loading="lazy" className="absolute inset-0 -z-10 size-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none" />}
              <span className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 to-black/20" />
              <span className="leading-tight font-semibold">{t(k)}</span><span className="text-sm text-white/80">{p.name}</span>
            </button>
          );
        })}
      </div>
      <h2 className="pt-3 text-3xl">{t("with.ai")}</h2>
      <div ref={(x) => { ask.box = x; }} className="ph-no-capture grid gap-3">
        <label className="grid gap-1.5 font-semibold">{t("with.want")}<input value={what} onChange={(e) => setIdea(e.target.value)} autoComplete="off" className={`${FIELD} font-normal`} /></label>
        <label className="grid gap-1.5 font-semibold">{t("with.city")}<input value={place} onChange={(e) => setWhere(e.target.value)} autoComplete="off" className={`${FIELD} font-normal`} /></label>
        <Copy text={ideaPrompt(text, what, place)} label={t("copy.prompt")} color="bg-[#0059d1] text-white hover:brightness-110" />
      </div>
    </div>
  );
}
