import { Footer } from "@/components/header";
import { DevHeader } from "@/components/dev";
import { RulesPage } from "@/components/rules";
import { T } from "@/components/text";
import { recorded, review } from "@/lib/decided";
import { devMeta } from "@/lib/meta";
import { appOf } from "@/lib/sign-in";
import { notFound } from "next/navigation";

export const generateMetadata = () => devMeta("en", "rules");
export const dynamic = "force-dynamic";

export default async function Rules() {
  // Without a sign-in here, as on a fork, nobody could choose.
  if (!appOf()) notFound();
  const warn = (e: Error) => (console.warn(`/dev/approvals-queue/rules: ${e.message}`), null), b = await recorded().catch(warn) ?? (process.env.GITHUB_TOKEN ? await review().catch(warn) : null);
  return (
    <>
      <DevHeader page="approvals-queue" />
      <main className="mx-auto grid w-full max-w-5xl grid-cols-1 gap-5 px-5 py-10 text-lg wrap-anywhere">
        <h1 className="text-[clamp(2.25rem,5vw,3.5rem)] leading-none"><T k="dev.rules" /></h1>
        <RulesPage b={b} />
        <Footer />
      </main>
    </>
  );
}
