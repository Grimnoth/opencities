"use client";
import Image from "next/image";
import Link from "next/link";
import { Fragment } from "react";
import { HEAD } from "./bar";
import { LanguagePicker } from "./language";
import { useText } from "./text";
import { addressIn } from "@/lib/language";
import { DISCORD_PAGE, LINKEDIN_PAGE, NAME, REPO, X_NAME, X_PAGE } from "@/lib/brand";
import { DISCORD, LINKEDIN, X } from "@/lib/logos";

/** The bar at the top of every page. `github={false}` leaves out the link to GitHub, as on the project pages, which are full of links there. */
export const Header = ({ middle, github = true }: { middle?: React.ReactNode; github?: boolean }) => {
  const { t, language } = useText();
  return (
  <header className="flex h-16 shrink-0 items-center gap-4 max-md:gap-0 border-b border-line bg-page px-4 sm:px-5">
    <Link href={addressIn(language, "/")} className="flex shrink-0 items-center gap-2.5 max-md:me-2 max-sm:min-w-0 max-sm:shrink">
      <Image src="/brand/logo.png" alt="" width={36} height={36} priority unoptimized className="shrink-0" />
      <span className="text-xl font-semibold tracking-tight break-keep max-sm:leading-tight max-[360px]:text-base">{t("name").split(/(?<=オープン)/).map((part) => <Fragment key={part}>{part}<wbr /></Fragment>)}</span>
    </Link>
    {middle}
    <div className="-me-2.5 flex shrink-0 items-center md:ms-auto max-md:[a+&]:ms-auto">
      <LanguagePicker />
      {github && <a href={REPO} target="_blank" rel="noopener noreferrer" aria-label={t("header.github")} className={HEAD}>
        <svg width="22" height="22" viewBox="0 0 16 16" fill="currentColor" aria-hidden><path d="M8 0a8 8 0 0 0-2.5 15.6c.4.1.5-.2.5-.4v-1.4c-2.2.5-2.7-1-2.7-1-.4-.9-.9-1.2-.9-1.2-.7-.5.1-.5.1-.5.8.1 1.2.8 1.2.8.7 1.2 1.9.9 2.3.7.1-.5.3-.9.5-1.1-1.8-.2-3.6-.9-3.6-4 0-.9.3-1.6.8-2.1-.1-.2-.4-1 .1-2.1 0 0 .7-.2 2.2.8a7.5 7.5 0 0 1 4 0c1.5-1 2.2-.8 2.2-.8.4 1.1.2 1.9.1 2.1.5.6.8 1.3.8 2.1 0 3.1-1.9 3.7-3.7 3.9.3.3.6.8.6 1.5v2.2c0 .2.1.5.6.4A8 8 0 0 0 8 0Z" /></svg>
        <span className="max-sm:hidden xl:hidden">{t("header.open")}</span><span className="max-xl:hidden">{t("header.github")}</span>
      </a>}
    </div>
  </header>
  );
};

/** Our pages elsewhere. */
const PAGES = [{ name: `X: ${X_NAME}`, href: X_PAGE, logo: X }, { name: `LinkedIn: ${NAME}`, href: LINKEDIN_PAGE, logo: LINKEDIN }, { name: `Discord: ${NAME}`, href: DISCORD_PAGE, logo: DISCORD }];
export const Footer = () => {
  const { t } = useText();
  return (
  <footer className="flex flex-wrap items-center gap-x-4 text-base whitespace-nowrap text-muted max-sm:gap-x-2.5 max-sm:text-[15px] max-[389px]:gap-x-2 max-[389px]:text-[clamp(13px,3.6vw,14px)]">
    {(["about", "contributors", "privacy"] as const).map((k) => <Link key={k} href={`/${k}`} className="py-2 hover:underline">{t(`footer.${k}`)}</Link>)}
    {/* Each logo can be tapped 44 px wide, so the row reaches a little into the page's margin. */}
    <div className="-ms-2 -me-3 flex">
      {PAGES.map((p) => <a key={p.name} href={p.href} target="_blank" rel="noopener noreferrer" aria-label={p.name} className="flex size-11 items-center justify-center hover:text-ink"><svg viewBox="0 0 24 24" className="size-[18px]" fill="currentColor" aria-hidden><path d={p.logo} /></svg></a>)}
    </div>
  </footer>
  );
};
