import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { after, test } from "node:test";

const cli = fileURLToPath(new URL("../dist/index.js", import.meta.url));
const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "fluffy-create-"));

after(() => fs.rmSync(workDir, { recursive: true, force: true }));

test("refuses to scaffold into a folder that already has files", () => {
  const projectDir = path.join(workDir, "my-app");
  const existingFile = path.join(projectDir, "package.json");
  fs.mkdirSync(projectDir);
  fs.writeFileSync(existingFile, '{ "name": "keep-me" }\n');

  const result = spawnSync("node", [cli, "my-app"], {
    cwd: workDir,
    encoding: "utf8",
    input: "",
    timeout: 10_000,
  });

  assert.equal(result.status, 1, `expected exit code 1, got ${result.status}`);
  assert.match(result.stdout + result.stderr, /already exists/);
  assert.equal(fs.readFileSync(existingFile, "utf8"), '{ "name": "keep-me" }\n');
});
