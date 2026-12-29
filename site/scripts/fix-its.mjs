// The newest Fix-it cards, for maintainers: writes one page on this computer with each picture, its marks and a link that opens the spot. See docs/fix-it-cards.md.
//   FIRESTORE_PROJECT=... GOOGLE_TOKEN=$(gcloud auth print-access-token) npm run fix-its
//   npm run fix-its -- 50        the newest 50 instead of 25
// The pictures are never public, because anyone can send any picture. Don't share the page.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { SITE } from "../src/lib/brand.ts";
import { firestore } from "../src/lib/firestore.ts";
import { jpegIn, linkOf } from "../src/lib/fix-it.ts";
import { newest } from "../src/lib/fix-its.ts";

const root = resolve(import.meta.dirname, "../.."), words = JSON.parse(readFileSync(join(root, "site/src/i18n/en.json"), "utf8"));
const safe = (x) => String(x).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), KINDS = { w: "way", r: "relation", n: "node" };

/** The page. Everything on a card is checked and escaped once more, because anyone could have sent it. */
export function pageOf(cards, site = SITE) {
  const one = ({ report: r, at, picture }) => {
    const jpeg = jpegIn(picture);
    return `<article><h2>${safe(r.place)}</h2><p>${safe(new Date(at).toISOString().slice(0, 16).replace("T", " "))} UTC · <a href="${safe(linkOf(site, r))}" target="_blank" rel="noopener noreferrer">Open the spot</a>${r.version ? ` · version ${safe(r.version.slice(0, 9))}` : ""}</p>
<div class="picture">${jpeg ? `<img alt="" src="data:image/jpeg;base64,${jpeg}">${r.marks.map((m, i) => `<b style="left:${m.x / 10}%;top:${m.y / 10}%">${i + 1}</b>`).join("")}` : "<p>The picture can't be shown.</p>"}</div>
<ol>${r.marks.map((m) => `<li>${safe(words[`fix.${m.tag}`])}: ${m.on ? `<a href="https://www.openstreetmap.org/${KINDS[m.on[0]]}/${safe(m.on.slice(1))}" target="_blank" rel="noopener noreferrer">${safe(m.on)}</a>` : "no map id"}, ${m.lat.toFixed(6)}, ${m.lon.toFixed(6)}</li>`).join("")}</ol></article>`;
  };
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'"><meta name="viewport" content="width=device-width"><title>Fix-it cards</title>
<style>body{font:16px/1.5 system-ui,sans-serif;max-width:900px;margin:auto;padding:16px}article{border-top:1px solid #ccc;padding:16px 0}h2,p{margin:0}.picture{position:relative;margin:12px 0;width:fit-content}.picture img{display:block;max-width:100%}.picture b{position:absolute;translate:-50% -50%;width:26px;height:26px;border-radius:50%;background:#b3261e;border:3px solid #faf7f0;color:#fff;font-size:14px;line-height:26px;text-align:center}</style>
<h1>Fix-it cards</h1><p>${cards.length} cards, the newest first. Anyone can send any picture, so don't share this page.</p>
${cards.map(one).join("\n")}</html>\n`;
}

async function main(asked) {
  const { FIRESTORE_PROJECT: project, GOOGLE_TOKEN: token, FIRESTORE_HOST: host } = process.env, most = Number(asked ?? 25);
  if (!project || (!token && !host)) throw new Error("Set FIRESTORE_PROJECT and GOOGLE_TOKEN first. See docs/fix-it-cards.md.");
  if (!Number.isInteger(most) || most < 1 || most > 300) throw new Error("Give a number of cards from 1 to 300.");
  const store = firestore(project, async () => token ?? "owner", host), cards = [];
  // One picture at a time, because each is up to 0.7 MB.
  for (const card of await newest(store, most)) cards.push({ ...card, picture: (await store.get(`fixpictures/${card.report.id}`))?.picture });
  const file = join(root, ".cache/fix-it-cards.html");
  mkdirSync(join(root, ".cache"), { recursive: true });
  writeFileSync(file, pageOf(cards), { mode: 0o600 });
  console.log(`${cards.length} cards are in ${file}. Delete it when you are done.`);
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await main(process.argv[2]).catch((e) => { console.error(e.message); process.exit(1); });
