// Draws certificate cards with the site's own code, without starting the site, to look at them before they go live.
// Run from site/: SITE=https://opencities.dev npx tsx scripts/certificate-cards.tsx OUT_FOLDER andyszy/985 tbrecheisen/987
// The words come from the live certificate, as site/scripts/postcard.mjs reads them. The postcard comes from POSTCARDS_URL, or else
// from public/postcards/, as on the site. Each card is written twice, with the postcard and as it is today, at full size and at the
// half size that most sites show.
import { existsSync } from "node:fs";
import { cp, mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";
import { certificate } from "../src/lib/certificate.tsx";
import type { Certificate } from "../src/lib/contributors.ts";
import { loadPostcard, postcardOf } from "../src/lib/postcard.ts";
import { wordsOf } from "./postcard.mjs";

const [out = "cards", ...paths] = process.argv.slice(2);
const save = async (name: string, jpg: Buffer) => {
  await writeFile(`${out}/${name}.jpg`, jpg);
  await sharp(jpg).resize(1200).jpeg({ quality: 85 }).toFile(`${out}/${name}-half.jpg`);
  console.log(`${out}/${name}.jpg`);
};

await mkdir(out, { recursive: true });
for (const path of paths) {
  const [user, n] = path.split("/"), pull = await fetch(`https://api.github.com/repos/william-wei-zhu/opencities/pulls/${n}`).then((r) => r.json()), said = await wordsOf(user, n, pull);
  // Today's card shows the place's own picture, which a copy of the repository has only once the site is prepared.
  if (said.picture && !existsSync(`public/places/${said.picture}/preview.jpg`)) for (const f of ["preview.jpg", "place.json"]) await cp(`../places/${said.picture}/${f}`, `public/places/${said.picture}/${f}`);
  const work: Certificate = { user, path, name: user, title: said.title, made: said.made, told: said.made, link: "", place: null, picture: said.picture, shows: said.shows };
  const newest = await postcardOf(work, null, true, { wait: 10_000 }), postcard = newest && (await loadPostcard(work, newest.version, 20_000));
  console.log(`${path}: ${work.title} | ${work.made} | ${postcard ? `postcard of ${postcard.place}` : "no postcard"}`);
  if (postcard) await save(`card-${n}`, await certificate(work, postcard));
  await save(`today-${n}`, await certificate(work, null));
}
