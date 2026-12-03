/**
 * Converts files in an app's `src/pages` directory into fluffy-ts route records.
 *
 * This is the first step in the framework pipeline:
 * page files -> route manifest -> SSR match -> browser hydration match.
 */
import fs from "fs";
import path from "path";
import { FluffyTsRoute } from "../types/core-types";

/**
 * Walk the pages directory and return route records for every JS/TS page file.
 */
export function generateRoutes(
  pagesDir: string,
  appRoot = process.cwd(),
): FluffyTsRoute[] {
  const routes: FluffyTsRoute[] = [];

  function walk(dir: string, base = "") {
    const entries = fs.readdirSync(dir, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      const routePath = path.join(base, entry.name);

      if (entry.isDirectory()) {
        walk(fullPath, routePath);
      } else if (isPageFile(entry.name)) {
        const normalizedPath = convertToRoutePath(routePath);
        const relativeToRoot = path.relative(appRoot, fullPath);

        routes.push({
          path: normalizedPath,
          component: fullPath,
          clientPath: `/${toPosixPath(relativeToRoot)}`,
          isSSR: checkForSSRExport(fullPath),
        });
      }
    }
  }

  walk(pagesDir);
  return routes.sort(compareRoutes);
}

/**
 * Glob patterns for page files, as Vite's `import.meta.glob` expects them.
 *
 * `isPageFile` below applies the same rules on the server, so the browser imports
 * exactly the files that became routes. Keep the two in step.
 */
export const pageFileGlobs = (pagesUrl: string) => [
  `${pagesUrl}/**/*.{js,jsx,ts,tsx}`,
  `!${pagesUrl}/**/*.d.ts`,
  `!${pagesUrl}/**/*.{test,spec}.{js,jsx,ts,tsx}`,
];

/**
 * A page is any JS/TS file except type declarations and test files.
 */
function isPageFile(fileName: string): boolean {
  return (
    /\.(t|j)sx?$/.test(fileName) &&
    !fileName.endsWith(".d.ts") &&
    !/\.(test|spec)\.(t|j)sx?$/.test(fileName)
  );
}

/**
 * Order routes most specific first, because matching takes the first route that fits.
 *
 * Segments are compared left to right: a static segment beats `:param`, which beats
 * `*`. When one route runs out of segments first, it goes first, so `/` wins over `/*`.
 */
function compareRoutes(a: FluffyTsRoute, b: FluffyTsRoute): number {
  const aSegments = a.path.split("/").filter(Boolean);
  const bSegments = b.path.split("/").filter(Boolean);
  const length = Math.max(aSegments.length, bSegments.length);

  for (let index = 0; index < length; index++) {
    if (index === aSegments.length) return -1;
    if (index === bSegments.length) return 1;

    const difference = segmentRank(bSegments[index]) - segmentRank(aSegments[index]);
    if (difference !== 0) return difference;
  }

  return a.path.localeCompare(b.path);
}

function segmentRank(segment: string): number {
  if (segment === "*") return 0;
  if (segment.startsWith(":")) return 1;
  return 2;
}

function convertToRoutePath(filePath: string): string {
  const withoutExtension = toPosixPath(filePath).replace(/\.(t|j)sx?$/, "");
  const withoutIndex =
    withoutExtension === "index" ? "" : withoutExtension.replace(/\/index$/, "");

  const routePath = withoutIndex
    .replace(/\[\.\.\.(.*?)\]/g, "*")
    .replace(/\[(.*?)\]/g, ":$1");

  return routePath ? `/${routePath}` : "/";
}

/**
 * Phase 1 records this flag, but does not execute server data yet.
 */
function checkForSSRExport(filePath: string): boolean {
  const content = fs.readFileSync(filePath, "utf-8");
  return /export\s+(const|async function)\s+getServerProps/.test(content);
}

function toPosixPath(filePath: string): string {
  return filePath.split(path.sep).join("/");
}
