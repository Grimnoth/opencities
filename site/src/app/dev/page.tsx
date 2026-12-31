import { Footer } from "@/components/header";
import { DevHeader, DevPages } from "@/components/dev";
import { T } from "@/components/text";
import { devMeta } from "@/lib/meta";

// The project's own pages, in one list. Only they link here, and search engines are asked to leave it alone.
export const generateMetadata = () => devMeta("en", "all");

export default function Dev() {
  return (
    <>
      <DevHeader page="all" />
      <main className="mx-auto grid w-full max-w-5xl gap-5 px-5 py-10 text-lg">
        <h1 className="text-[clamp(2.25rem,5vw,3.5rem)] leading-none"><T k="dev.all" /></h1>
        <p className="max-w-3xl"><T k="dev.all.about" /></p>
        <DevPages />
        <Footer />
      </main>
    </>
  );
}
