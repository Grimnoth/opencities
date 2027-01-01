"use client";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { ago, LINK, MARK, TONE } from "@/components/dev";
import { T, useText } from "@/components/text";
import { REPO } from "@/lib/brand";
import type { Key } from "@/lib/language";
import { isOld, type LiveAnswer, type Merged, type Queue, type QueuePull, type Why } from "@/lib/queue";
import type { Trains } from "@/lib/trains";

// What /dev/approvals-queue and /dev/merge-queue share: where pull requests and trains stand now, asked again while the page is open, and the few words that say it.

const EVERY = 30_000, SOON = 10_000;
export type Now = LiveAnswer & { at: string };

/** Asks one of our own addresses every 30 seconds while somebody looks at the page, and at once when they come back to it or `again` is called. `down` says that the last try got no answer. `heard` can say that something newer is on its way, and then it asks again sooner, three times at most. */
function useAnswer<V>(address: string, heard: (now: V) => boolean | void): { down: boolean; again: () => void } {
  const again = useRef(() => {}), tell = useRef(heard), [down, setDown] = useState(false);
  useEffect(() => { tell.current = heard; });
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined, asking = false, over = false, early = 0;
    const ask = async () => {
      if (asking || document.hidden) return;
      clearTimeout(timer);
      asking = true;
      let sooner = false;
      try {
        const r = await fetch(address);
        if (!r.ok) throw new Error(String(r.status));
        const now = await r.json() as V;
        if (over) return;
        sooner = tell.current(now) === true && early < 3; early = sooner ? early + 1 : 0; setDown(false);
      } catch { if (!over) setDown(true); }
      asking = false;
      if (!over) timer = setTimeout(ask, sooner ? SOON : EVERY);
    };
    again.current = () => void ask();
    void ask();
    document.addEventListener("visibilitychange", ask);
    return () => { over = true; clearTimeout(timer); document.removeEventListener("visibilitychange", ask); };
  }, [address]);
  return { down, again: () => again.current() };
}
/** Where every pull request stands now. `at` is when the page's own list was read, and `older` when the older of that and its cards was. */
export function useLive(at: string, older = at): { live: Now | null; down: boolean; again: () => void } {
  const router = useRouter(), [live, setLive] = useState<Now | null>(null), list = useRef(older);
  useEffect(() => { if (older > list.current) list.current = older; }, [older]);
  const asked = useAnswer<Now>("/api/queue", (now) => {
    // What landed or closed leaves the server's next list before this page has it, so it is remembered until then.
    setLive((was) => ({ ...now, pulls: { ...Object.fromEntries(Object.entries(was?.pulls ?? {}).filter(([, p]) => p.landing || p.closed)), ...now.pulls } }));
    // The server has read the whole list again, with new pull requests and cards. It is fetched until this page has it.
    if (now.read > list.current) router.refresh();
    return isOld(now.read, Date.now());
  });
  return { ...asked, live: live && live.at > at ? live : null };
}
/** The merge trains now. */
export function useTrains(first: Trains | null): { trains: Trains | null; down: boolean; again: () => void } {
  const [now, setNow] = useState<Trains | null>(null), asked = useAnswer<Trains>("/api/trains", setNow);
  return { ...asked, trains: now && (!first || now.at > first.at) ? now : first };
}
/** The time by this browser's clock, which moves every few seconds, and never before `at`, when GitHub was asked. Until the page has started it is `at`, so the server and the browser say the same. */
export function useClock(at: string): string {
  const [clock, setClock] = useState(0);
  useEffect(() => { const tick = () => setClock(Date.now()), timer = setInterval(tick, 5000); tick(); return () => clearInterval(timer); }, [at]);
  return clock ? new Date(Math.max(clock, Date.parse(at))).toISOString() : at;
}
/** Whether the page is up to date, and since when. `list` is when its list was read: what stands on an old one isn't live, however new the rest is. */
export function Fresh({ at: newest, since, on: up, list }: { at: string; since: string; on: boolean; list: string }) {
  const { t, language } = useText(), old = isOld(list, Date.parse(since)), at = old ? list : newest, on = up && !old;
  return <p className="flex items-baseline gap-2"><span aria-hidden="true" className={`size-[9px] shrink-0 rounded-full ${on ? "bg-good" : "bg-muted"}`} />{t(on ? "dev.live" : "dev.live.old", { ago: `\u2068${ago(language, at, since)}\u2069` })}</p>;
}

export function WhyIs({ why }: { why: Why }) {
  const { t } = useText();
  return "who" in why ? <T k={`dev.why.${why.k}`} values={{ who: why.who }} /> : <>{t(`dev.why.${why.k}` as Key, "name" in why ? { name: `\u2068${t(`dev.check.${why.name}` as Key)}\u2069` } : {})}</>;
}
const DOT = { good: "text-good", bad: "text-bad", unsure: "text-unsure", go: "text-link", off: "text-muted" };
/** Only the dot has the color. Words in orange were hard to read. */
export const Spot = ({ tone }: { tone: keyof typeof DOT }) => <span aria-hidden="true" className={`inline-block size-[9px] shrink-0 rounded-full bg-current ${DOT[tone]}`} />;
export function Dot({ tone, children }: { tone: keyof typeof DOT; children: ReactNode }) {
  return <span className="flex items-baseline gap-2 text-[15px] font-medium text-ink"><Spot tone={tone} /><span>{children}</span></span>;
}
/** Where an open pull request stands, in a few words beside a dot. */
export function Status({ i }: { i: Pick<QueuePull, "state" | "why" | "slow" | "checks" | "claude"> }) {
  const { t } = useText();
  if (i.state === "hold") return <Dot tone="off">{t("dev.state.hold")}</Dot>;
  if (i.state === "author") return <Dot tone="bad">{i.why.map((w, n) => <span key={n}>{n > 0 && " · "}<WhyIs why={w} /></span>)}</Dot>;
  if (i.state === "train") return <Dot tone="go">{i.why.map((w, n) => <span key={n}>{n > 0 && " · "}<WhyIs why={w} /></span>)}</Dot>;
  if (i.slow) return <Dot tone="unsure">{t("dev.status.slow")}</Dot>;
  if (i.checks.some((c) => c.result !== "pass")) return <Dot tone="go">{t("dev.status.checks")}</Dot>;
  if (i.claude === "unsure") return <Dot tone="unsure">{t("dev.status.unsure")}</Dot>;
  // Claude doesn't read it, so only a person is missing.
  if (i.claude === "unread") return <Dot tone="unsure">{t("dev.tab.person")}</Dot>;
  return i.claude === "pass" ? <Dot tone="good">{t("dev.status.ready")}</Dot> : <Dot tone="go">{t("dev.status.claude")}</Dot>;
}
export const Pull = ({ n }: { n: number }) => <a className="text-link no-underline hover:underline" href={`${REPO}/pull/${n}`} target="_blank" rel="noopener noreferrer" dir="ltr">#{n}</a>;
/** main's newest checks. */
export function Main({ q }: { q: Pick<Queue, "main" | "running"> }) {
  const { t } = useText();
  return <p className="text-[15px] text-muted">{q.main ? <><span className={TONE[q.main.result]}>{MARK[q.main.result]}</span> {t(`dev.main.${q.main.result === "none" ? "wait" : q.main.result}`)} <a className={LINK} href={`${REPO}/commit/${q.main.sha}`} target="_blank" rel="noopener noreferrer" dir="ltr">{q.main.sha.slice(0, 7)}</a></> : t("dev.main.none")}{q.running && <> · {t("dev.main.running")}</>}</p>;
}
export const landedLive = (m: Merged, live: Now | null) => !!m.commit && !!live?.waiting && !live.waiting.includes(m.commit);
