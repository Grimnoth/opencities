import { Suspense } from "react";
import { Sections, Windowed } from "@/components/dashboard";
import { Footer } from "@/components/header";
import { DevHeader } from "@/components/dev";
import { T } from "@/components/text";
import { dashboard, pulse } from "@/lib/dev";
import { devMeta } from "@/lib/meta";

// The project's key numbers, for anyone curious: how much of the world is built, how fast it opens and how real it looks.
// Only the project's own pages link here, and search engines are asked to leave it alone.
// The page is the same for everyone and kept for an hour. It holds every window, and the browser shows the one in the address (?w=7d), so a link keeps its window.
export const generateMetadata = () => devMeta("en", "metrics");
export const revalidate = 3600;

export default async function Metrics() {
  const [d, p] = await Promise.all([dashboard(), pulse().catch((e: Error) => (console.warn(`/dev/metrics: ${e.message}`), null))]);
  return (
    <>
      <DevHeader page="metrics" />
      <main className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-10 text-lg">
        <div className="grid gap-4">
          <h1 className="text-[clamp(2.25rem,5vw,3.5rem)] leading-none"><T k="dev.metrics" /></h1>
          <p className="max-w-3xl"><T k="dev.metrics.about" /></p>
        </div>
        {/* Without the address yet, as when the page is first sent, it shows the last day. */}
        <Suspense fallback={<Sections d={d} p={p} w="1d" />}><Windowed d={d} p={p} /></Suspense>
        <Footer />
      </main>
    </>
  );
}
