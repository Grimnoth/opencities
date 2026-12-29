import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { NAME } from "./brand";
import type { Certificate } from "./contributors";
import { bandOf, creditParts, NOTICE, type Postcard, withCredit } from "./postcard";
import { sizeOf } from "./pull";

/** The size that LinkedIn, X and others show in full. Drawn at twice this. */
export const SIZE = { width: 1200, height: 630 }, EDGE = 56, LOGO = 68;
const FACE = 80, CREDIT = 10.5;
/** Where the picture starts and where it is in full view. Between them it melts into the paper. */
const START = 600, FULL = 820, SKIP = 140;
/** One color for all the words. */
export const PAPER = "#faf7f0", INK = "#16140f";
export const u = (n: number) => n * 2;
/** Files listed for the certificates in next.config.ts. Without the comment inside, the build would pack the whole project with them. */
export const file = (...path: string[]) => readFile(join(/*turbopackIgnore: true*/ process.cwd(), ...path));
const url = (data: Buffer | string, type: string) => `data:image/${type};base64,${Buffer.from(data).toString("base64")}`;

/** The picture on the right, melting into the paper on its left. A place's opening view is twice as wide as the room for it, so it is cut. A postcard is taken to fit that room exactly, so nothing of it is cut.
 * A postcard comes from storage, so it must be the size postcard.mjs takes, and is read only up to 20 million pixels; a place's own view is read as before. */
const POSTCARD = { width: 1200, height: 1260 };
async function melt(from: Buffer, cut = true) {
  const width = u(SIZE.width - START), height = u(SIZE.height), end = u(FULL - START), paper = [0xfa, 0xf7, 0xf0];
  if (!cut) {
    const { width: w, height: h } = await sharp(from, { limitInputPixels: 2e7 }).metadata();
    if (w !== POSTCARD.width || h !== POSTCARD.height) throw new Error(`a postcard is ${POSTCARD.width} x ${POSTCARD.height}, not ${w} x ${h}`);
  }
  const sized = cut ? sharp(from).resize(u(SIZE.width), height, { kernel: "lanczos3" }).extract({ left: u(SKIP), top: 0, width, height }) : sharp(from, { limitInputPixels: 2e7 }).resize(width, height, { fit: "cover", kernel: "lanczos3" });
  const pixels = await sized.removeAlpha().raw().toBuffer();
  let grain = 7;
  for (let x = 0; x < end; x++) {
    const t = x / end, keep = t * t * t * (t * (t * 6 - 15) + 10);
    for (let y = 0; y < height; y++) {
      // A trace of grain, so the fade doesn't show as stripes.
      grain = (grain * 16807) % 2147483647;
      const at = (y * width + x) * 3;
      for (const k of [0, 1, 2]) pixels[at + k] = Math.floor(paper[k] + (pixels[at + k] - paper[k]) * keep + grain / 2147483647);
    }
  }
  return { input: pixels, raw: { width, height, channels: 3 as const }, left: u(START), top: 0 };
}

/** The place in 3D, on the right, for a badge. */
export async function picture({ picture: p }: Pick<Certificate, "picture">) {
  return p ? melt(await file("public/places", p, "preview.jpg")) : null;
}

/** The map on the card and its credit, which the data licence requires wherever the map is shown: the postcard with the credit that the map showed when it was taken, else the place's opening view with the place's credit.
 * Each source keeps its name as it wrote it. Without a readable place.json, the credit is OpenCities and OpenStreetMap alone, which every place uses. Null for the logo.
 * A postcard's picture that can't be read throws, so that today's card isn't kept under the postcard's address. */
async function mapOf(work: Certificate, card: Loaded | null) {
  if (card) return { art: await melt(card.shot, false), band: bandOf(card.credit) };
  if (!work.picture) return null;
  const [view, credit] = await Promise.all([file("public/places", work.picture, "preview.jpg"), placeCredit(work.picture)]);
  return { art: await melt(view), band: bandOf(credit) };
}
/** The place's credit, or null when its place.json can't be read, isn't JSON or lists its sources wrongly. */
async function placeCredit(picture: string) {
  try {
    const sources = JSON.parse((await file("public/places", picture, "place.json")).toString("utf8"))?.sources ?? [];
    if (!Array.isArray(sources) || !sources.every((s) => typeof s?.name === "string" && (s.license === undefined || typeof s.license === "string"))) throw new Error("its sources aren't a list of names");
    return creditParts(sources);
  } catch (e) { console.warn(`No credit for ${picture}: ${(e as Error).message}`); return null; }
}

/** Their GitHub picture, or nothing when GitHub doesn't answer. */
async function face(user: string) {
  try {
    const r = await fetch(`https://github.com/${user}.png?size=160`, { signal: AbortSignal.timeout(5000) });
    if (!r.ok) throw new Error(`GitHub answered ${r.status}`);
    return url(await sharp(Buffer.from(await r.arrayBuffer())).resize(u(FACE), u(FACE)).png().toBuffer(), "png");
  } catch (e) { console.warn(`No GitHub picture for ${user}: ${(e as Error).message}`); return null; }
}

const fonts = () => Promise.all([file("assets/GeistSerif-Regular.ttf"), ...["Regular", "SemiBold"].map((f) => file("..", `node_modules/geist/dist/fonts/geist-sans/Geist-${f}.ttf`))]).then(([serif, sans, bold]) => [{ name: "Serif", data: serif, weight: 400 as const }, { name: "Sans", data: sans, weight: 400 as const }, { name: "Sans", data: bold, weight: 600 as const }]);
/** Letters that Geist lacks, for credits that name a source in its own script. Each is read only when a credit needs it. */
const SCRIPTS: [RegExp, string][] = [[/[\u0370-\u052f]/, "noto-serif/400Regular/NotoSerif"], [/[\u3040-\u30ff]/, "noto-serif-jp/400Regular/NotoSerifJP"], [/[\uac00-\ud7af]/, "noto-serif-kr/400Regular/NotoSerifKR"], [/[\u4e00-\u9fff]/, "noto-serif-sc/400Regular/NotoSerifSC"], [/[\u0590-\u05ff]/, "noto-serif-hebrew/400Regular/NotoSerifHebrew"], [/[\u0600-\u06ff]/, "noto-naskh-arabic/400Regular/NotoNaskhArabic"], [/[\u0900-\u097f]/, "noto-serif-devanagari/400Regular/NotoSerifDevanagari"], [/[\u0e00-\u0e7f]/, "noto-serif-thai/400Regular/NotoSerifThai"]];
export const scriptsOf = (text: string) => SCRIPTS.filter(([letters]) => letters.test(text)).map(([, font]) => font);
const more = (text: string): Promise<{ name: string; data: Buffer; weight: 400 }[]> => Promise.all(scriptsOf(text).map((f) => file("..", `node_modules/@expo-google-fonts/${f}_400Regular.ttf`).then((data) => ({ name: f.split("/").at(-1)!, data, weight: 400 as const }))));


/** A postcard with its picture, as `loadPostcard` gives it. */
type Loaded = Postcard & { shot: Buffer };

/** The credit's band, in the picture's bottom right corner: as wide as the picture at most, and at most a third of the card's height, so the upper two thirds of the picture
 * and the contributor's face stay clear. Its letters shrink for a long credit, to no less than BAND.least, and a word longer than a line breaks.
 * The band is drawn on its own and its height is measured from its pixels, not guessed. A credit that still doesn't fit keeps the notice and as much after it as fits, cut at a word, and ends in "…". */
export const BAND = { room: SIZE.width - START, most: Math.floor(SIZE.height / 3), least: 7 };
/** A first guess of the letters' size, which errs small: the drawing then shows whether it fits. */
export function bandSize(text: string) {
  const wide = [...text].reduce((n, c) => n + (c.charCodeAt(0) > 0x2e7f ? 1 : 0.62), 0);
  const tall = (size: number) => Math.ceil((wide * size) / ((BAND.room - 20) * 0.8)) * size * 1.4 + 8;
  let size = CREDIT;
  while (size > BAND.least && tall(size) > BAND.most) size -= 0.5;
  return size;
}
type Type = { name: string; data: Buffer; weight: 400 | 600 }[];
/** The band alone, drawn into a picture one pixel taller than it may be. Null when it is taller: its last row has ink. */
async function bandAt(text: string, size: number, type: Type) {
  const scripts = type.filter((t) => t.name !== "Serif" && t.name !== "Sans").map((t) => t.name), width = u(BAND.room), height = u(BAND.most) + 1;
  const drawn = new ImageResponse(
    <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "flex-start", width: "100%", height: "100%" }}>
      <div style={{ display: "flex", maxWidth: width, padding: `${u(4)}px ${u(10)}px`, background: "rgba(10,10,10,.62)", color: "#fff", fontFamily: ["Sans", ...scripts].join(", "), fontSize: u(size), lineHeight: 1.4, fontWeight: 400, wordBreak: "break-word", borderTopLeftRadius: u(6) }}>{text}</div>
    </div>,
    { width, height, fonts: type },
  );
  const { data } = await sharp(Buffer.from(await drawn.arrayBuffer())).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const ink = (y: number) => { for (let x = 0; x < width; x++) if (data[(y * width + x) * 4 + 3]) return true; return false; };
  if (ink(height - 1)) return null;
  let tall = height - 1, left = width;
  while (tall > 0 && !ink(tall - 1)) tall--;
  for (let y = 0; y < tall; y++) for (let x = 0; x < left; x++) if (data[(y * width + x) * 4 + 3]) { left = x; break; }
  if (!tall || left >= width) return null;
  return { input: await sharp(data, { raw: { width, height, channels: 4 } }).extract({ left, top: 0, width: width - left, height: tall }).png().toBuffer(), left: u(SIZE.width) - (width - left), top: u(SIZE.height) - tall };
}
/** The credit's band, at the largest size that fits, else at the least size, shortened at a word after the notice, as far as it fits. */
export async function band(text: string, type: Type) {
  const first = bandSize(text), fits = (await bandAt(text, first, type)) ?? (first > BAND.least ? await bandAt(text, BAND.least, type) : null);
  if (fits) return fits;
  // Every place it may stop: after a word, never on a bare "|" or "©", and never inside the notice. The longest that fits is found by halving.
  const ends = [...new Set([...text.slice(NOTICE.length).matchAll(/\s/g)].map((m) => text.slice(0, NOTICE.length + m.index).replace(/(?:\s*[|©])+\s*$/, "").length))].filter((n) => n >= NOTICE.length).sort((a, b) => a - b);
  let low = -1, high = ends.length, best = null;
  while (high - low > 1) {
    const mid = (low + high) >> 1, at = await bandAt(`${text.slice(0, ends[mid])} …`, BAND.least, type);
    if (at) { best = at; low = mid; } else high = mid;
  }
  return best ?? bandAt(`${NOTICE} …`, BAND.least, type);
}

/** The certificate as JPEG, which every site accepts and loads quickly. With a postcard, it shows that instead of the place's opening view.
 * The credit's band is drawn on its own: when it can't be with the letters of other scripts, it is drawn without them, and at worst the card has no map, as a card without a postcard or picture has, rather than a map without its credit or no card. */
export async function certificate(work: Certificate, card: Loaded | null = null): Promise<Buffer> {
  const [map, avatar, logo, own] = await Promise.all([mapOf(work, card), face(work.user), file("public/brand/logo-large.webp").then((b) => sharp(b).resize(860, 860).png().toBuffer()).then((b) => url(b, "png")), fonts()]);
  const shown = await withCredit(map, () => creditBand(work, map!.band, own));
  return draw(work, shown?.map.art ?? null, shown?.credit ?? null, avatar, logo, own);
}
async function creditBand(work: Certificate, text: string, own: Type) {
  const extra = await more(text).catch((e) => { console.warn(`No letters for ${work.path}'s credit: ${(e as Error).message}`); return []; });
  for (const type of extra.length ? [[...own, ...extra], own] : [own]) {
    try { return await band(text, type); } catch (e) { console.warn(`${work.path}'s credit can't be drawn${type.length > own.length ? " with other scripts" : ""}: ${(e as Error).message}`); }
  }
  return null;
}

async function draw(work: Certificate, art: Awaited<ReturnType<typeof melt>> | null, credit: Awaited<ReturnType<typeof band>> | null, avatar: string | null, logo: string, type: Type) {
  const size = sizeOf(work.user, work.title.slice(work.user.length + 1));
  const drawn = new ImageResponse(
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", position: "relative", width: "100%", height: "100%", padding: u(EDGE), color: INK, fontFamily: "Sans", fontSize: u(24) }}>
      {/* eslint-disable @next/next/no-img-element */}
      <div style={{ display: "flex", alignItems: "center", fontSize: u(36), fontWeight: 600, letterSpacing: "-0.02em" }}><img src={logo} alt="" width={u(LOGO)} height={u(LOGO)} style={{ marginRight: u(14) }} />{NAME}</div>
      <div style={{ display: "flex", flexDirection: "column", width: u(640) }}>
        {/* The name is a little larger than the rest, on a line of its own. */}
        <div style={{ display: "flex", flexDirection: "column", fontFamily: "Serif", fontSize: u(size), lineHeight: 1, letterSpacing: "-0.025em" }}>
          <div style={{ display: "flex", fontSize: u(Math.min(size * 1.22, 1320 / work.user.length)), whiteSpace: "nowrap" }}>{work.user}</div>
          <div style={{ display: "flex" }}>{work.title.slice(work.user.length + 1)}</div>
        </div>
        <div style={{ display: "flex", lineHeight: 1.35, marginTop: u(24), maxWidth: u(550), textWrap: "balance" }}>{work.made}</div>
      </div>
      <div style={{ display: "flex", fontSize: u(20) }}>opencities.dev</div>
      {!art && <img src={logo} alt="" width={u(360)} height={u(360)} style={{ position: "absolute", left: u(675), top: u(135) }} />}
      <div style={{ display: "flex", position: "absolute", right: u(EDGE), top: u(EDGE) }}>
        {avatar ? <img src={avatar} alt="" width={u(FACE)} height={u(FACE)} style={{ borderRadius: u(FACE / 2), boxShadow: `0 0 0 ${u(4)}px ${PAPER}` }} /> : <div style={{ display: "flex", width: u(FACE), height: u(FACE), borderRadius: u(FACE / 2), background: PAPER, alignItems: "center", justifyContent: "center", fontSize: u(28) }}>{work.user[0].toUpperCase()}</div>}
      </div>
    </div>,
    { width: u(SIZE.width), height: u(SIZE.height), fonts: type },
  );
  return sharp({ create: { width: u(SIZE.width), height: u(SIZE.height), channels: 3, background: PAPER } }).composite([...(art ? [art] : []), { input: Buffer.from(await drawn.arrayBuffer()) }, ...(credit ? [credit] : [])]).jpeg({ quality: 90, mozjpeg: true, chromaSubsampling: "4:4:4" }).toBuffer();
}
