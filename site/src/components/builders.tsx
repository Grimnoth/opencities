import Image from "next/image";
import { Anchor } from "@/components/copy";
import { Icon } from "@/components/part";
import { T } from "@/components/text";
import { BUILDERS } from "@/lib/brand";

// A suspension bridge like the one in the logo, in its sky colors: the cable, its hangers and the deck.
const DECK = 262, height = (x: number) => 218 - 196 * ((x - 500) / 500) ** 2;
const hangers = (first: number) => Array.from({ length: 20 }, (_, i) => first + i * 50).map((x) => `M${x} ${height(x).toFixed(1)}V${DECK}`).join("");

// The small icons under each name, in this order. A builder shows only the pages they have.
const PAGES = [["linkedin", "LinkedIn"], ["github", "GitHub"], ["x", "X"], ["youtube", "YouTube"], ["website", <T key="website" k="fact.website" />]] as const;

/** The core builders, hanging from the bridge. Each portrait leads to their LinkedIn page, and the icons to their other pages too. */
export const Builders = () => (
  <section id="core-builders" className="relative scroll-mt-5 overflow-hidden rounded-lg border border-line pb-7 md:col-span-2">
    <div className="mx-auto grid gap-3 px-6 pt-7 text-center md:h-[263px] md:max-w-[29rem] md:content-start md:px-0 md:pt-9">
      {/* The space before the heading is as wide as the link after it, so the heading stays in the middle of the bridge. */}
      <div className="flex items-center justify-center sm:ps-11">
        <h2 className="text-[2rem] leading-tight md:text-[2.4rem]"><T k="about.builders" /></h2>
        <Anchor id="core-builders" title="about.builders" />
      </div>
      <p className="text-balance md:text-[17px]"><T k="about.feedback.text" /></p>
    </div>
    <svg viewBox={`0 0 1000 ${DECK + 1}`} preserveAspectRatio="none" fill="none" aria-hidden className="mt-3 block h-28 w-full md:absolute md:inset-x-0 md:top-0 md:mt-0 md:h-[263px] [&_path]:[vector-effect:non-scaling-stroke]">
      <defs><linearGradient id="bridge-sky" gradientUnits="userSpaceOnUse" x1="0" y1="20" x2="0" y2={DECK}><stop stopColor="#3c80b9" /><stop offset=".6" stopColor="#8fb0c6" /><stop offset="1" stopColor="#e3a77c" /></linearGradient></defs>
      <path d={hangers(12.5)} stroke="url(#bridge-sky)" />
      <path d={hangers(37.5)} stroke="url(#bridge-sky)" className="max-md:hidden" />
      <path d="M0 22Q500 414 1000 22" stroke="url(#bridge-sky)" strokeWidth="3" />
      <path d={`M0 ${DECK - 0.5}H1000`} stroke="#e3a77c" strokeWidth="3" />
    </svg>
    <ul className="grid grid-cols-2 gap-x-4 gap-y-7 px-6 sm:grid-cols-4 sm:gap-x-6 sm:px-7">
      {BUILDERS.map((person) => (
        <li key={person.name}>
          <a href={person.linkedin} target="_blank" rel="noopener noreferrer" className="group block">
            <span className="block overflow-hidden rounded-b-lg border border-line">
              <Image src={person.photo} alt={person.name} width={464} height={464} unoptimized className="aspect-square w-full object-cover transition-transform duration-500 ease-out motion-safe:group-hover:scale-105 motion-safe:group-focus-visible:scale-105" />
            </span>
            <span className="serif mt-3 block text-[1.3rem] leading-tight underline decoration-transparent decoration-1 underline-offset-4 transition-colors duration-300 group-hover:decoration-current sm:max-lg:text-lg">{person.name}</span>
          </a>
          <div className="-ms-1.5 mt-1.5 flex flex-wrap">
            {PAGES.map(([page, label]) => person[page] && (
              <a key={page} href={person[page]} target="_blank" rel="noopener noreferrer" className="grid size-7 place-items-center rounded text-muted transition-colors hover:text-ink">
                <Icon name={page} size={17} />
                <span className="sr-only">{person.name}, {label}</span>
              </a>
            ))}
          </div>
        </li>
      ))}
    </ul>
  </section>
);
