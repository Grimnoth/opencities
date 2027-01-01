import { join } from "node:path";
import type { NextConfig } from "next";
import { slimOf } from "./scripts/bring.mjs";
import { hasDatabase } from "./src/lib/firestore.ts";
import { GUIDES } from "./src/lib/guides.ts";
import { MOVED } from "./src/lib/moved.ts";

const dev = process.env.NODE_ENV === "development";
/** Where visits to opencities.dev are counted. Not set in forks and local copies, which send nothing. */
const counts = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN && process.env.NEXT_PUBLIC_POSTHOG_HOST ? ` ${process.env.NEXT_PUBLIC_POSTHOG_HOST}` : "";
/** Where people who roam meet each other, from live/. Not set in forks and local copies, which connect to nothing. */
const live = process.env.NEXT_PUBLIC_LIVE_URL ? ` ${new URL(process.env.NEXT_PUBLIC_LIVE_URL).origin}` : "";
/** Where the large map files are, when they aren't on the site itself. See site/scripts/maps.mjs. */
const maps = process.env.MAPS_URL ? ` ${new URL(process.env.MAPS_URL).origin}` : "";
const open = [{ key: "Access-Control-Allow-Origin", value: "*" }];

/** What a tour badge is drawn from. */
const BADGES = ["./public/places/index.json", "./public/places/*/*/place.json", "./public/places/*/*/preview.jpg", "./public/brand/logo-large.webp", "./assets/*.ttf", "../node_modules/geist/dist/fonts/geist-sans/Geist-Regular.ttf", "../node_modules/geist/dist/fonts/geist-sans/Geist-SemiBold.ttf", "../node_modules/@expo-google-fonts/noto-*/400Regular/*.ttf"];
const CREDITS = ["./public/places/index.json", "./public/places/merged.json", "./public/places/credits.json", "./public/places/works.json"];

/** What every page may load. `images` adds hosts of pictures for one page. */
const csp = (images = "") => ["default-src 'self'", `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`, "style-src 'self' 'unsafe-inline'", `img-src 'self' data: blob:${maps}${images}`, "font-src 'self'", `connect-src 'self' blob:${counts}${live}${maps}`, "frame-ancestors 'none'", "base-uri 'self'", "form-action 'self'", "object-src 'none'"].join("; ");

/** GitHub usernames that changed, from the old one to the new one. */
const RENAMED = { Fatmanzbx: "zhou-boxuan" };

const config: NextConfig = {
  devIndicators: false,
  // Pages that are open during a release go on with the version they have. Vercel names its own builds, but not one made on GitHub: https://vercel.com/docs/skew-protection#custom-deployment-id
  deploymentId: process.env.DEPLOYMENT_ID || undefined,
  env: {
    // The version of main that this build is made from, for /api/version. The slim copy has a commit of its own.
    LIVE_COMMIT: slimOf(join(import.meta.dirname, ".."))?.commit ?? process.env.VERCEL_GIT_COMMIT_SHA ?? "",
    // "Report what's wrong" is there wherever there is a database to keep a report in.
    NEXT_PUBLIC_REPORTS: hasDatabase(process.env) ? "1" : "",
    // The search finds addresses wherever there is a key for them. The page learns only that there is one.
    NEXT_PUBLIC_ADDRESSES: process.env.GEOAPIFY_API_KEY ? "1" : "",
  },
  // Contributors' GitHub pictures come through this site, so visitors never contact GitHub.
  images: { remotePatterns: [{ protocol: "https", hostname: "github.com", pathname: "/*.png" }, { protocol: "https", hostname: "avatars.githubusercontent.com", pathname: "/u/**" }] },
  transpilePackages: ["opencities", "opencities-live"],
  outputFileTracingRoot: join(import.meta.dirname, ".."),
  // The contributor pages, the certificates and the MCP server read these files when they answer.
  outputFileTracingIncludes: { "/api/queue": ["./public/places/index.json"], "/api/trains": ["./public/places/index.json"], "/api/reports": ["./public/places/index.json"], "/api/reports/**": CREDITS, "/api/reported": [...CREDITS, "./public/places/**/facts.json", "./public/places/**/sights.json"], "/api/wishes/**": ["./public/places/cities/*.json", "./public/places/index.json"], "/places/**": ["./public/places/*/*/place.json"], "/api/contributors": CREDITS, "/api/contributors/names": CREDITS, "/api/makers/**": CREDITS, "/contributors": CREDITS, "/contributors/**": [...CREDITS, "./public/postcards/*.json"], "/certificates/**": [...CREDITS, "./assets/*.ttf", "../node_modules/geist/dist/fonts/geist-sans/Geist-Regular.ttf", "../node_modules/geist/dist/fonts/geist-sans/Geist-SemiBold.ttf", "./public/brand/logo-large.webp", "./public/places/**/preview.jpg", "./public/places/*/*/place.json", "../node_modules/@expo-google-fonts/noto-*/400Regular/*.ttf", "./public/postcards/*"], "/tours/**": ["./public/places/index.json", "./public/places/*/*/place.json"], "/passport": ["./public/places/index.json"], "/dev/**": ["./public/places/index.json", "./public/places/regions.json", "./public/places/merged.json", "../docs/reviewing.md"], "/badges/**": BADGES, "/api/here": ["./public/places/index.json"], "/api/weather": ["./public/places/index.json"], "/api/address": ["./public/places/regions.json"], "/api/more": ["./public/places/index.json", "./public/places/**/facts.json", "./public/places/**/sights.json", "./public/places/**/about/*.json"], "/api/mcp": ["./public/places/index.json", "./public/places/**/facts.json", "./public/places/**/edits.json", ...GUIDES.map((f) => `../${f}`)] },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp() },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "microphone=(), camera=(), geolocation=(self)" },
        ],
      },
      // The review queue shows pictures that GitHub keeps for pull requests, straight from GitHub. The same rules, and only those hosts besides.
      ...["/dev/approvals-queue", "/:language/dev/approvals-queue"].map((source) => ({ source, headers: [{ key: "Content-Security-Policy", value: csp(" https://github.com https://raw.githubusercontent.com https://github-production-user-asset-6210df.s3.amazonaws.com") }] })),
      // Anyone may load the cities and the viewer from their own site.
      { source: "/places/:path*", headers: [...open, { key: "Cache-Control", value: "public, max-age=3600, stale-while-revalidate=86400" }] },
      // These say which files and neighbors a map has, so an old copy would hide a new city.
      ...["/places/regions.json", "/places/:country/:place/place.json"].map((source) => ({ source, headers: [{ key: "Cache-Control", value: "public, max-age=0, must-revalidate" }] })),
      // A folder of squares is named after what is in it, so its files never change.
      { source: "/places/:country/:place/squares/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      ...["/opencities.js", "/viewer/:file", "/drive/:file"].map((source) => ({ source, headers: [...open, { key: "Cache-Control", value: "public, max-age=3600, stale-while-revalidate=86400" }] })),
    ];
  },
  // The review queue's earlier addresses, which many comments on GitHub hold, addresses from before December 2026, which began with a country, and contributors who changed their GitHub username. Links people already shared still work.
  redirects: async () => [{ source: "/contributors/leaderboard", destination: "/contributors", permanent: true }, ...["", "/:language"].flatMap((l) => ["/dev/decisions", "/dev/queue", "/dev/queue/rules"].map((was) => ({ source: `${l}${was}`, destination: `${l}/dev/approvals-queue${was.endsWith("/rules") ? "/rules" : ""}`, permanent: false }))), ...MOVED.map(([source, destination]) => ({ source, destination, permanent: true })), ...Object.entries(RENAMED).flatMap(([was, now]) => [["/contributors/", "/:rest*"], ["/certificates/", ".jpg"], ["/certificates/", "/:rest*"]].map(([page, rest]) => ({ source: `${page}${was}${rest}`, destination: `${page}${now}${rest}`, permanent: true })))],
  // The avatars are kept outside the repository, because their license doesn't let others reuse them.
  rewrites: async () => [{ source: "/avatars/:path*", destination: "https://3aab9avraqevzutu.public.blob.vercel-storage.com/avatars/:path*" }],
  turbopack: { root: join(import.meta.dirname, ".."), rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } } },
};

export default config;
