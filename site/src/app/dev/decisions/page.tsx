import { Footer, Header } from "@/components/header";
import { DecisionBoard } from "@/components/decisions";
import { Other } from "@/components/dev";
import { T } from "@/components/text";
import { board, recorded, trusted } from "@/lib/decided";
import { devMeta } from "@/lib/meta";

// The pull requests that wait on a maintainer's decision, as cards, with one button that copies the choices as JSON for the reader's own agent.
// Nothing links here, and search engines are asked to leave it alone. It shows only what GitHub shows anyone, and sends nothing.
export const generateMetadata = () => devMeta("en", "decisions");
export const dynamic = "force-dynamic";

export default async function Decisions() {
  const fixed = await recorded().catch((e: Error) => (console.warn(`/dev/decisions: ${e.message}`), null));
  const b = fixed ?? (process.env.GITHUB_TOKEN ? await board().catch((e: Error) => (console.warn(`/dev/decisions: ${e.message}`), null)) : null);
  const people = b?.trusted ?? await trusted();
  return (
    <>
      <Header />
      <main className="mx-auto grid w-full max-w-5xl gap-5 px-5 py-10 pb-40 text-lg">
        <h1 className="text-[clamp(2.25rem,5vw,3.5rem)] leading-none"><T k="dev.decisions" /></h1>
        <p className="max-w-3xl"><T k="dev.decisions.about" /></p>
        <p className="max-w-3xl text-base text-muted"><T k="dev.decisions.private" /></p>
        <p className="max-w-3xl text-base text-muted"><T k="dev.decisions.trusted" values={{ people: people.length ? `\u2066${people.join(", ")}\u2069` : "–" }} /> <T k="dev.decisions.format" links={{ a: "https://github.com/william-wei-zhu/opencities/blob/main/docs/decision-cards.md" }} /></p>
        <Other to="queue" />
        {b ? <DecisionBoard b={b} /> : <p className="rounded-xl border border-line bg-surface p-5"><T k={process.env.GITHUB_TOKEN ? "dev.down" : "dev.decisions.token"} /></p>}
        <Footer />
      </main>
    </>
  );
}
