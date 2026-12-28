import type { Metadata } from "next";
import { Suspense } from "react";
import { Footer, Header } from "@/components/header";
import { WishAnswer } from "@/components/wish-answer";

export const metadata: Metadata = { title: "Your city", robots: { index: false }, referrer: "no-referrer" };

/** Where the emails about a city lead: to confirm one, or to stop it. */
export default function Page() {
  return <><Header /><main className="mx-auto grid max-w-xl gap-5 px-5 py-14 text-lg"><Suspense><WishAnswer /></Suspense><Footer /></main></>;
}
