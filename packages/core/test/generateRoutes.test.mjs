import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { generateRoutes } from "../dist/index.js";

const appRoot = fs.mkdtempSync(path.join(os.tmpdir(), "fluffy-routes-"));
const pagesDir = path.join(appRoot, "src/pages");

after(() => fs.rmSync(appRoot, { recursive: true, force: true }));

function addPage(relativePath) {
  const filePath = path.join(pagesDir, relativePath);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, "export default function Page() { return null; }\n");
}

for (const page of [
  "index.tsx",
  "about.tsx",
  "[id].tsx",
  "[...all].tsx",
  "blog/index.tsx",
  "blog/[slug].tsx",
  "blog/latest.tsx",
]) {
  addPage(page);
}

const paths = generateRoutes(pagesDir, appRoot).map((route) => route.path);

function assertBefore(first, second) {
  assert.ok(
    paths.indexOf(first) < paths.indexOf(second),
    `expected ${first} before ${second}, got ${JSON.stringify(paths)}`,
  );
}

test("static routes win over dynamic routes at the same depth", () => {
  assertBefore("/about", "/:id");
  assertBefore("/blog/latest", "/blog/:slug");
});

test("dynamic routes win over catch-all routes", () => {
  assertBefore("/:id", "/*");
  assertBefore("/blog/:slug", "/*");
});

test("exact routes win over a catch-all that also matches them", () => {
  assertBefore("/", "/*");
  assertBefore("/blog", "/*");
});
