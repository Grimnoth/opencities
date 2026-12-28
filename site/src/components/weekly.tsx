"use client";
import { type FormEvent, useState } from "react";
import { useText } from "./text";

/** Whether this site offers OpenCities Weekly. Off in forks and local copies. */
const OFFERED = process.env.NEXT_PUBLIC_WEEKLY === "1";
/** Subscribing to OpenCities Weekly: one row with a field for an email address and a button. */
export function Weekly() {
  const { t, language } = useText(), [email, setEmail] = useState(""), [state, setState] = useState<"ask" | "busy" | "sent" | "wrong" | "failed">("ask");
  if (!OFFERED) return null;
  const send = async (e: FormEvent) => {
    e.preventDefault();
    setState("busy");
    const r = await fetch("/api/wishes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, city: "weekly", language }) }).catch(() => null);
    setState(r?.ok ? "sent" : r?.status === 400 ? "wrong" : "failed");
  };
  const wrong = state === "wrong" || state === "failed";
  return (
    <form onSubmit={send} className="weekly ph-no-capture">
      {state !== "sent" && (
        <div className="flex gap-2">
          <input type="email" required maxLength={254} autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); if (wrong) setState("ask"); }} placeholder={t("week.field")} aria-label={`${t("week.field")} (OpenCities Weekly)`} className="h-11 w-full min-w-0 rounded-lg border border-[#c9ced4] bg-page px-3 text-base placeholder:text-[15px] max-[389px]:placeholder:text-[14px] placeholder:text-muted dark:border-[#4a4f55]" />
          <button disabled={state === "busy"} className="h-11 shrink-0 rounded-lg bg-[#0059d1] px-3.5 text-base font-semibold whitespace-nowrap text-white hover:brightness-110 disabled:opacity-60">{t("week.send")}</button>
        </div>
      )}
      <div role="status">
        {state === "sent" && <p className="flex min-h-11 items-center gap-2 rounded-lg bg-[#e3eefc] px-3 leading-tight font-medium text-[#0b3f86]"><svg className="shrink-0" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>{t("week.sent")}</p>}
        {wrong && <p className="mt-1.5 text-[15px] leading-snug">{t(`wish.${state}`)}</p>}
      </div>
    </form>
  );
}
