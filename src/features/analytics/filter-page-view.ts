import type { BeforeSendEvent } from "@vercel/analytics/next";

const trackedPaths = new Set(["/", "/conta", "/estatisticas", "/privacidade"]);

export function filterPageView(event: BeforeSendEvent, referrer: string): BeforeSendEvent | null {
  if (event.type !== "pageview") return null;

  try {
    const url = new URL(event.url);
    if (url.search || !trackedPaths.has(url.pathname)) return null;

    if (referrer) {
      const source = new URL(referrer);
      if (source.origin !== url.origin && source.href !== source.origin + "/") return null;
    }

    return { type: "pageview", url: url.origin + url.pathname };
  } catch {
    return null;
  }
}
