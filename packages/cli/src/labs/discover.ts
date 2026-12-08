import assert from "node:assert/strict";
import type { routesFromFiles } from "@fluffy-ts/core";
import type { Lab } from "./lab";

type RoutesFromFiles = typeof routesFromFiles;

const paths = (impl: RoutesFromFiles, files: string[]) =>
  impl(files).map((route) => route.path);

export const discoverLab: Lab<RoutesFromFiles> = {
  stage: "discover",
  summary: "Turn page files into URL paths, most specific first.",
  whileUnfinished: "There are no routes, so every page is a 404.",
  starter: `// Lab: discover. While this file exists, the dev server calls this function
// instead of its built-in one, on every page request and to build the browser entry.
// Check it with \`fluffy lab test discover\`. Delete this file to go back.

/**
 * Turn page files into routes, most specific first.
 *
 * @param {string[]} files Page files relative to src/pages, such as "blog/[slug].tsx".
 * @returns {{ file: string, path: string }[]} One route per file.
 *
 * Rules:
 * - Drop the extension (.tsx, .ts, .jsx, .js).
 * - "index.tsx" is "/", "about.tsx" is "/about", "blog/index.tsx" is "/blog".
 * - "[slug]" becomes ":slug", and "[...rest]" becomes "*".
 * - Sort segment by segment: a static segment comes before ":param", which comes
 *   before "*". A route that runs out of segments first comes first.
 */
export function routesFromFiles(files) {
  return [];
}
`,
  cases: [
    {
      name: '"index.tsx" is "/"',
      run: (impl) => assert.deepEqual(paths(impl, ["index.tsx"]), ["/"]),
    },
    {
      name: "drops the extension",
      run: (impl) => assert.deepEqual(paths(impl, ["about.jsx"]), ["/about"]),
    },
    {
      name: '"blog/index.tsx" is "/blog"',
      run: (impl) => assert.deepEqual(paths(impl, ["blog/index.tsx"]), ["/blog"]),
    },
    {
      name: '"[slug]" becomes ":slug"',
      run: (impl) =>
        assert.deepEqual(paths(impl, ["blog/[slug].tsx"]), ["/blog/:slug"]),
    },
    {
      name: '"[...rest]" becomes "*"',
      run: (impl) => assert.deepEqual(paths(impl, ["docs/[...rest].tsx"]), ["/docs/*"]),
    },
    {
      name: "keeps the file on each route",
      run: (impl) =>
        assert.deepEqual(impl(["blog/[slug].tsx"]), [
          { file: "blog/[slug].tsx", path: "/blog/:slug" },
        ]),
    },
    {
      name: "sorts static, then :param, then *",
      run: (impl) =>
        assert.deepEqual(paths(impl, ["[...rest].tsx", "[slug].tsx", "about.tsx"]), [
          "/about",
          "/:slug",
          "/*",
        ]),
    },
    {
      name: 'sorts "/" before "/*"',
      run: (impl) =>
        assert.deepEqual(paths(impl, ["[...rest].tsx", "index.tsx"]), ["/", "/*"]),
    },
  ],
};
