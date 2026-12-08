import assert from "node:assert/strict";
import type { matchRoute } from "@fluffy-ts/core";
import type { Lab } from "./lab";

type MatchRoute = typeof matchRoute;

const routes = (...paths: string[]) => paths.map((path) => ({ path }));

export const matchLab: Lab<MatchRoute> = {
  stage: "match",
  summary: "Pick the first route whose path fits the URL path, and read its params.",
  whileUnfinished: "No route ever matches, so every page is a 404.",
  starter: `// Lab: match. While this file exists, the dev server calls this function instead
// of its built-in one on every page request, and the browser calls it before hydrating.
// Check it with \`fluffy lab test match\`. Delete this file to go back.

/**
 * Find the first route whose path fits \`pathname\`.
 *
 * @param {string} pathname The URL path, such as "/blog/hello".
 * @param {{ path: string }[]} routes Most specific first, such as "/blog/:slug".
 * @returns {{ route: { path: string }, params: Record<string, string> } | null}
 *   The route and its params, or null when no route fits.
 *
 * Rules:
 * - ":name" matches one segment and stores it as params.name.
 * - "*" matches the rest of the path and stores it as params["*"].
 * - Decode each value with decodeURIComponent.
 */
export function matchRoute(pathname, routes) {
  return null;
}
`,
  cases: [
    {
      name: "matches a static path",
      run: (impl) =>
        assert.deepEqual(impl("/about", routes("/", "/about")), {
          route: { path: "/about" },
          params: {},
        }),
    },
    {
      name: "returns null when no route fits",
      run: (impl) => assert.equal(impl("/missing", routes("/", "/about")), null),
    },
    {
      name: "reads a :param",
      run: (impl) =>
        assert.deepEqual(impl("/blog/hello", routes("/blog/:slug"))?.params, {
          slug: "hello",
        }),
    },
    {
      name: "a :param matches one segment only",
      run: (impl) => assert.equal(impl("/blog/a/b", routes("/blog/:slug")), null),
    },
    {
      name: 'reads the rest of the path for "*"',
      run: (impl) =>
        assert.deepEqual(impl("/docs/a/b", routes("/docs/*"))?.params, { "*": "a/b" }),
    },
    {
      name: "decodes params",
      run: (impl) =>
        assert.deepEqual(impl("/blog/hello%20world", routes("/blog/:slug"))?.params, {
          slug: "hello world",
        }),
    },
    {
      name: "takes the first route that fits",
      run: (impl) =>
        assert.equal(
          impl("/blog/new", routes("/blog/new", "/blog/:slug"))?.route.path,
          "/blog/new",
        ),
    },
  ],
};
