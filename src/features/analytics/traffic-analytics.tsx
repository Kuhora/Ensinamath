"use client";

import { Analytics } from "@vercel/analytics/next";
import { useSearchParams } from "next/navigation";
import { filterPageView } from "./filter-page-view";

export function TrafficAnalytics() {
  const searchParams = useSearchParams();

  // The Next.js adapter can derive route labels from query parameters.
  if (searchParams?.size) return null;

  return <Analytics beforeSend={(event) => filterPageView(event, document.referrer)} />;
}
