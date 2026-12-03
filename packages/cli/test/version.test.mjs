import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const cli = fileURLToPath(new URL("../dist/index.js", import.meta.url));
const packageJson = JSON.parse(
  fs.readFileSync(new URL("../package.json", import.meta.url), "utf8"),
);

test("--version prints the version from package.json", () => {
  const result = spawnSync("node", [cli, "--version"], { encoding: "utf8" });

  assert.equal(result.status, 0);
  assert.ok(
    result.stdout.includes(packageJson.version),
    `expected ${packageJson.version} in: ${result.stdout}`,
  );
});
