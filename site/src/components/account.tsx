"use client";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { HEAD } from "@/components/bar";
import { T, useText } from "@/components/text";
import { leave } from "@/lib/one";

// "Sign in" in the header, and the small menu of somebody who is signed in. See lib/sign-in.ts.
// The page asks /api/auth itself, once, because the server's page is the same for everyone. Where the site has no sign-in, nothing shows.

export type Account = { on: boolean; who: { login: string; id: number; may: boolean; writes: boolean } | null };
const NOBODY: Account = { on: false, who: null };
let now: Account | null = null, asked = false;
const listeners = new Set<() => void>();
const put = (a: Account) => { now = a; listeners.forEach((f) => f()); };
async function ask() {
  asked = true;
  try { const r = await fetch("/api/auth"); put(r.ok ? await r.json() as Account : NOBODY); } catch { put(NOBODY); }
}
/** Where somebody ends the app's access by themselves. */
const APPS = "https://github.com/settings/apps/authorizations";
/** Forgets who is signed in, here and at GitHub. It says `here` when GitHub didn't confirm its part, and `no` when nothing happened. */
export async function signOut(): Promise<"both" | "here" | "no"> {
  const r = await leave();
  if (!r?.ok) return "no";
  put({ on: true, who: null });
  const said = await r.json().catch(() => null) as { ended?: boolean } | null;
  return said?.ended ? "both" : "here";
}
/** Whether somebody can sign in here, and who has. Null until the server has answered. */
export function useAccount() {
  useEffect(() => { if (!asked) void ask(); }, []);
  return useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f); }; }, () => now, () => null);
}
/** Goes to GitHub, and comes back to the page that somebody is on. It is no page of ours, so it needs an ordinary link. */
export function SignIn({ className, children }: { className: string; children: React.ReactNode }) {
  return <a href={`/api/auth/sign-in?to=${encodeURIComponent(usePathname())}`} rel="nofollow" className={className}>{children}</a>;
}

export function AccountMenu() {
  const { t } = useText(), account = useAccount(), [open, setOpen] = useState(false), [failed, setFailed] = useState<"" | "failed" | "kept">(""), box = useRef<HTMLDivElement>(null), button = useRef<HTMLButtonElement>(null), who = account?.who;
  useEffect(() => {
    const url = new URL(location.href);
    if (url.searchParams.get("sign-in") !== "failed") return;
    url.searchParams.delete("sign-in");
    history.replaceState(history.state, "", url);
    setFailed("failed");
  }, []);
  useEffect(() => {
    if (!open && !failed) return;
    const outside = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) { setOpen(false); setFailed(""); } };
    document.addEventListener("pointerdown", outside, true);
    return () => document.removeEventListener("pointerdown", outside, true);
  }, [open, failed]);
  if (!account?.on) return null;
  const close = () => { setOpen(false); button.current?.focus({ preventScroll: true }); };
  const leave = async () => { const left = await signOut(); setFailed(left === "both" ? "" : left === "here" ? "kept" : "failed"); if (left !== "no") setOpen(false); };
  const sorry = failed && <p role="alert" className="px-3 py-2 text-base text-bad"><T k={`account.${failed}`} links={{ a: APPS }} /></p>;
  if (!who) return (
    <div ref={box} className="relative shrink-0">
      <SignIn className={HEAD}>{t("account.in")}</SignIn>
      {sorry && <div className="absolute top-full end-0 z-50 mt-2 w-max max-w-64 rounded-lg border border-line bg-page shadow-2xl">{sorry}</div>}
    </div>
  );
  return (
    <div ref={box} className="relative shrink-0" onKeyDown={(e) => { if (open && e.key === "Escape") { e.stopPropagation(); e.nativeEvent.stopImmediatePropagation(); close(); } }}>
      <button ref={button} type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={t("account", { who: who.login })} title={who.login} className="flex size-11 items-center justify-center rounded-full hover:bg-surface">
        <Image src={`https://avatars.githubusercontent.com/u/${who.id}?s=64`} alt="" width={32} height={32} className="size-8 rounded-full border border-line" />
      </button>
      {open && (
        <div className="absolute top-full end-0 z-50 mt-2 grid min-w-44 rounded-lg border border-line bg-page p-1.5 text-ink shadow-2xl">
          <a href={`https://github.com/${who.login}`} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center rounded-md px-3 font-medium hover:bg-surface" dir="ltr">@{who.login}</a>
          <button type="button" onClick={leave} className="min-h-11 rounded-md px-3 text-start hover:bg-surface">{t("account.out")}</button>
          {sorry}
        </div>
      )}
    </div>
  );
}
