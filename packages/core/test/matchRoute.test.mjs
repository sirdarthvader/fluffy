import assert from "node:assert/strict";
import { test } from "node:test";
import { matchRoute } from "../dist/match-route.js";

// Ordered most specific first, as generateRoutes returns them.
const routes = [
  { path: "/" },
  { path: "/about" },
  { path: "/blog/latest" },
  { path: "/blog/:slug" },
  { path: "/:year/:month" },
  { path: "/docs/*" },
  { path: "/*" },
];

function match(pathname) {
  const result = matchRoute(pathname, routes);
  return result && { path: result.route.path, params: result.params };
}

test("a static route matches with no params", () => {
  assert.deepEqual(match("/about"), { path: "/about", params: {} });
});

test("a dynamic segment is returned by name", () => {
  assert.deepEqual(match("/blog/hello"), {
    path: "/blog/:slug",
    params: { slug: "hello" },
  });
});

test("several dynamic segments are returned together", () => {
  assert.deepEqual(match("/2026/12"), {
    path: "/:year/:month",
    params: { year: "2026", month: "12" },
  });
});

test("the first route that fits wins", () => {
  assert.equal(match("/blog/latest").path, "/blog/latest");
});

test("a dynamic segment does not span slashes", () => {
  assert.equal(match("/blog/a/b").path, "/*");
});

test("a catch-all returns the rest of the path under *", () => {
  assert.deepEqual(match("/docs/guide/routing"), {
    path: "/docs/*",
    params: { "*": "guide/routing" },
  });
});

test("a root catch-all also matches /, after / itself", () => {
  assert.deepEqual(matchRoute("/", [{ path: "/*" }]).params, { "*": "" });
  assert.equal(match("/").path, "/");
});

test("params are URL-decoded", () => {
  assert.deepEqual(match("/blog/hello%20world").params, { slug: "hello world" });
});

test("a malformed escape is kept as written", () => {
  assert.deepEqual(match("/blog/100%").params, { slug: "100%" });
});

test("no route returns null", () => {
  assert.equal(matchRoute("/missing", [{ path: "/" }]), null);
});
