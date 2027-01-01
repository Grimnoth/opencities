import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { build } from "esbuild";
import { cut } from "../../packages/opencities/src/engine/squares.ts";
import { zeroOf } from "../../packages/opencities/src/engine/sea.mjs";
import data from "../../places/us/chicago/scene.json" with { type: "json" };
import place from "../../places/us/chicago/place.json" with { type: "json" };
import look from "../../places/us/chicago/style.json" with { type: "json" };

const { base, spots, rows } = cut(data, place.center);
// Tile bounds are in half meters, north positive. Leave room around the camera's range.
const tiles = spots.filter(({ box: [w, s, e, n] }) => w < 1250 && e > -2450 && s < 1850 && n > -2450)
  .map(spot => [spot, rows.get(spot.key)]);
const city = JSON.stringify({ base, tiles, look, center: place.center, zero: zeroOf(data.hills, place) });
const bundle = await build({
  entryPoints: [fileURLToPath(new URL("ride.mjs", import.meta.url))],
  bundle: true, format: "esm", write: false,
});
const file = path => readFileSync(new URL(path, import.meta.url));
const assets = new Map([
  ["/", ["text/html; charset=utf-8", file("ride.html")]],
  ["/ride.mjs", ["text/javascript", gzipSync(bundle.outputFiles[0].contents), "gzip"]],
  ["/city", ["application/json", gzipSync(city), "gzip"]],
  ["/drive/traffic.bin", ["application/octet-stream", file("../../site/public/drive/traffic.bin")]],
  ["/surfaces.webp", ["image/webp", file("../../packages/opencities/src/engine/surfaces.webp")]],
  ["/plate.mp4", ["video/mp4", file("plate.mp4")]],
  ["/LICENSE", ["text/plain", file("../../LICENSE")]],
  ["/DATA-LICENSE.md", ["text/plain; charset=utf-8", file("../../DATA-LICENSE.md")]],
  ["/three-license", ["text/plain", file("../../node_modules/three/LICENSE")]],
]);

const port = Number(process.env.PORT ?? 38429);
createServer((req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") return res.writeHead(405).end();
  const asset = assets.get(req.url.split("?")[0]);
  if (!asset) return res.writeHead(404).end();
  const [type, bytes, encoding] = asset;
  res.setHeader("Content-Type", type);
  if (encoding) res.setHeader("Content-Encoding", encoding);
  res.setHeader("Content-Length", bytes.length);
  res.end(req.method === "GET" ? bytes : undefined);
}).listen(port, "127.0.0.1", () => console.log(`After the rain: http://127.0.0.1:${port}/`));
