"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Header } from "@/components/header";
import { T, useText } from "@/components/text";
import { addressIn, DEV, localeOf, type Language } from "@/lib/language";
import type { DevPage } from "@/lib/meta";
import type { Result } from "@/lib/queue";

// The row that leads from one project page to the next, and what /dev, /dev/approvals-queue and /dev/metrics share. The pages read GitHub on the server and hand over plain data, so nothing here asks GitHub.

export const LINK = "font-medium text-link underline";
const CARD = "grid gap-3 rounded-xl border border-line bg-surface p-5";
export const MARK: Record<Result, string> = { pass: "✓", fail: "✗", wait: "…", none: "–" };
export const TONE: Record<Result, string> = { pass: "text-good", fail: "text-bad", wait: "text-muted", none: "text-muted" };
export const number = (language: Language, n: number, digits = 0) => new Intl.NumberFormat(localeOf(language), { maximumFractionDigits: digits }).format(n);
/** How long before `at`, as "3 days ago" in the visitor's language. Counted from when GitHub was asked, so the server and the browser say the same. */
export function ago(language: Language, from: string, at: string) {
  const s = (Date.parse(at) - Date.parse(from)) / 1000, say = new Intl.RelativeTimeFormat(localeOf(language), { numeric: "auto" });
  return s < 60 ? say.format(-Math.round(s), "second") : s < 3600 ? say.format(-Math.round(s / 60), "minute") : s < 86400 ? say.format(-Math.round(s / 3600), "hour") : say.format(-Math.round(s / 86400), "day");
}
/** A moment in UTC, so it reads the same wherever the page is made. */
const when = (language: Language, at: string) => new Intl.DateTimeFormat(localeOf(language), { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }).format(new Date(at)) + " UTC";
export const user = (login: string) => <a className={LINK} href={`https://github.com/${login}`} target="_blank" rel="noopener noreferrer">{login}</a>;

/** Every project page, by the last part of its path. The links are ordinary ones, because /dev/approvals-queue has its own rule for pictures, and a browser keeps the rule of the page it loaded. */
const ALL = DEV.map((path) => ({ path: `/${path}`, page: (path === "dev" ? "all" : path.slice(4)) as DevPage }));
/** The site's header, with a row that leads to every project page. */
export function DevHeader({ page }: { page: DevPage }) {
  const { t, language } = useText(), row = useRef<HTMLElement>(null);
  // On a narrow phone the row can be wider than the screen, so slide it sideways until this page's own name shows.
  useEffect(() => {
    const own = row.current?.querySelector("[aria-current]");
    if (!row.current || !own) return;
    const r = row.current.getBoundingClientRect(), o = own.getBoundingClientRect();
    row.current.scrollLeft += Math.max(0, o.right - r.right) + Math.min(0, o.left - r.left);
  }, [language]);
  return (
    <>
      <Header github={false} account />
      <nav ref={row} aria-label={t("dev.all")} className="flex overflow-x-auto border-b border-line bg-page px-2 text-base whitespace-nowrap sm:px-3">
        {ALL.map((d) => <a key={d.page} href={addressIn(language, d.path)} aria-current={d.page === page ? "page" : undefined} className="-mb-px flex min-h-11 items-center border-b-2 border-transparent px-2 text-muted hover:text-ink sm:px-3 aria-[current=page]:border-ink aria-[current=page]:font-medium aria-[current=page]:text-ink">{t(`dev.${d.page}`)}</a>)}
      </nav>
    </>
  );
}
/** What /dev shows: every other project page, with what it is for. */
export function DevPages() {
  const { t, language } = useText();
  return <ul className="grid gap-4">{ALL.filter((d) => d.page !== "all").map((d) => <li key={d.page} className={CARD}><h2 className="text-2xl font-semibold"><a className={LINK} href={addressIn(language, d.path)}>{t(`dev.${d.page}`)}</a></h2><p><T k={`dev.${d.page}.about`} /></p></li>)}</ul>;
}

export function Down({ k }: { k: "dev.down" | "dev.token" }) { return <p className="rounded-xl border border-line bg-surface p-5"><T k={k} /></p>; }
/** GitHub took too long for this page. /api/queue may wait longer and keeps what it finds for the page, so it is asked once by itself, and again whenever somebody presses the button. */
export function Later() {
  const { t } = useText(), router = useRouter(), [busy, setBusy] = useState(true);
  const again = useCallback(async () => { setBusy(true); try { if ((await fetch("/api/queue", { cache: "no-store" })).ok) router.refresh(); } catch {} setBusy(false); }, [router]);
  useEffect(() => { void again(); }, [again]);
  return <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface p-5"><p><T k="dev.down" /></p><button type="button" disabled={busy} onClick={again} className="min-h-11 rounded-lg border border-line px-4 text-base font-medium disabled:text-muted">{t(busy ? "walk.loading" : "dev.toast.again")}</button></div>;
}

/** While the server asks GitHub. */
export function Asking() { return <p role="status" className="rounded-xl border border-line bg-surface p-5 text-muted"><T k="walk.loading" /></p>; }

/** When GitHub was asked. */
export function Read({ at }: { at: string }) { const { t, language } = useText(); return <p className="text-base text-muted">{t("dev.read", { when: `\u2068${when(language, at)}\u2069` })}</p>; }
