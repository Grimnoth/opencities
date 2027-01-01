import { ADDRESSES } from "@/lib/address";
import type { Metadata } from "next";
import Image from "next/image";
import { Footer, Header } from "@/components/header";
import { Part, Point } from "@/components/part";
import { T } from "@/components/text";
import { PEOPLE, REPO } from "@/lib/brand";
import { LIVE } from "@/lib/live";
import { REPORTS } from "@/lib/report";
import { WISHES } from "@/lib/world";

export const metadata: Metadata = { title: "Privacy" };

export default function Privacy() {
  return (
    <>
      <Header />
      <main className="mx-auto grid max-w-5xl gap-5 px-5 py-10 text-lg sm:py-14">
        <div className="grid items-center gap-8 pb-4 md:grid-cols-[1fr_auto] md:gap-12">
          <div className="grid gap-5">
            <h1 className="text-[clamp(2.75rem,6vw,4.25rem)] leading-none"><T k="privacy" /></h1>
            <p className="max-w-2xl text-xl"><T k="privacy.none" /></p>
          </div>
          <Image src="/brand/logo-large.webp" alt="" width={230} height={230} priority unoptimized className="max-md:-order-1 max-md:size-28" />
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          <Part icon="browser" tone="blue" title="privacy.stays">
            <ul className="grid gap-3.5">
              <Point icon="search"><T k={ADDRESSES ? "privacy.stays.search.address" : "privacy.stays.search"} /></Point>
              <Point icon="memory"><T k="privacy.stays.remember" /></Point>
              <Point icon="people"><T k="privacy.stays.name" /></Point>
            </ul>
          </Part>
          <Part icon="place" tone="gold" title="privacy.near">
            <ul className="grid gap-3.5">
              <Point icon="ask"><T k="privacy.near.ask" /></Point>
              <Point icon="pin"><T k="privacy.near.use" /></Point>
              <Point icon="memory"><T k="privacy.near.keep" /></Point>
              <Point icon="forget"><T k="privacy.near.forget" /></Point>
            </ul>
          </Part>
          <Part wide icon="chart" tone="green" title="privacy.count">
            <ul className="grid gap-x-12 gap-y-3.5 md:grid-cols-2">
              <Point icon="chart"><T k="privacy.count.posthog" links={{ a: "https://posthog.com/privacy" }} /></Point>
              <Point icon="press"><T k="privacy.count.receives" /></Point>
              <Point icon="flag"><T k="privacy.count.tours" /></Point>
              <Point icon="flag"><T k="privacy.count.ways" /></Point>
              <Point icon="press"><T k="privacy.count.versions" /></Point>
              <Point icon="press"><T k="privacy.count.connector" /></Point>
              <Point icon="day"><T k="privacy.count.kept" /></Point>
              <Point icon="day"><T k="privacy.count.ip" /></Point>
              <Point icon="never"><T k="privacy.count.never" /></Point>
              <Point icon="people"><T k="privacy.count.once" /></Point>
            </ul>
          </Part>
          {LIVE && <Part wide icon="people" tone="blue" title="privacy.live">
            <ul className="grid gap-x-12 gap-y-3.5 md:grid-cols-2">
              <Point icon="people"><T k="privacy.live.see" /></Point>
              <Point icon="never"><T k="privacy.live.never" /></Point>
              <Point icon="flag"><T k="privacy.live.far" /></Point>
              <Point icon="people"><T k="privacy.live.rooms" /></Point>
              <Point icon="flag"><T k="privacy.live.rides" /></Point>
              <Point icon="chart"><T k="privacy.live.count" /></Point>
              <Point icon="forget"><T k="privacy.live.keep" /></Point>
              <Point icon="server"><T k="privacy.live.host" /></Point>
              <Point icon="forget"><T k="privacy.live.device" /></Point>
              <Point icon="press"><T k="privacy.live.off" /></Point>
            </ul>
          </Part>}
          {WISHES && <Part wide icon="ask" tone="green" title="privacy.wish">
            <ul className="grid gap-x-12 gap-y-3.5 md:grid-cols-2">
              <Point icon="press"><T k="privacy.wish.get" /></Point>
              <Point icon="people"><T k="privacy.wish.use" /></Point>
              <Point icon="forget"><T k="privacy.wish.keep" /></Point>
              {process.env.NEXT_PUBLIC_WEEKLY === "1" && <Point icon="press"><T k="privacy.wish.week" /></Point>}
              {process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN && process.env.NEXT_PUBLIC_POSTHOG_HOST && <Point icon="chart"><T k="privacy.wish.total" /></Point>}
              <Point icon="server"><T k="privacy.wish.host" links={{ a: "https://resend.com/legal/privacy-policy" }} /></Point>
            </ul>
          </Part>}
          {REPORTS && <Part wide icon="flag" tone="blue" title="privacy.report">
            <ul className="grid gap-x-12 gap-y-3.5 md:grid-cols-2">
              <Point icon="press"><T k="privacy.report.get" /></Point>
              <Point icon="never"><T k="privacy.report.never" /></Point>
              <Point icon="forget"><T k="privacy.report.keep" /></Point>
              <Point icon="server"><T k="privacy.report.limit" /></Point>
            </ul>
          </Part>}
          <Part icon="server" tone="gold" title="privacy.services">
            <ul className="grid gap-3.5">
              <Point icon="shield"><T k="privacy.services.host" /></Point>
              <Point icon="search"><T k="privacy.services.exa" links={{ a: "https://exa.ai/privacy-policy" }} /></Point>
              {ADDRESSES && <Point icon="search"><T k="privacy.services.address" links={{ a: "https://www.geoapify.com/privacy-policy/" }} /></Point>}
              <Point icon="day"><T k="privacy.services.weather" links={{ a: "https://api.met.no/" }} /></Point>
              <Point icon="open"><T k="privacy.services.apps" /></Point>
            </ul>
          </Part>
          <Part icon="github" tone="blue" title="privacy.github">
            <ul className="grid gap-3.5">
              <Point icon="open"><T k="privacy.github.public" /></Point>
              <Point icon="license"><T k="privacy.github.shown" /></Point>
            </ul>
          </Part>
          <Part wide icon="shield" tone="gold" title="privacy.sign">
            <ul className="grid gap-x-12 gap-y-3.5 md:grid-cols-2">
              <Point icon="people"><T k="privacy.sign.get" /></Point>
              <Point icon="memory"><T k="privacy.sign.cookie" /></Point>
              <Point icon="open"><T k="privacy.sign.post" /></Point>
            </ul>
          </Part>
          <Part wide icon="fix" tone="green" title="privacy.fix">
            <p><T k="privacy.fix.text" links={{ a: `${REPO}/issues` }} /></p>
            <p><T k="privacy.fix.people" {...PEOPLE} /></p>
          </Part>
        </div>
        <Footer />
      </main>
    </>
  );
}
