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

test("the browser entry imports the built hydrate function", async () => {
  const entry = await (await fetch(`${baseUrl}/@fluffy-ts/client-entry`)).text();
  assert.match(entry, /from "[^"]*\/dist\/hydrate-page\.js[^"]*"/);
});

test("pages receive the route params", async () => {
  const html = await (await fetch(`${baseUrl}/blog/hello`)).text();
  assert.match(html, /<h1>post hello<\/h1>/);
});

test("the page embeds a trace of every stage in order", async () => {
  const html = await (await fetch(`${baseUrl}/blog/hello`)).text();
  const trace = readTrace(html);

  assert.equal(trace.status, 200);
  assert.equal(trace.switch, null);
  assert.deepEqual(
    trace.steps.map((step) => [step.stage, step.status]),
    [
      ["discover", "ran"],
      ["match", "ran"],
      ["render", "ran"],
      ["document", "ran"],
      ["hydrate", "pending"],
    ],
  );
  assert.match(trace.steps[1].output, /\/blog\/:slug with params \{"slug":"hello"\}/);
  assert.match(trace.steps[1].source, /function matchRoute/);
});

test("an unknown path is a 404", async () => {
  const response = await fetch(`${baseUrl}/missing`);
  assert.equal(response.status, 404);
});

test("?fluffy=no-hydrate sends the page without the hydration script", async () => {
  const html = await (await fetch(`${baseUrl}/?fluffy=no-hydrate`)).text();
  assert.match(html, /<h1>custom pages dir<\/h1>/);
  assert.doesNotMatch(html, /@fluffy-ts\/client-entry/);
  assert.equal(readTrace(html).steps.at(-1).status, "skipped");
});

test("?fluffy=no-ssr sends an empty root", async () => {
  const html = await (await fetch(`${baseUrl}/?fluffy=no-ssr`)).text();
  assert.match(html, /<div id="root"><\/div>/);
  assert.equal(readTrace(html).steps[2].status, "skipped");
});

test("?fluffy=mismatch renders a line the browser renders differently", async () => {
  const html = await (await fetch(`${baseUrl}/?fluffy=mismatch`)).text();
  assert.match(html, /<p data-fluffy-switch="mismatch">Rendered on the server<\/p>/);
});

test("?fluffy=slow-js loads the hydration script late", async () => {
  const html = await (await fetch(`${baseUrl}/?fluffy=slow-js`)).text();
  assert.match(html, /src="\/@fluffy-ts\/client-entry\?slow"/);

  const startedAt = Date.now();
  const response = await fetch(`${baseUrl}/@fluffy-ts/client-entry?slow`);
  assert.equal(response.status, 200);
  assert.ok(Date.now() - startedAt >= 2900, "the script should be held back for 3 s");
});

test("an unknown switch is a 400 that lists the valid ones", async () => {
  const response = await fetch(`${baseUrl}/?fluffy=nope`);
  assert.equal(response.status, 400);
  assert.match(await response.text(), /no-hydrate, no-ssr, slow-js, mismatch/);
});

function readTrace(html) {
  const json = html.match(
    /<script type="application\/json" id="fluffy-trace">(.*?)<\/script>/s,
  );
  assert.ok(json, "the page should embed the trace");
  return JSON.parse(json[1]);
}
