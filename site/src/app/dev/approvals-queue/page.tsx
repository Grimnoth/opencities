import { Suspense } from "react";
import { Footer } from "@/components/header";
import { Asking, DevHeader, Down, Later } from "@/components/dev";
import { ReviewQueue } from "@/components/review";
import { T } from "@/components/text";
import { recorded, recordedTrains, review, trainsKept } from "@/lib/decided";
import { devMeta } from "@/lib/meta";
import { soon, within } from "@/lib/soon";

// Every open pull request in one list: what needs a person, as cards that a maintainer who signs in can answer here and everybody can copy as JSON for their own agent, what goes on by itself, and what landed in the last day.
// Only the project's own pages link here, and search engines are asked to leave it alone. It shows only what GitHub shows anyone.
export const generateMetadata = () => devMeta("en", "approvals-queue");
export const dynamic = "force-dynamic";

/** What needs GitHub. The rest of the page never waits for it. */
async function ask() {
  const warn = (e: Error) => (console.warn(`/dev/approvals-queue: ${e.message}`), null), b = await recorded().catch(warn) ?? (process.env.GITHUB_TOKEN ? await within(review()).catch(warn) : null);
  // Which approvals no longer count is only a help here, so the page never waits for a second try.
  const now = b && (process.env.DECISIONS_FIXTURE ? await recordedTrains().catch(warn) : process.env.GITHUB_TOKEN ? await within(trainsKept(), 5000).catch(warn) : null);
  return { b, now };
}
async function Cards({ asked }: { asked: ReturnType<typeof ask> }) {
  const { b, now } = await asked;
  return b ? <ReviewQueue b={b} first={now} /> : process.env.GITHUB_TOKEN ? <Later /> : <Down k="dev.token" />;
}

export default async function Queue() {
  const asked = ask();
  await soon(asked);
  return (
    <>
      <DevHeader page="approvals-queue" />
      <main data-sideways className="mx-auto grid w-full max-w-5xl grid-cols-1 gap-5 px-5 py-5 pb-40 lg:gap-4 text-lg wrap-anywhere">
        <h1 className="sr-only"><T k="dev.approvals-queue" /></h1>
        <Suspense fallback={<Asking />}><Cards asked={asked} /></Suspense>
        <p className="max-w-3xl text-base text-muted"><T k="dev.decisions.private" /></p>
        <p className="max-w-3xl text-base text-muted"><T k="dev.decisions.trusted" /> <T k="dev.decisions.format" links={{ a: "https://github.com/william-wei-zhu/opencities/blob/main/docs/decision-cards.md" }} /></p>
        <p className="max-w-3xl text-base text-muted"><T k="dev.queue.note" /></p>
        <Footer />
      </main>
    </>
  );
}
