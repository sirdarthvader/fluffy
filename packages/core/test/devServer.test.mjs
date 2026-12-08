import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { after, before, test } from "node:test";

// The app lives inside packages/core so Vite can resolve react from core's node_modules.
// The server runs in a child process, like the smoke test, and is killed afterwards.
const appRoot = fileURLToPath(new URL("./fixtures/custom-pages-app", import.meta.url));
let child;
let baseUrl;

before(async () => {
  child = spawn("node", ["start-dev-server.mjs", "3400"], {
    cwd: appRoot,
    stdio: ["ignore", "pipe", "inherit"],
  });

  let output = "";
  while (!/ready (\d+)/.test(output)) {
    const [chunk] = await once(child.stdout, "data");
    output += chunk;
  }
  baseUrl = `http://127.0.0.1:${output.match(/ready (\d+)/)[1]}`;
});

after(() => child?.kill("SIGINT"));

test("renders pages from a custom pagesDir on the server", async () => {
  const html = await (await fetch(`${baseUrl}/`)).text();
  assert.match(html, /<h1>custom pages dir<\/h1>/);
});

test("the browser entry imports pages from the same custom pagesDir", async () => {
  const entry = await (await fetch(`${baseUrl}/@fluffy-ts/client-entry`)).text();
  assert.match(entry, /from "\/app\/pages\/index\.tsx"/);
});

test("the browser entry imports the same built matcher as the server", async () => {
  const entry = await (await fetch(`${baseUrl}/@fluffy-ts/client-entry`)).text();
  const matcherUrl = entry.match(/from "([^"]*\/dist\/match-route\.js[^"]*)"/)?.[1];
  assert.ok(matcherUrl, "the browser entry should import dist/match-route.js");
  assert.doesNotMatch(
    entry,
    /routeToRegex/,
    "the browser entry should not inline a matcher",
  );

  const response = await fetch(new URL(matcherUrl, baseUrl));
  assert.equal(response.status, 200);
  assert.match(await response.text(), /matchRoute/);
});

test("the browser entry does not import test files", async () => {
  const entry = await (await fetch(`${baseUrl}/@fluffy-ts/client-entry`)).text();
  assert.doesNotMatch(entry, /index\.test\.tsx/);
});
