// Pictures of the landmarks whose likeness /dev/metrics scores, always from the same spots, so a picture changes only when the map does.
//   PREPARE_ONLY="fr/paris" npm run prepare-data -w site
//   node site/scripts/realism/shoot.mjs OUT_FOLDER fr/paris          ONLY="fr/paris/w5013364" takes only these
// It draws without a graphics card, so any machine on GitHub takes the same picture. See landmarks.json for the spots.
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { serve } from "../frames.mjs";

const [out, ...places] = process.argv.slice(2), only = process.env.ONLY?.split(" ");
const all = JSON.parse(readFileSync(new URL("landmarks.json", import.meta.url), "utf8")), problems = [];
mkdirSync(out, { recursive: true });
const server = await serve(fileURLToPath(new URL("../../..", import.meta.url))), browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--disable-dev-shm-usage"] });
try {
  for (const place of places) {
    const mine = all.filter((l) => l.place === place && (!only || only.includes(`${place}/${l.id}`)));
    if (!mine.length) throw new Error(`No landmarks in ${place}`);
    // Without a graphics card one large picture of a big city takes seconds, and loading draws many. So everything loads in a tiny window, which grows only for the picture. Without motion the camera jumps to its spot, and nothing is drawn while nothing changes.
    const small = { width: 64, height: 40 }, large = { width: 1024, height: 640 }, page = await browser.newPage({ viewport: small, reducedMotion: "reduce" });
    let busy = 0, last = Date.now();
    page.on("request", () => { busy++; last = Date.now(); });
    for (const e of ["requestfinished", "requestfailed"]) page.on(e, () => { busy--; last = Date.now(); });
    /** Waits until the details of this view are in. */
    const quiet = async () => { for (const from = Date.now(); Date.now() - from < 20_000 && (busy > 0 || Date.now() - last < 1200);) await page.waitForTimeout(250); await page.waitForTimeout(1500); };
    // Clouds, water and traffic stand where they would at the same moment each time.
    await page.addInitScript(() => { let n = 1; Math.random = () => (n = (n * 48271) % 2147483647) / 2147483647; });
    await page.goto(`http://127.0.0.1:${server.address().port}/blank.html`);
    await page.evaluate(async (place) => {
      document.body.style.margin = "0";
      document.body.innerHTML = '<div id="city" style="position:fixed;inset:0"></div>';
      const { mountCity } = await import("/opencities.js");
      const city = await new Promise((done, fail) => mountCity("#city", { place, base: "/places", onReady: done, onError: fail }));
      await city.complete();
      city.time("afternoon");
      // Clouds drift, so an empty sky.
      city.weather(null, 0);
      document.querySelector("#city a")?.parentElement?.remove();
      window.city = city;
    }, place);
    for (const { id, name, views } of mine) {
      if (!(await page.evaluate((id) => window.city.spotOf(id), id))) { problems.push(`${place}/${id} ${name}: not on the map any more`); continue; }
      for (const [i, view] of views.entries()) {
        await page.evaluate((v) => window.city.setCamera(v), view);
        await quiet();
        await page.setViewportSize(large);
        await quiet();
        await page.screenshot({ path: join(out, `${place.replace("/", "_")}_${id}_${i}.jpg`), type: "jpeg", quality: 85, timeout: 240_000 });
        await page.setViewportSize(small);
      }
      console.log(`${place}/${id} ${name}: ${views.length}`);
    }
    await page.close();
  }
} finally { await browser.close(); server.close(); server.closeAllConnections(); }
if (problems.length) console.warn(problems.join("\n"));
