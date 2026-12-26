import { readFile } from "node:fs/promises";
import { join } from "node:path";

// A place's large files may be on R2 alone. Their old addresses on the site still work for people who use the data, and lead there.
// Files that are on the site never get here.
export async function GET(_: Request, { params }: { params: Promise<{ country: string; place: string; file: string[] }> }) {
  const { country, place, file } = await params, no = () => new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  if (![country, place].every((s) => /^[a-z0-9-]+$/.test(s)) || !file.every((s) => /^[\w-][\w.-]*$/.test(s))) return no();
  const { files } = await readFile(join(/*turbopackIgnore: true*/ process.cwd(), "public/places", country, place, "place.json"), "utf8").then((t) => JSON.parse(t) as { files?: string }, () => ({ files: undefined }));
  if (!files) return no();
  return new Response(null, { status: 307, headers: { Location: `${files}/${file.join("/")}`, "Cache-Control": "public, max-age=60" } });
}
