import type { Metadata } from "next";
import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Footer, Header } from "@/components/header";
import { SeePlace } from "@/components/did";
import { ShareCertificate } from "@/components/share";
import { Back, T } from "@/components/text";
import { NAME, ON_X, SITE } from "@/lib/brand";
import { findCertificate } from "@/lib/contributors";
import { cardPath, postcardOf, type Words } from "@/lib/postcard";

type Props = { params: Promise<{ path: string[] }> };
// Only a pull request newer than this version of the site asks GitHub, so "soon" and "not found" don't stay for long.
export const revalidate = 300;
export const generateStaticParams = () => [];
const find = async ({ params }: Props) => { return (await findCertificate((await params).path.join("/"))) ?? notFound(); };
/** The card's address, with the postcard's version when there is one, so the page, its link preview and its share button show the same picture. */
const cardFor = cache(async (path: string, title: string, made: string, shows: string) => `/certificates/${cardPath(path, await postcardOf({ path, title, made, shows: JSON.parse(shows) }))}`);
const cardOf = (w: Words) => cardFor(w.path, w.title, w.made, JSON.stringify(w.shows ?? null));

export async function generateMetadata(props: Props): Promise<Metadata> {
  const w = await find(props);
  if (w === "soon") return { title: "Certificate", robots: { index: false } };
  const title = w.title, images = [{ url: await cardOf(w), width: 2400, height: 1260, alt: `${w.title}. ${w.made}.` }];
  return { title, description: w.told, alternates: { canonical: `/contributors/${w.path}` }, openGraph: { title, description: w.told, url: `/contributors/${w.path}`, siteName: NAME, type: "website", images }, twitter: { ...ON_X, title, description: w.told, images } };
}

export default async function Certificate(props: Props) {
  const w = await find(props);
  if (w === "soon") return (
    <>
      <Header />
      <main className="mx-auto grid max-w-5xl gap-6 px-5 py-6 text-lg sm:py-10">
        <Link href="/contributors" className="-my-1 -ms-2 flex min-h-11 items-center justify-self-start rounded-lg px-2 font-medium text-link"><Back /> <T k="people.all" /></Link>
        <h1 className="serif text-4xl leading-tight"><T k="people.soon" /></h1>
        <Footer />
      </main>
    </>
  );
  const card = await cardOf(w), out = w.link.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {};
  return (
    <>
      <Header />
      <main className="mx-auto grid max-w-5xl gap-6 px-5 py-6 text-lg sm:py-10">
        <Link href={`/contributors#${w.user}`} className="-my-1 -ms-2 flex min-h-11 items-center justify-self-start rounded-lg px-2 font-medium text-link"><Back /> <T k="people.all" /></Link>
        <h1 className="sr-only">{w.title}</h1>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={card} alt={`Certificate for ${w.user}. ${w.title}. ${w.made}.`} width={1200} height={630} className="h-auto w-full rounded-lg bg-[#faf7f0] shadow-[0_1px_2px_rgb(0_0_0/.12),0_18px_50px_-12px_rgb(0_0_0/.35)]" />
        <div className="pt-2">
          <ShareCertificate page={`${SITE}/contributors/${w.path}`} image={card} title={w.title} text={w.told}>
            <Link href={w.link} {...out} className="flex min-h-14 items-center justify-center gap-2.5 rounded-lg bg-[#f3c56b] px-6 py-2 text-center text-xl font-semibold text-black hover:brightness-105 max-sm:col-span-2">{w.place ? <SeePlace place={w.place} /> : <T k="openmap" />}<span aria-hidden className="rtl:-scale-x-100">→</span></Link>
          </ShareCertificate>
        </div>
        <Footer />
      </main>
    </>
  );
}
