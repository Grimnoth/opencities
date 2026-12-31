import { appOf, signOut } from "@/lib/sign-in";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export const POST = (request: Request) => signOut(request, appOf());
