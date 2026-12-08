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
 * A page file and the URL path it serves, before the server adds module paths.
 */
export interface DiscoveredRoute {
  /** Page file relative to the pages folder, such as `blog/[slug].tsx`. */
  file: string;
  /** URL path, such as `/blog/:slug`. */
  path: string;
}

/**
 * Walk the pages directory and return route records for every JS/TS page file.
 */
export function generateRoutes(
  pagesDir: string,
  appRoot = process.cwd(),
): FluffyTsRoute[] {
  return toRoutes(routesFromFiles(listPageFiles(pagesDir)), pagesDir, appRoot);
}

/**
 * Every page file under the pages folder, as a `/`-separated path relative to it.
 */
export function listPageFiles(pagesDir: string): string[] {
  const files: string[] = [];

  function walk(dir: string, base: string) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const relativePath = base ? `${base}/${entry.name}` : entry.name;

      if (entry.isDirectory()) {
        walk(path.join(dir, entry.name), relativePath);
      } else if (isPageFile(entry.name)) {
        files.push(relativePath);
      }
    }
  }

  walk(pagesDir, "");
  return files;
}

/**
 * Turn page files into URL paths, ordered most specific first.
 *
 * This is the function the discover lab replaces.
 */
export function routesFromFiles(files: string[]): DiscoveredRoute[] {
  return files
    .map((file) => ({ file, path: convertToRoutePath(file) }))
    .sort(compareRoutes);
}

/**
 * Add the module paths the server and the browser need to each discovered route.
 */
export function toRoutes(
  discovered: DiscoveredRoute[],
  pagesDir: string,
  appRoot: string,
): FluffyTsRoute[] {
  return discovered.map(({ file, path: routePath }) => {
    const fullPath = path.join(pagesDir, file);

    return {
      path: routePath,
      component: fullPath,
      clientPath: `/${toPosixPath(path.relative(appRoot, fullPath))}`,
      isSSR: checkForSSRExport(fullPath),
    };
  });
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
function compareRoutes(a: { path: string }, b: { path: string }): number {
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

  // A name cannot contain a bracket, so a long run of brackets cannot make these
  // patterns backtrack.
  const routePath = withoutIndex
    .replace(/\[\.\.\.[^[\]]*\]/g, "*")
    .replace(/\[([^[\]]*)\]/g, ":$1");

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
