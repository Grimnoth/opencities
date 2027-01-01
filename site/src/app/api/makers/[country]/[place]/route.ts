import { makers } from "@/lib/contributors";

// Who built one place. It only changes with a new version of the site, so each answer is made once and kept.
export const dynamic = "force-static", revalidate = false;
export const generateStaticParams = () => [];

export async function GET(_: Request, { params }: { params: Promise<{ country: string; place: string }> }) {
  const { country, place } = await params, found = await makers(`${country}/${place}`);
  return found ? Response.json(found) : new Response("Not found", { status: 404 });
}
