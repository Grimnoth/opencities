import { namesOfChanges } from "@/lib/contributors";

// The names of the buildings behind every change, for the search on the contributors page. The page asks for them only when someone searches, so it opens as fast without them.
export const dynamic = "force-static", revalidate = 3600;
export const GET = async () => Response.json(await namesOfChanges());
