"use client";
import { useEffect, useState } from "react";
import type { Key } from "@/lib/language";
import { useText } from "./text";

/** A big button that copies a prompt. The prompt shows below it, and with `fold` a link can hide it. */
export function Copy({ text, label, fold, color = "bg-ink text-page hover:opacity-85" }: { text: string; label: string; fold?: boolean; color?: string }) {
  const { t } = useText(), [state, setState] = useState<"" | "done" | "failed">(""), [seen, setSeen] = useState(true);
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setState("done"); setTimeout(() => setState(""), 2500); } catch { setState("failed"); setSeen(true); }
  };
  return (
    <div className="grid gap-3">
      <button onClick={copy} className={`min-h-20 rounded-lg px-5 text-2xl font-semibold tracking-tight max-sm:min-h-16 ${color}`}>
        <span aria-live="polite">{state === "done" ? t("copy.done") : state === "failed" ? t("copy.failed") : label}</span>
      </button>
      {fold && (
        <button onClick={() => setSeen(!seen)} aria-expanded={seen} className="flex min-h-11 items-center gap-2 justify-self-start font-medium">
          <svg className={`transition-transform motion-reduce:transition-none ${seen ? "rotate-90" : ""}`} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M9 5l7 7-7 7" /></svg>
          {seen ? t("copy.hide") : t("copy.see")}
        </button>
      )}
      {/* Dark and monospaced in both themes, so the prompt never reads as part of the page. */}
      {seen && (
        <div className="overflow-hidden rounded-lg border border-[#333] bg-[#0f1113] text-[#ededed]">
          <p className="label border-b border-[#333] px-4 py-2.5">{t("copy.title")}</p>
          <pre tabIndex={0} className="p-4 font-mono text-[15px] leading-[1.65] break-words whitespace-pre-wrap">{text}</pre>
        </div>
      )}
    </div>
  );
}

/** One line of code or an address with a small button that copies it. `name` says what it is for. */
export function CopyLine({ name, text, children }: { name: string; text: string; children?: React.ReactNode }) {
  const { t } = useText(), [done, setDone] = useState(false);
  const copy = async () => { try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 2500); } catch { /* The line can be selected by hand. */ } };
  return (
    <div className="grid gap-1.5">
      <h3 className="font-semibold">{name}</h3>
      {children && <p>{children}</p>}
      <div className="flex items-center overflow-hidden rounded-lg border border-[#333] bg-[#0f1113] text-[#ededed]" dir="ltr">
        <code tabIndex={0} className="min-w-0 flex-1 px-4 py-2.5 font-mono text-[15px] leading-[1.5] wrap-anywhere select-all">{text}</code>
        <button onClick={copy} aria-label={t("connect.copy", { name })} title={t("connect.copy", { name })} className="grid min-h-12 w-12 shrink-0 place-items-center self-stretch border-s border-[#333] hover:bg-[#26292d]">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={done ? "M5 12.5l4.5 4.5L19 7.5" : "M9 9h11v11H9zM5 15H4V4h11v1"} /></svg>
        </button>
      </div>
      <span role="status" className="sr-only">{done ? t("copy.done") : ""}</span>
    </div>
  );
}

/** Opens the phone's share menu, or copies the link on a computer. */
export function Share({ url, title }: { url: string; title: string }) {
  const { t } = useText(), [said, setSaid] = useState("");
  const say = (s: string) => { setSaid(s); setTimeout(() => setSaid(""), 2500); };
  const share = async () => {
    if (matchMedia("(pointer: coarse)").matches && navigator.share) { try { await navigator.share({ title, url }); return; } catch (e) { if ((e as Error).name === "AbortError") return; } }
    try { await navigator.clipboard.writeText(url); say(t("share.copied")); } catch { say(t("share.failed")); }
  };
  return (
    <button onClick={share} aria-label={said || t("share.name", { name: title })} title={t("share.building")} className="flex min-h-11 shrink-0 items-center gap-2 rounded-lg border border-line px-3.5 font-medium hover:border-ink">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={said === t("share.copied") ? "M5 12.5l4.5 4.5L19 7.5" : "M12 15V3.5M7.5 8 12 3.5 16.5 8M5 12.5V20h14v-7.5"} /></svg>
      <span aria-live="polite">{said || t("share")}</span>
    </button>
  );
}

/** A "#" beside a section's heading. It puts the section's own address in the address bar and copies it. */
export function Anchor({ id, title }: { id: string; title: Key }) {
  const { t, language } = useText(), [said, setSaid] = useState("");
  // The page starts in English, so another language can move the section after the browser went to it.
  useEffect(() => { if (location.hash === `#${id}` && document.documentElement.hasAttribute("data-wait")) document.getElementById(id)?.scrollIntoView(); }, [id, language]);
  const copy = async () => {
    try { await navigator.clipboard.writeText(`${location.origin}${location.pathname}#${id}`); setSaid(t("share.copied")); } catch { setSaid(t("share.failed")); }
    setTimeout(() => setSaid(""), 2500);
  };
  return (
    <span className="relative z-10 shrink-0 text-base">
      <a href={`#${id}`} onClick={() => void copy()} aria-label={t("share.name", { name: t(title) })} className="grid size-11 place-items-center rounded-lg text-2xl text-muted transition-colors hover:text-ink">#</a>
      <span role="status" className="absolute end-0 top-full rounded-lg bg-ink px-3 py-1.5 whitespace-nowrap text-page empty:hidden">{said}</span>
    </span>
  );
}
