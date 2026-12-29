import { Footer, Header } from "@/components/header";
import { Down, Other, QueueView } from "@/components/dev";
import { T } from "@/components/text";
import { queue } from "@/lib/dev";
import { devMeta } from "@/lib/meta";

// The review queue, for anyone curious. Nothing links here, and search engines are asked to leave it alone.
export const generateMetadata = () => devMeta("en", "queue");
export const dynamic = "force-dynamic";

export default async function Queue() {
  const q = process.env.GITHUB_TOKEN ? await queue().catch((e: Error) => (console.warn(`/dev/queue: ${e.message}`), null)) : null;
  return (
    <>
      <Header />
      <main className="mx-auto grid w-full max-w-5xl grid-cols-1 gap-5 px-5 py-10 text-lg">
        <h1 className="text-[clamp(2.25rem,5vw,3.5rem)] leading-none"><T k="dev.queue" /></h1>
        <p className="max-w-3xl"><T k="dev.queue.about" /></p>
        <Other to="metrics" />
        <Other to="decisions" />
        {q ? <QueueView q={q} /> : <Down k={process.env.GITHUB_TOKEN ? "dev.down" : "dev.token"} />}
        <Footer />
      </main>
    </>
  );
}
