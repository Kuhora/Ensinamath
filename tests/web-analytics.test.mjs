import assert from "node:assert/strict";
import test from "node:test";
import { filterPageView } from "../src/features/analytics/filter-page-view.ts";

const origin = "https://roadmath.vercel.app";
const pageview = (path) => ({ type: "pageview", url: origin + path });

test("keeps traffic page views and strips fragments", () => {
  assert.deepEqual(filterPageView(pageview("/"), "https://example.org/"), pageview("/"));
  assert.deepEqual(filterPageView(pageview("/conta#access_token=secret"), ""), pageview("/conta"));
});

test("drops callbacks, query strings, unknown paths and custom events", () => {
  for (const path of ["/auth/callback?code=secret", "/auth/callback/", "/conta?code=secret", "/usuario/id"]) {
    assert.equal(filterPageView(pageview(path), ""), null, path);
  }
  assert.equal(filterPageView({ type: "event", url: origin }, ""), null);
});

test("drops page views that could carry a full external referrer", () => {
  assert.equal(filterPageView(pageview("/"), "https://example.org/login?code=secret"), null);
  assert.equal(filterPageView(pageview("/"), "https://example.org/account/id"), null);
});
