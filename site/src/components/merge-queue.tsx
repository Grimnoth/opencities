"use client";
import { type KeyboardEvent, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { useAccount } from "@/components/account";
import { LINK, number } from "@/components/dev";
import { Dot, Fresh, Main, Pull, Status, useClock, useLive, useTrains } from "@/components/pulls";
import { UndoIt } from "@/components/submit";
import { T, useText } from "@/components/text";
import { REPO } from "@/lib/brand";
import { addressIn, type Key, type Language, localeOf } from "@/lib/language";
import { isGone, type Queue, type QueuePull } from "@/lib/queue";
import { CLASH, GROUP, type Lane, LANES, minutes, missed, type Part, PARTS, type Place, placeOf, type Train, type Trains, usually } from "@/lib/trains";

// The page /dev/merge-queue: the train that runs now in each lane, what comes next, what is stuck and why, and the trains before. A phone shows one lane at a time, behind tabs.
// Whatever a train says of itself comes from a script on GitHub in English, so it is shown as plain text, and in the reader's language where the page knows the words.

type One = QueuePull & { place: Place };
type Names = (n: number) => { title: string; author: string | null; kind?: QueuePull["kind"] } | undefined;
const H2 = "text-xl font-semibold";
const took = (language: Language, n: number) => new Intl.NumberFormat(localeOf(language), { style: "unit", unit: "minute", maximumFractionDigits: 0 }).format(Math.floor(n));
/** From a few to many minutes, as in "12–25 min". */
const range = (language: Language, [a, b]: [number, number]) => (a === b ? took(language, a) : `\u2068${number(language, a)}–${took(language, b)}\u2069`);
/** The hour and minute by the reader's own clock. The server doesn't know that one, so until the page has started it is UTC and says so. */
function Clock({ at }: { at: string }) {
  const { language } = useText(), [here, setHere] = useState(false);
  useEffect(() => setHere(true), []);
  return <time dateTime={at} className="whitespace-nowrap tabular-nums">{new Intl.DateTimeFormat(localeOf(language), { hour: "2-digit", minute: "2-digit", ...(!here && { timeZone: "UTC", timeZoneName: "short" }) }).format(new Date(at))}</time>;
}

const LATER: Record<string, Key> = { "the train is full": "dev.later.full", "the slow lane waits for more": "dev.later.more", "it doesn't join main cleanly": "dev.why.conflicts" };
/** What a train said, in the reader's language if the page knows it, and otherwise as the train wrote it. */
function Says({ why }: { why: string }) {
  const { t } = useText(), key = CLASH.test(why) ? "dev.train.clash" : GROUP.test(why) ? "dev.later.group" : Object.hasOwn(LATER, why) ? LATER[why] : null, file = /^main has changed (.+) since someone read it$/.exec(why)?.[1];
  return file ? <T k="dev.train.changed" values={{ file }} /> : key ? <>{t(key)}</> : <span dir="ltr" lang="en" className={`inline-block ${/^(?!main )\S+ (?:said|has started) /.test(why) ? "" : "first-letter:uppercase"}`}>{why}</span>;
}

const BAR: Record<Part["state"], string> = { waits: "", runs: "bg-link", pass: "bg-good", fail: "bg-bad", off: "bg-muted" };
/** One check of the train: how far along it is against how long it took on the trains before. */
function Bar({ name, p, trains, lane, now }: { name: Part["name"]; p: Part | undefined; trains: Trains; lane: Lane | null; now: string }) {
  const { t, language } = useText(), usual = usually(trains, lane, name), state = p?.state ?? "waits", spent = minutes(p?.from ?? null, p?.to ?? null, now), slow = state === "runs" && !!usual && spent > usual[1];
  const full = state === "runs" ? Math.min(96, (spent / (usual?.[1] ?? 20)) * 100) : state === "waits" ? 0 : 100;
  return (
    <li className="grid gap-1 text-sm">
      <span className="flex flex-wrap items-baseline justify-between gap-x-3"><a className="text-base font-medium text-ink no-underline hover:underline" href={p?.url} target="_blank" rel="noopener noreferrer">{t(`dev.check.${name}`)}</a>
        <span className="text-muted">{state === "waits" ? t("dev.train.waits") : <>{state !== "runs" && <>{t(state === "pass" ? "dev.result.pass" : state === "fail" ? "dev.result.fail" : "dev.train.stopped")} · </>}{took(language, spent)}</>}{usual && (state === "runs" || state === "waits") && <> · {t("dev.train.usual", { time: range(language, usual) })}</>}</span></span>
      <span aria-hidden="true" className="block h-2 overflow-hidden rounded-full bg-line"><span className={`block h-2 rounded-full ${slow ? "bg-unsure" : BAR[state]}`} style={{ width: `${full}%` }} /></span>
    </li>
  );
}
/** The train that runs now, or a line that none does. */
function Current({ x, trains, lane, now, names }: { x: Train | undefined; trains: Trains; lane: Lane | null; now: string; names: Names }) {
  const { t, language } = useText(), usual = usually(trains, lane), note = trains.says.find((s) => s.lane === lane)?.note;
  return (
    <section className="grid grid-cols-1 gap-2">
      <h2 className={H2}>{t("dev.train.now")}</h2>
      {!x ? <div className="grid gap-1 rounded-xl border border-line bg-surface p-4 text-base"><p>{t("dev.train.none")}</p>{note && <p className="text-sm text-muted" dir="ltr" lang="en">{note}</p>}</div> : (
        <div className="grid grid-cols-1 gap-4 rounded-xl border border-line bg-surface p-4">
          <p className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <Dot tone={x.state === "lands" ? "good" : x.state === "waits" ? "unsure" : "go"}>{t(x.state === "lands" ? "dev.train.lands" : x.state === "waits" ? "dev.train.waits" : x.state === "choosing" ? "dev.train.choosing" : "dev.train.checks")}</Dot>
            <span className="text-[15px] text-muted"><a className="text-inherit underline" href={x.url} target="_blank" rel="noopener noreferrer">{took(language, minutes(x.from, x.to, now))}</a>{usual && <> · {t("dev.train.usual", { time: range(language, usual) })}</>}</span>
          </p>
          {x.cars.length > 0 && <ul className="grid gap-1 text-base">{x.cars.map((n) => <li key={n} id={`pr-${n}`} className="scroll-mt-20"><Pull n={n} /> <Title of={names(n)} /></li>)}</ul>}
          {x.cars.length > 0 && <ul className="grid gap-3">{PARTS.map((name) => <Bar key={name} name={name} p={x.parts.find((p) => p.name === name)} trains={trains} lane={lane} now={now} />)}</ul>}
        </div>
      )}
    </section>
  );
}

/** Its title, or what kind of change it is where the site can't show the title, as when it names a country. */
function Title({ of }: { of: ReturnType<Names> }) { const { t } = useText(); return of?.title ? <span dir="auto">{of.title}</span> : of?.kind ? <span className="text-muted">{t(`dev.kind.${of.kind}`)}</span> : null; }

/** A heading with its rows, or nothing without any. */
function Rows({ title, some, bad, children }: { title: Key; some: One[]; bad?: boolean; children: (i: One) => ReactNode }) {
  const { t, language } = useText();
  return some.length > 0 && (
    <section className="grid grid-cols-1 gap-1">
      <h2 className={`${H2} ${bad ? "text-bad" : ""}`}>{t(title)} <span className="font-normal text-muted">{number(language, some.length)}</span></h2>
      <ul>{some.map((i) => <li key={i.number} id={`pr-${i.number}`} className="flex min-h-12 scroll-mt-20 items-center gap-3 border-b border-line py-2 last:border-0 target:bg-surface">{children(i)}</li>)}</ul>
    </section>
  );
}
const Words = ({ i, children }: { i: One; children?: ReactNode }) => <div className="grid min-w-0 flex-1 gap-0.5"><p className="text-base leading-snug"><Pull n={i.number} /> <Title of={i} /></p>{children && <div className="text-sm text-muted">{children}</div>}</div>;

/** What a lane holds besides its train: what comes next in its order, and what somebody has to do something about. */
function Waiting({ some, trains, may, taken }: { some: One[]; trains: Trains | null; may: boolean; taken: () => void }) {
  const { t, language } = useText(), of = (part: Place["part"]) => some.filter((i) => i.place.part === part);
  const rode = (n: number) => trains?.recent.find((x) => x.cars.includes(n) && !x.landed.includes(n)), back = (i: One) => may && <span className="shrink-0"><UndoIt u={{ number: i.number, sha: i.head, what: "back" }} done={(a) => { if ("ok" in a) taken(); }} /></span>;
  return (
    <>
      <Rows title="dev.train.next" some={of("next")}>{(i) => <><Words i={i}>{i.place.word && (rode(i.number) || !GROUP.test(i.place.word.why)) ? <Says why={i.place.word.why} /> : rode(i.number) && t("dev.train.missed")}</Words>{back(i)}</>}</Rows>
      <Rows title="dev.part.again" some={of("again")} bad>{(i) => <><Words i={i}><T k="dev.train.changed" values={{ file: i.place.file! }} /></Words><a className="shrink-0 rounded-lg border border-line px-3 py-2 text-base font-medium text-link no-underline" href={`${addressIn(language, "/dev/approvals-queue")}#pr-${i.number}`}>{t("dev.part.again")}</a></>}</Rows>
      <Rows title="dev.why.conflicts" some={of("conflicts")} bad>{(i) => <><Words i={i}>{i.author && <T k="dev.train.merge" values={{ who: i.author }} />}</Words>{back(i)}</>}</Rows>
      <Rows title="dev.train.out" some={of("out")} bad>{(i) => <><Words i={i}>{i.reach === "github" ? t("dev.cannot.github") : i.state !== "train" ? <Status i={i} /> : i.place.word && <Says why={i.place.word.why} />}</Words>{back(i)}</>}</Rows>
    </>
  );
}

/** A finished train: how many of its pull requests landed, and why the others didn't. */
function Past({ x, lanes, names }: { x: Train; lanes: boolean; names: Names }) {
  const { t, language } = useText(), left = x.cars.filter((n) => !x.landed.includes(n)), failed = x.parts.filter((p) => p.state === "fail"), told = left.filter((n) => missed(x, n)), pulls = (some: number[]) => some.map((n, k) => <span key={n}>{k > 0 && " "}<Pull n={n} /></span>);
  return (
    <li className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 border-b border-line py-3 text-base last:border-0">
      <span className="text-[15px] text-muted"><Clock at={x.from} /></span>
      <span className="flex flex-wrap items-baseline justify-between gap-x-4"><Dot tone={!left.length ? "good" : x.landed.length ? "unsure" : "bad"}>{t("dev.train.landed", { n: number(language, x.landed.length), all: number(language, x.cars.length) })}{lanes && x.lane && <span className="font-normal text-muted"> · {t(`dev.lane.${x.lane}`)}</span>}</Dot><a className="text-[15px] text-muted underline" href={x.url} target="_blank" rel="noopener noreferrer">{took(language, minutes(x.from, x.to, x.to ?? x.from))}</a></span>
      <div className="col-start-2 grid gap-1 text-sm text-muted">
        {x.landed.length > 0 && <p>{pulls(x.landed)}</p>}
        {failed.map((p) => <p key={p.name}><a className={LINK} href={p.url} target="_blank" rel="noopener noreferrer">{t("dev.why.check", { name: `\u2068${t(`dev.check.${p.name}`)}\u2069` })}</a></p>)}
        {told.map((n) => <div key={n}><p className="text-base text-ink"><Pull n={n} /> <Title of={names(n)} /></p><p><Says why={missed(x, n)!} /></p></div>)}
        {left.length > told.length && <p>{x.landed.length > 0 || told.length > 0 ? <>{t("dev.train.stayed")} </> : null}{pulls(left.filter((n) => !told.includes(n)))}</p>}
        {left.length > told.length && !failed.length && x.notes.length > 0 && <p dir="ltr" lang="en">{x.notes.at(-1)}</p>}
      </div>
    </li>
  );
}
function Hand({ all, names }: { all: Trains["hand"]; names: Names }) {
  return <ul>{all.map((h) => <li key={h.at} className="grid grid-cols-[auto_1fr] gap-x-4 border-b border-line py-3 text-base last:border-0"><span className="text-[15px] text-muted"><Clock at={h.at} /></span><div className="grid gap-1">{h.pulls.length > 3 ? <p>{h.pulls.map((n, k) => <span key={n}>{k > 0 && " "}<Pull n={n} /></span>)}</p> : h.pulls.map((n) => <p key={n}><Pull n={n} /> <Title of={names(n)} /></p>)}{h.pushed.map((c) => <p key={c.sha}><a className="text-link no-underline hover:underline" href={`${REPO}/commit/${c.sha}`} target="_blank" rel="noopener noreferrer" dir="ltr">{c.sha.slice(0, 7)}</a> <span dir="auto">{c.title}</span></p>)}</div></li>)}</ul>;
}

export function MergeQueue({ q, first }: { q: Queue; first: Trains | null }) {
  const { t, language } = useText(), { live, down, again } = useLive(q.at), { trains, down: late, again: more } = useTrains(first), may = !!useAccount()?.who?.may, [lane, setLane] = useState<Lane>("fast");
  const at = [live?.at ?? q.at, trains?.at ?? q.at].sort()[0], clock = useClock(at);
  // The page opens with the last trains that the server knows. Until GitHub's new answer comes, their times stand still, so that one from an hour ago doesn't look like it has been checking since.
  const now = trains && Date.parse(clock) - Date.parse(trains.at) > 120_000 ? trains.at : clock;
  const all = useMemo(() => q.pulls.filter((p) => !isGone(live, p.number, q.at)).flatMap((p) => { const i = { ...p, ...live?.pulls[p.number] }, place = placeOf(i, trains); return place ? [{ ...i, place }] : []; }), [q, live, trains]);
  const names: Names = (n) => { const known = trains?.pulls[n], own = q.pulls.find((p) => p.number === n); return known ? { ...known, kind: own?.kind } : own; }, run = (l: Lane | null) => trains?.now.find((x) => x.lane === l), both = run(null), split = !!trains?.lanes;
  // Those that the last train had no room for go first, in the order it gave them, and then the oldest.
  const some = (l: Lane) => all.filter((i) => i.place.lane === l && i.place.part !== "rides").sort((a, b) => +!a.place.word?.later - +!b.place.word?.later || a.number - b.number), counts = (l: Lane) => some(l).length + (run(l)?.cars.length ?? 0);
  // #pr-123 opens the lane where that pull request is. One that was approved a moment ago comes only with a later answer from GitHub, so it is looked for until it is found or somebody chooses a lane.
  const wanted = useRef(""), [found, setFound] = useState<{ id: string } | null>(null);
  const find = (h: string) => { const n = +(/^#pr-(\d+)$/.exec(h)?.[1] ?? 0); return trains?.now.find((x) => x.lane && x.cars.includes(n))?.lane ?? all.find((i) => i.number === n)?.place.lane; };
  const look = () => {
    const l = wanted.current && find(wanted.current);
    if (!l) return;
    const id = wanted.current.slice(1);
    wanted.current = "";
    setLane(l);
    setFound({ id });
  };
  useEffect(() => {
    const go = () => { wanted.current = location.hash; look(); };
    go();
    addEventListener("hashchange", go);
    return () => removeEventListener("hashchange", go);
  }, []);
  useEffect(look, [all, trains]);
  // Its lane is on the screen by now.
  useEffect(() => { if (found) document.getElementById(found.id)?.scrollIntoView({ block: "center" }); }, [found]);
  const pick = (l: Lane) => { wanted.current = ""; setLane(l); };
  const keys = (e: KeyboardEvent) => { if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return; e.preventDefault(); const to: Lane = lane === "fast" ? "slow" : "fast"; pick(to); document.getElementById(`tab-${to}`)?.focus(); };
  return (
    <div className="grid grid-cols-1 gap-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 text-[15px] text-muted"><Main q={q} /><Fresh at={at} since={clock} list={q.at} on={!!live && !down && !!trains && !late} /></div>
      {!trains && <p className="rounded-xl border border-line bg-surface p-5 text-base">{t("dev.down")}</p>}
      {trains && (both || !split) && <Current x={both} trains={trains} lane={null} now={now} names={names} />}
      <div>
        <div role="tablist" aria-label={t("dev.merge-queue")} onKeyDown={keys} className="flex items-end gap-1 border-b border-line px-2 lg:hidden">
          {LANES.map((l) => <button key={l} id={`tab-${l}`} type="button" role="tab" aria-selected={lane === l} aria-controls={`lane-${l}`} tabIndex={lane === l ? 0 : -1} onClick={() => pick(l)}
            className="-mb-px min-h-11 flex-1 cursor-pointer rounded-t-xl border border-line border-t-[3px] bg-surface px-3 pt-1 text-base text-muted aria-selected:min-h-13 aria-selected:border-t-ink aria-selected:border-b-page aria-selected:bg-page aria-selected:font-semibold aria-selected:text-ink">{t(`dev.lane.${l}`)} <span className="font-normal opacity-70">{number(language, counts(l))}</span></button>)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 lg:gap-12">
          {LANES.map((l) => (
            <div key={l} id={`lane-${l}`} role="tabpanel" aria-labelledby={`head-${l}`} className={`grid min-w-0 grid-cols-1 content-start gap-6 max-lg:rounded-b-xl max-lg:border max-lg:border-t-0 max-lg:border-line max-lg:p-4 ${lane === l ? "" : "max-lg:hidden"}`}>
              <div className="flex items-baseline gap-3"><h2 id={`head-${l}`} className="text-2xl font-semibold max-lg:sr-only">{t(`dev.lane.${l}`)}</h2><p className="text-[15px] text-muted">{t(`dev.lane.${l}.about`)}</p></div>
              {trains && split && !both && <Current x={run(l)} trains={trains} lane={l} now={now} names={names} />}
              <Waiting some={some(l)} trains={trains} may={may} taken={() => { again(); more(); }} />
              {!some(l).length && <p className="text-base text-muted">{t("dev.empty")}</p>}
            </div>
          ))}
        </div>
      </div>
      {trains && (
        <div className="grid grid-cols-1 gap-8 border-t border-line pt-6 lg:grid-cols-2 lg:gap-12">
          <section className="min-w-0"><h2 className={H2}>{t("dev.train.recent")}</h2>{trains.recent.length ? <ul>{trains.recent.map((x) => <Past key={x.id} x={x} lanes={split} names={names} />)}</ul> : <p className="text-base text-muted">{t("dev.empty")}</p>}</section>
          <section className="min-w-0"><h2 className={H2}>{t("dev.train.hand")}</h2>{trains.hand.length ? <Hand all={trains.hand} names={names} /> : <p className="text-base text-muted">{t("dev.empty")}</p>}</section>
        </div>
      )}
    </div>
  );
}
