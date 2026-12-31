import { Footer } from "@/components/header";
import { DevHeader, Down } from "@/components/dev";
import { ReviewQueue } from "@/components/review";
import { T } from "@/components/text";
import { recorded, review } from "@/lib/decided";
import { devMeta } from "@/lib/meta";

// Every open pull request in one list: what needs a person, as cards that a maintainer who signs in can answer here and everybody can copy as JSON for their own agent, what goes on by itself, and what landed in the last day.
// Only the project's own pages link here, and search engines are asked to leave it alone. It shows only what GitHub shows anyone.
export const generateMetadata = () => devMeta("en", "queue");
export const dynamic = "force-dynamic";

export default async function Queue() {
  const warn = (e: Error) => (console.warn(`/dev/queue: ${e.message}`), null), b = await recorded().catch(warn) ?? (process.env.GITHUB_TOKEN ? await review().catch(warn) : null);
  return (
    <>
      <DevHeader page="queue" />
      <main className="mx-auto grid w-full max-w-5xl grid-cols-1 gap-5 px-5 py-10 pb-40 lg:gap-4 lg:py-6 lg:pb-40 text-lg wrap-anywhere">
        <h1 className="text-[clamp(2.25rem,5vw,3.5rem)] leading-none lg:text-4xl"><T k="dev.queue" /></h1>
        <p className="max-w-3xl max-sm:hidden lg:hidden"><T k="dev.queue.about" /></p>
        {b ? <ReviewQueue b={b} /> : <Down k={process.env.GITHUB_TOKEN ? "dev.down" : "dev.token"} />}
        <p className="hidden max-w-3xl text-base text-muted lg:block"><T k="dev.queue.about" /></p>
        <p className="max-w-3xl text-base text-muted"><T k="dev.decisions.private" /></p>
        <p className="max-w-3xl text-base text-muted"><T k="dev.decisions.trusted" /> <T k="dev.decisions.format" links={{ a: "https://github.com/william-wei-zhu/opencities/blob/main/docs/decision-cards.md" }} /></p>
        <p className="max-w-3xl text-base text-muted"><T k="dev.queue.note" /></p>
        <Footer />
      </main>
    </>
  );
}
