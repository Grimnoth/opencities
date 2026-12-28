"use client";
import { useEffect, useState, type ReactNode } from "react";
import { LINKEDIN, X } from "@/lib/logos";
import { xPost } from "@/lib/post";
import { useText } from "./text";

const shape = "flex min-h-14 items-center justify-center gap-2.5 rounded-lg px-5 font-semibold", button = `${shape} border border-line hover:border-ink`;

/** Shares a certificate. Phones send the picture and the link together. Elsewhere the link itself shows the picture. */
export function ShareCertificate({ page, image, title, text, onShare, children }: { page: string; image: string; title: string; text: string; /** Someone pressed one of the ways to share. */ onShare?: () => void; /** What comes first in the row. */ children: ReactNode }) {
  const { t } = useText();
  const name = `opencities-${title.normalize("NFD").replace(/[^a-z\d]+/gi, "-").replace(/^-+|-+$/g, "").toLowerCase().slice(0, 60) || "certificate"}.jpg`;
  const [picture, setPicture] = useState<File | null>(null), [menu, setMenu] = useState(false), [said, setSaid] = useState("");
  // Fetched early, because a browser only opens its share menu right after a tap.
  useEffect(() => {
    if (!navigator.share || !matchMedia("(pointer: coarse)").matches) return;
    setMenu(true);
    let on = true;
    fetch(image).then((r) => (r.ok ? r.blob() : Promise.reject())).then((b) => on && setPicture(new File([b], name, { type: "image/jpeg" }))).catch(() => {});
    return () => { on = false; };
  }, [image, name]);
  const say = (s: string) => { setSaid(s); setTimeout(() => setSaid(""), 2500); };
  const share = async () => {
    onShare?.();
    // Many apps drop a separate link when a picture comes along, so the link goes in the words.
    const both = picture && { files: [picture], text: `${text} ${page}` };
    try { await navigator.share(both && navigator.canShare?.(both) ? both : { title, text, url: page }); } catch (e) { if ((e as Error).name !== "AbortError") copy(); }
  };
  const copy = async () => { try { await navigator.clipboard.writeText(page); say(t("share.copied")); } catch { say(t("share.failed")); } };
  const post = (site: string, query: Record<string, string>) => `${site}?${new URLSearchParams(query)}`;
  const sites = [
    { name: "LinkedIn", says: t("share.linkedin"), logo: LINKEDIN, color: "bg-[#0a66c2] hover:brightness-110", href: post("https://www.linkedin.com/sharing/share-offsite/", { url: page }) },
    { name: t("share.x"), says: t("share.x"), logo: X, color: "border border-black bg-black hover:bg-[#262626] dark:border-[#555]", href: xPost(text, page) },
  ];
  return (
    <div className="flex flex-wrap gap-2.5 max-sm:grid max-sm:w-full max-sm:grid-cols-2">
      {children}
      {menu && <button onClick={() => void share()} className={`${shape} bg-[#1d6b4c] text-white hover:brightness-110 max-sm:col-span-2`}>{t("share")}</button>}
      {sites.map((x) => <a key={x.name} href={x.href} onClick={onShare} target="_blank" rel="noopener noreferrer" aria-label={x.says} className={`${shape} text-white ${x.color}`}><svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="currentColor" aria-hidden><path d={x.logo} /></svg>{x.name}</a>)}
      <a href={image} download={name} onClick={onShare} className={button}>{t("share.save")}</a>
      <button onClick={() => { onShare?.(); void copy(); }} className={button}><span aria-live="polite">{said || t("share.copy")}</span></button>
    </div>
  );
}
