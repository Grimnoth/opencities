import { contributors } from "@/lib/contributors";

// How many people have contributed, for the home page. They are the people on the contributors page, and it updates as often.
export const dynamic = "force-static", revalidate = 3600;

export const GET = async () => Response.json({ total: (await contributors()).length });
