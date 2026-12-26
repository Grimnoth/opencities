// A small stand-in for R2, for the tests and for trying the site locally: node site/scripts/pretend-r2.mjs <folder> <port>
import { createServer } from "node:http";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import { pathToFileURL } from "node:url";

/** Requests for /bucket/… need a signature, as on R2. Anything else is the public address. */
export const pretendR2 = (folder, hooks = {}) => createServer(async (q, r) => {
  const url = new URL(q.url, "http://r2"), own = url.pathname.startsWith("/bucket"), key = normalize(decodeURIComponent(url.pathname)).replace(/^\/(bucket(\/|$))?/, ""), file = join(folder, key), body = [];
  for await (const part of q) body.push(part);
  const end = (status, head, data) => { r.writeHead(status, { "Access-Control-Allow-Origin": "*", ...head }); r.end(q.method === "HEAD" ? undefined : data); };
  if (own && !/^AWS4-HMAC-SHA256 .*Signature=/.test(q.headers.authorization ?? "")) return end(403);
  if (!own && !["GET", "HEAD"].includes(q.method)) return end(405);
  const wrong = hooks.fail?.(q.method, key); if (wrong) return end(wrong);
  if (q.method === "PUT") { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, Buffer.concat(body)); return end(200); }
  if (q.method === "DELETE") { rmSync(file, { force: true }); return end(204); }
  if (own && !key) {
    const keys = readdirSync(folder, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name).slice(folder.length + 1)).sort(), size = hooks.page ?? 1000;
    const from = Number(url.searchParams.get("continuation-token") ?? 0), part = keys.slice(from, from + size), more = from + size < keys.length;
    return end(200, { "Content-Type": "application/xml" }, `<ListBucketResult><IsTruncated>${more}</IsTruncated>${more ? `<NextContinuationToken>${from + size}</NextContinuationToken>` : ""}${part.map((k) => { const s = statSync(join(folder, k)); return `<Contents><Key>${k}</Key><LastModified>${s.mtime.toISOString()}</LastModified><Size>${s.size}</Size></Contents>`; }).join("")}</ListBucketResult>`);
  }
  if (!existsSync(file) || statSync(file).isDirectory()) return end(404);
  end(200, { "Content-Type": file.endsWith(".json") ? "application/json" : file.endsWith(".webp") ? "image/webp" : "application/octet-stream", "Cache-Control": "public, max-age=31536000, immutable" }, readFileSync(file));
});

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) pretendR2(process.argv[2]).listen(Number(process.argv[3]), () => console.log("ready"));
