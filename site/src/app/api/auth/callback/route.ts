import { arrive, appOf } from "@/lib/sign-in";
import { guide } from "@/lib/github";

// Where GitHub sends people back to. The app allows only this address.
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export const GET = (request: Request) => arrive(request, appOf(), guide, process.env.RULES === "on");
