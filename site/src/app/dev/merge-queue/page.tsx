import { Suspense } from "react";
import { Footer } from "@/components/header";
import { Asking, DevHeader, Down, Later } from "@/components/dev";
import { MergeQueue } from "@/components/merge-queue";
import { T } from "@/components/text";
import { recorded, recordedTrains, trainsKept } from "@/lib/decided";
import { queue } from "@/lib/dev";
import { devMeta } from "@/lib/meta";
import { soon, within } from "@/lib/soon";

// The merge trains: the one that checks now in each lane, what comes next, what is stuck and why, and what landed.
// Only the project's own pages link here, and search engines are asked to leave it alone. It shows only what GitHub shows anyone.
export const generateMetadata = () => devMeta("en", "merge-queue");
export const dynamic = "force-dynamic";

/** What needs GitHub. The rest of the page never waits for it. */
async function ask() {
  const warn = (e: Error) => (console.warn(`/dev/merge-queue: ${e.message}`), null), kept = await recorded().catch(warn), token = !!process.env.GITHUB_TOKEN;
  // The lists still help while the trains can't be read, so each fails on its own.
  const [q, now] = kept ? [{ ...kept.queue, pulls: kept.items }, await recordedTrains().catch(warn)] : token ? await Promise.all([within(queue()).catch(warn), within(trainsKept()).catch(warn)]) : [null, null];
  return { q, now, token };
}
async function Lanes({ asked }: { asked: ReturnType<typeof ask> }) {
  const { q, now, token } = await asked;
  return q ? <MergeQueue q={q} first={now} /> : token ? <Later /> : <Down k="dev.token" />;
}

export default async function Merges() {
  const asked = ask();
  await soon(asked);
  return (
    <>
      <DevHeader page="merge-queue" />
      <main className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-8 px-5 py-5 pb-16 text-lg wrap-anywhere">
        <h1 className="sr-only"><T k="dev.merge-queue" /></h1>
        <Suspense fallback={<Asking />}><Lanes asked={asked} /></Suspense>
        <Footer />
      </main>
    </>
  );
}
