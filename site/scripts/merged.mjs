// Saves the list of merged pull requests with a new version of the site, so the certificates work even when GitHub refuses to answer. `npm run build` runs it after the maps are ready.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { listToSave, SAVED } from "../src/lib/merged.ts";

const own = process.env.VERCEL_ENV === "production", list = await listToSave({ own });
if (list) {
  writeFileSync(join(import.meta.dirname, "../public/places", SAVED), JSON.stringify(list));
  console.log(`Saved ${list.length} merged pull requests.`);
} else if (own) {
  // The version that is live has a good list, so it stays until the next try.
  console.error("Neither GitHub nor the live site gave a list of merged pull requests. Deploy again in a few minutes.");
  process.exit(1);
} else console.warn("Going on without the merged pull requests.");
