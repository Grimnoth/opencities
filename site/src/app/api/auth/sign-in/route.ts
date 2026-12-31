import { appOf, leave } from "@/lib/sign-in";

// "Sign in" leads here, and this leads to GitHub.
export const dynamic = "force-dynamic";

export const GET = (request: Request) => leave(request, appOf());
