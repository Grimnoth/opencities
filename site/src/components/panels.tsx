"use client";
import { Fragment, useEffect, useState } from "react";
import type { Picked } from "opencities/engine";
import { nowIn, openNow, readHours } from "opencities/hours";
import { type About, aboutBuilding, mapPage, web } from "@/lib/about";
import { type Listed, SITE } from "@/lib/brand";
import { T, useText } from "./text";
import { type Key, localeOf, pathOf, unitsOf } from "@/lib/language";
import { KINDS, kindOf } from "@/lib/kind";
import { contributePrompt, usePrompt } from "@/lib/prompts";
import { Copy, CopyLine, Share } from "./copy";
import { ReportedHere, ReportWrong, useReported } from "./report";
import { Hours, useOpen } from "./hours";
import { Exa, useFound } from "./more";
import { ModelBy } from "./makers";
import { Challenge } from "./challenge";
import { Claims, useClaims } from "./claims";
import { StillOpen } from "./still-open";
import { MostWanted } from "./wish";
import { REPORTS } from "@/lib/report";
import type { Target } from "./finds";
import { ReportedList } from "./reported";

const H = ({ children }: { children: React.ReactNode }) => <h2 className="text-[2.5rem] leading-none max-sm:text-[2rem]">{children}</h2>;

/** Copy one prompt, paste it into your agent. */
const Prompt = ({ title, text }: { title: string; text: string }) => {
  const { t } = useText();
  return <>
    <H>{title}</H>
    <p className="text-lg">{t("paste")}</p>
    <Copy label={t("copy.prompt")} text={text} />
  </>;
};
type ContributeProps = { subject: string; places: Listed[]; /** Chooses a wanted city to build. */ onPick: (name: string) => void; /** The cities still open, once their tab has been opened. */ still: Omit<React.ComponentProps<typeof StillOpen>, "onBuild"> | null; tab: ContributeTab; onTab: (tab: ContributeTab) => void; /** Goes to a building that visitors reported. */ onOpen: (to: Target) => void };
export type ContributeTab = "prompt" | "open" | "reported";
/** The prompt, and beside it the large cities to use it for. Names no city unless someone chose or searched for a missing one, so adding and improving both stay open. */
export const ContributePanel = ({ subject, places, onPick, still, tab, onTab, onOpen }: ContributeProps) => {
  const text = useText(), { t } = text, claims = useClaims(places), open = tab === "open";
  return <>
    <H>{subject && tab === "prompt" ? t("build.title", { name: subject }) : t("contribute")}</H>
    <div role="tablist" className="flex flex-wrap gap-x-6 border-b border-line max-sm:gap-x-4">
      {([["prompt", "copy.title"], ["open", "open.tab"], ...(REPORTS ? [["reported", "reported.tab"] as const] : [])] as const).map(([k, words]) => <button key={k} role="tab" aria-selected={k === tab} onClick={() => onTab(k)} className={`-mb-px min-h-11 border-b-3 text-lg font-semibold ${k === tab ? "border-[#f3c56b]" : "border-transparent text-muted hover:border-line"}`}>{t(words)}</button>)}
    </div>
    {/* It loads with the panel, so it is there when its tab opens and doesn't push the cities below it down. */}
    <MostWanted most={5} onPick={onPick} claims={claims} className={`rounded-lg border border-line p-1.5 ${open ? "" : "hidden"}`} />
    {tab === "reported" ? <ReportedList places={places} onOpen={onOpen} /> : open ? still && <StillOpen {...still} onBuild={onPick} /> : <>
      <Challenge places={places} /><Claims claims={claims} />
      <p className="text-lg">{t("paste")}</p>
      <Copy label={t("copy.prompt")} text={contributePrompt(text, { missing: subject })} />
    </>}
  </>;
};
export const UsePanel = ({ place }: { place: Listed }) => { const text = useText(); return <><Prompt title={text.t("use")} text={usePrompt(text, place)} /><Connect /></>; };
/** A button to our page in Claude's directory, and one line for each other app, so that people can add our MCP server to it. No logo of Claude: Anthropic has to approve that first. */
const SERVER = `${SITE}/api/mcp`, LISTED = "https://claude.ai/directory/opencities-3d", Connect = () => {
  const { t } = useText();
  return (
    <section className="grid gap-4 border-t border-line pt-5">
      <div className="grid gap-2"><h2 className="text-3xl leading-none">{t("connect")}</h2><p className="text-lg">{t("connect.how")}</p></div>
      <div className="grid gap-1.5">
        <h3 className="font-semibold">Claude</h3>
        <p>{t("connect.claude")}</p>
        <a href={LISTED} target="_blank" rel="noopener noreferrer" className="flex min-h-14 items-center justify-center gap-2.5 rounded-lg bg-ink px-5 text-[19px] font-semibold tracking-tight text-page hover:opacity-85">
          {t("connect.add")}
          <svg className="shrink-0 rtl:-scale-x-100" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M7 17 17 7M8 7h9v9" /></svg>
        </a>
      </div>
      <CopyLine name="Claude Code" text={`claude mcp add --transport http opencities ${SERVER}`} />
      <CopyLine name="Codex" text={`codex mcp add opencities --url ${SERVER}`} />
      <CopyLine name={t("connect.other")} text={SERVER}>{t("connect.where")}</CopyLine>
    </section>
  );
};

const ORDER = ["year", "height", "floors", "renovated", "material"], HIDDEN = ["architect", "style"], FACTS = new Set([...ORDER, "use", "address", "elevation"]), SOME = 5;

export function PickedPanel({ picked, place, onMakers, children }: { picked: Picked; place: Listed; /** Opens the list of everyone who built the place. */ onMakers?: () => void; /** How the tour is going, on the page of a landmark. */ children?: React.ReactNode }) {
  const text = useText(), { t } = text;
  if (picked.type === "business") {
    const b = picked.business;
    return (
      <>
        <H>{b.name}</H>
        <Rows rows={[[t("fact.type"), b.category], [t("fact.address"), b.address], [t("fact.hours"), b.hours], [t("fact.checked"), b.checked]]} />
        <p className="flex flex-wrap gap-x-5"><Out href={b.website}>{t("fact.website")}</Out><Out href={b.source}>{t("fact.source")}</Out></p>
      </>
    );
  }
  if (picked.type === "sight") return <Fragment key={picked.id}>{children}<Wild picked={picked} place={place} /></Fragment>;
  if (picked.site) return <Site key={picked.id} picked={picked} place={place} />;
  return <Fragment key={picked.id}>{children}<Building picked={picked} place={place} onMakers={onMakers} /></Fragment>;
}

type Row = { k: string; v: string; from?: { source: string; checked?: string; /** Who recorded it, where that has to be said. */ by?: string } };
const Known = ({ rows }: { rows: Row[] }) => {
  const { t } = useText();
  return (
    <dl className="divide-y divide-line border-y border-line">
      {rows.map(({ k, v, from }) => (
        <div key={k} className="flex items-baseline gap-3 py-2">
          <dt className="label w-24 shrink-0 text-muted capitalize">{FACTS.has(k) ? t(`fact.${k}` as Key) : k}</dt>
          <dd className="min-w-0 flex-1 leading-snug font-semibold wrap-anywhere first-letter:uppercase">{v}</dd>
          {from && <dd className={from.by ? "max-w-[55%] text-end text-[15px] leading-snug" : "shrink-0 text-base"} title={from.checked && t("fact.when", { date: from.checked })}><Out href={from.source}>{from.by ?? t("fact.source")}</Out></dd>}
        </div>
      ))}
    </dl>
  );
};

/** The page of a park's peak or waterfall, laid out like a building's. */
function Wild({ picked: { id, sight: s }, place }: { picked: Extract<Picked, { type: "sight" }>; place: Listed }) {
  const text = useText(), { t, language } = text, [about, setAbout] = useState<About | null>(null), found = useFound(place.id, id, Boolean(about)), reported = useReported(place.id, id);
  useEffect(() => { let here = true; void aboutBuilding(place.id, id).then((a) => { if (here) setAbout(a); }); return () => { here = false; }; }, [place.id, id]);
  const meters = (n: number) => `${new Intl.NumberFormat(localeOf(language)).format(n)} ${unitsOf(language)[0]}`, site = web(about?.website);
  const rows: Row[] = [...(s.height ? [{ k: "height", v: meters(s.height) }] : []), ...(s.elevation ? [{ k: "elevation", v: meters(s.elevation) }] : [])];
  return (
    <>
      <div className="grid gap-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0"><H>{s.name}</H></div>
          <Share url={`${SITE}${pathOf(place.id)}?building=${id}`} title={`${s.name}, ${place.name}`} />
        </div>
        <p className="text-muted">{[s.names?.[language], t(`sight.${s.kind}`)].filter(Boolean).join(" · ")}</p>
      </div>
      <Exa found={found} sight />
      {rows.length > 0 && <Known rows={rows} />}
      <p className="flex flex-wrap gap-2">
        {site && <Go href={site}>{t("fact.website")}</Go>}
        <Go href={`https://www.google.com/maps/search/?${new URLSearchParams({ api: "1", query: `${s.name}, ${place.english ?? place.name}` })}`}>{t("link.google")}</Go>
      </p>
      <ReportedHere key={`reported ${id}`} place={place.id} on={id} {...reported} />
      <ReportWrong key={id} place={place.id} on={id} onSent={reported.add} />
      <Copy fold color="bg-[#f3c56b] text-black hover:brightness-110" label={t(reported.known.length ? "improve.sight.fix" : "improve.sight")} text={contributePrompt(text, { place, building: { id, name: s.name, at: s.at }, reported: reported.known.map((tag) => t(`report.${tag}`)) })} />
      <p className="-mt-2 text-[15px] text-muted">{t("paste.building")}</p>
      <p className="text-[15px]"><Out href={mapPage(id)}>OpenStreetMap</Out></p>
    </>
  );
}

function Site({ picked: { facts, edit, id, at }, place }: { picked: Extract<Picked, { type: "building" }>; place: Listed }) {
  const { t } = useText(), named = edit?.name ?? facts.name, name = named ?? t("site");
  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0"><H>{name}</H></div>
        <Share url={`${SITE}${pathOf(place.id)}?building=${id}`} title={`${name}, ${place.name}`} />
      </div>
      <p>{t("site.note")}</p>
      <p className="flex flex-wrap gap-2">
        <Go href={`https://www.google.com/maps/search/?${new URLSearchParams({ api: "1", query: named ? `${named}, ${place.name}` : at.join(",") })}`}>{t("link.google")}</Go>
      </p>
      <p className="text-[15px]"><Out href={mapPage(id)}>OpenStreetMap</Out></p>
    </>
  );
}

/** Kinds of building that anyone may usually walk into, so the prompt may offer to build their inside. Never homes, hotels, offices or schools. */
const PUBLIC = /^(museum|gallery|library|church|cathedral|basilica|chapel|mosque|temple|synagogue|shrine|place_of_worship|train_station|townhall|theatre|arts_centre)$/;

/** What Exa finds, the key facts, what is inside and where to go next. What isn't known is left out. */
function Building({ picked: { facts: f, edit, id, at }, place, onMakers }: { picked: Extract<Picked, { type: "building" }>; place: Listed; onMakers?: () => void }) {
  const text = useText(), { t, language } = text, [about, setAbout] = useState<About | null>(null), [all, setAll] = useState(false), open = useOpen(), found = useFound(place.id, id, Boolean(about && (f.name || about.address))), reported = useReported(place.id, id);
  useEffect(() => { let here = true; void aboutBuilding(place.id, id).then((a) => { if (here) setAbout(a); }); return () => { here = false; }; }, [place.id, id]);
  const a = about ?? {}, given = edit?.facts ?? {}, named = edit?.name ?? f.name, name = named ?? a.address ?? t("unnamed");
  const use = kindOf(f.use, text);
  // Only what a contributor checked and the year in the city's own records or on the map, each with its source. Everything else about a building comes from Exa when someone opens it, in their language.
  const { built } = a, recorded: Row[] = built && !given.year ? [{ k: "year", v: built.about ? t("fact.around", { year: built.year }) : `${built.year}`, from: { source: built.url ?? mapPage(id), checked: built.read, by: built.by ?? "OpenStreetMap" } }] : [];
  const rows = [...recorded, ...[...new Set([...ORDER, ...Object.keys(given)])].filter((k) => k in given && !HIDDEN.includes(k)).map((k): Row => ({ k, v: `${given[k].value}${k === "height" ? ` ${unitsOf(language)[0]}` : ""}`, from: given[k] }))];
  const said = found && found !== "busy" && (found.about || found.surprise || found.story || found.inside.length), week = readHours(a.hours), [today, minute] = a.zone ? nowIn(a.zone) : [0, 0], now = week && a.zone ? openNow(week, [today, minute]) : null, inside = a.inside ?? [], address = given.address ? undefined : a.address;
  const highlights = found && found !== "busy" && found.inside.length > 0, list = (shops: NonNullable<About["inside"]>) => (
    <ul className="grid gap-1">
      {shops.map((s, i) => (
        <li key={i} className="flex items-baseline justify-between gap-3">
          <span className="min-w-0 wrap-anywhere">{web(s.website) ? <Out href={web(s.website)!}>{s.name}</Out> : <span className="font-medium">{s.name}</span>}</span>
          <span className="shrink-0 text-end text-[15px] text-muted">{t(KINDS.includes(s.kind) ? (`shop.kind.${s.kind}` as Key) : "shop.kind.other")}</span>
        </li>
      ))}
    </ul>
  );
  const site = web(f.website) ?? a.website, under = [use, named ? address : undefined].filter(Boolean).join(" · ");
  return (
    <>
      <div className="grid gap-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0"><H>{name}</H></div>
          <Share url={`${SITE}${pathOf(place.id)}?building=${id}`} title={`${name}, ${place.name}`} />
        </div>
        {under && <p className="text-muted first-letter:uppercase">{under}</p>}
        {about && !under && !edit && found !== "busy" && !said && !rows.length && <p className="text-muted">{t("known.0")}</p>}
      </div>
      <ModelBy place={place} id={id} onOpen={onMakers} />
      <Exa found={found} />
      {rows.length > 0 && (
        <Known rows={rows} />
      )}
      {(week || a.entry) && (
        <section className="grid gap-1.5">
          <h3 className="label text-muted">{t("visit")}</h3>
          {a.entry && <p className="font-semibold">{t("fact.entry")}: {t(`entry.${a.entry}`)}</p>}
          {week && now && <details><summary className="cursor-pointer font-semibold">{open(now, today)}</summary><Hours week={week} today={today} className="pt-2" /></details>}
          {week && <p className="text-[15px] text-muted">{t("shop.source.hours")}</p>}
        </section>
      )}
      {/* The full list folds away when the best of what is inside is already shown. */}
      {inside.length > 0 && (highlights ? (
        <details><summary className="cursor-pointer font-semibold">{t("inside.all", { count: inside.length })}</summary><div className="pt-2">{list(inside)}</div></details>
      ) : (
        <section className="grid gap-1.5">
          <h3 className="label text-muted">{t("inside")}</h3>
          {list(all ? inside : inside.slice(0, SOME))}
          {inside.length > SOME && <button onClick={() => setAll(!all)} aria-expanded={all} className="min-h-11 justify-self-start font-medium text-link underline">{all ? t("inside.less") : t("inside.more", { count: inside.length })}</button>}
        </section>
      ))}
      <p className="flex flex-wrap gap-2">
        {site && <Go href={site}>{t("fact.website")}</Go>}
        <Go href={`https://www.google.com/maps/search/?${new URLSearchParams({ api: "1", query: named ? [named, a.address, place.name].filter(Boolean).join(", ") : at.join(",") })}`}>{t("link.google")}</Go>
        {a.record && <Go href={a.record}>{t("link.record")}</Go>}
      </p>
      <ReportedHere key={`reported ${id}`} place={place.id} on={id} {...reported} />
      <ReportWrong key={id} place={place.id} on={id} onSent={reported.add} />
      <Copy fold color="bg-[#f3c56b] text-black hover:brightness-110" label={t(reported.known.length ? "improve.fix" : "improve")} text={contributePrompt(text, { place, building: { id, name: named, at }, reported: reported.known.map((tag) => t(`report.${tag}`)), inside: Boolean(named) && PUBLIC.test(f.use ?? "") && !place.insides?.includes(id) })} />
      <p className="-mt-2 text-[15px] text-muted">{t("paste.building")}</p>
      {edit?.notes && <p>{edit.notes}</p>}
      <p className="flex flex-wrap gap-x-5 gap-y-1 text-[15px]">
        <Out href={mapPage(id)}>OpenStreetMap</Out>
        {edit?.shapeSources?.map((u) => <Out key={u} href={u}>{t("fact.shape", { site: new URL(u).hostname.replace("www.", "") })}</Out>)}
      </p>
    </>
  );
}

const Go = ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center rounded-lg border border-line px-4 font-medium hover:bg-surface">{children}</a>;
const Out = ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href} target="_blank" rel="noopener noreferrer" className="font-medium text-link underline">{children}</a>;
const Rows = ({ rows }: { rows: [string, string | undefined][] }) => {
  const known = rows.filter(([, v]) => v);
  return known.length ? <dl className="grid grid-cols-2 gap-2">{known.map(([k, v]) => <div key={k} className="rounded-lg bg-surface px-4 py-2.5"><dt className="text-muted">{k}</dt><dd className="text-lg leading-snug font-semibold first-letter:uppercase">{v}</dd></div>)}</dl> : null;
};
