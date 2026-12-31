import { appOf, whoIs } from "@/lib/sign-in";

// Whether somebody can sign in here, and who has. It only opens this browser's own cookie and asks nobody.
export const dynamic = "force-dynamic";

export const GET = (request: Request) => Response.json(whoIs(request, appOf(), process.env.RULES === "on"), { headers: { "Cache-Control": "private, no-store" } });
