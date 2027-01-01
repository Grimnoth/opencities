import type { Metadata } from "next";
import Image from "next/image";
import { Builders } from "@/components/builders";
import { Footer, Header } from "@/components/header";
import { Part, Point } from "@/components/part";
import { T } from "@/components/text";
import { DISCORD_PAGE, PACKAGE, REPO } from "@/lib/brand";
import { LIVE } from "@/lib/live";
import { DISCORD } from "@/lib/logos";

export const metadata: Metadata = { title: "About" };

export default function About() {
  return (
    <>
      <Header />
      <main className="mx-auto grid max-w-5xl gap-5 px-5 py-10 text-lg sm:py-14">
        <div className="grid items-center gap-8 pb-4 md:grid-cols-[1fr_auto] md:gap-12">
          <div className="grid gap-5">
            <h1 className="text-[clamp(2.75rem,6vw,4.25rem)] leading-none"><T k="about.title" /></h1>
            <p className="max-w-2xl text-xl"><T k="about.intro" /></p>
            <a href={DISCORD_PAGE} target="_blank" rel="noopener noreferrer" className="flex min-h-14 w-fit items-center gap-3 rounded-lg bg-[#5865f2] px-6 font-semibold text-white hover:brightness-110"><svg viewBox="0 0 24 24" className="size-6 shrink-0" fill="currentColor" aria-hidden><path d={DISCORD} /></svg><T k="about.discord" /></a>
          </div>
          <Image src="/brand/logo-large.webp" alt="" width={230} height={230} priority unoptimized className="max-md:-order-1 max-md:size-28" />
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          <Part icon="open" tone="blue" title="about.open">
            <ul className="grid gap-3.5">
              <Point icon="github"><T k="about.open.code" links={{ a: REPO }} /></Point>
              <Point icon="free"><T k="about.open.free" /></Point>
              <Point icon="people"><T k="about.open.change" /></Point>
              <Point icon="browser"><T k="about.open.build" links={{ a: PACKAGE }} /></Point>
            </ul>
          </Part>
          <Part icon="real" tone="green" title="about.real">
            <ul className="grid gap-3.5">
              <Point icon="openstreetmap"><T k="about.real.map" /></Point>
              <Point icon="scan"><T k="about.real.scan" /></Point>
              <Point icon="window"><T k="about.real.windows" /></Point>
              <Point icon="checked"><T k="about.real.checked" /></Point>
              <Point icon="search"><T k="about.real.web" links={{ a: "https://exa.ai" }} /></Point>
            </ul>
          </Part>
          {LIVE && <Part wide icon="people" tone="blue" title="about.meet">
            <ul className="grid gap-x-12 gap-y-3.5 md:grid-cols-2">
              <Point icon="people"><T k="about.meet.see" /></Point>
              <Point icon="shield"><T k="about.meet.emoji" /></Point>
              <Point icon="press"><T k="about.meet.choice" /></Point>
              <Point icon="github"><T k="about.meet.code" links={{ a: `${REPO}/tree/main/live` }} /></Point>
            </ul>
          </Part>}
          <Part icon="place" tone="gold" title="about.places">
            <p><T k="about.places.text" /></p>
          </Part>
          <Part icon="shield" tone="blue" title="about.review">
            <p><T k="about.review.text" /></p>
          </Part>
          <Builders />
          <Part wide icon="license" tone="green" title="about.licenses">
            <p className="max-w-3xl"><T k="about.licenses.text" links={{ a: `${REPO}/blob/main/DATA-LICENSE.md` }} /></p>
          </Part>
        </div>
        <Footer />
      </main>
    </>
  );
}
