import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { after, before, test } from "node:test";

// This app has labs/match.mjs, so its own matcher replaces the built-in one.
const appRoot = fileURLToPath(new URL("./fixtures/lab-app", import.meta.url));
let child;
let baseUrl;

before(async () => {
  child = spawn("node", ["start-dev-server.mjs", "3450"], {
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

test("the server runs the lab matcher and the trace says so", async () => {
  const html = await (await fetch(`${baseUrl}/`)).text();
  assert.match(html, /<h1>lab app<\/h1>/);

  const json = html.match(/id="fluffy-trace">(.*?)<\/script>/s)[1];
  const match = JSON.parse(json).steps.find((step) => step.stage === "match");
  assert.equal(match.status, "lab");
  assert.match(match.source, /candidate\.path === pathname/);
});

test("the browser entry imports the lab matcher", async () => {
  const entry = await (await fetch(`${baseUrl}/@fluffy-ts/client-entry`)).text();
  assert.match(entry, /from "\/labs\/match\.mjs[^"]*"/);
});
