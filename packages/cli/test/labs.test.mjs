import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { test } from "node:test";
import * as core from "@fluffy-ts/core";
import { LAB_LIST, runCases } from "../dist/labs.js";

const cli = fileURLToPath(new URL("../dist/index.js", import.meta.url));

test("there is one lab per stage, in stage order", () => {
  assert.deepEqual(
    LAB_LIST.map((lab) => lab.stage),
    ["discover", "match", "render", "document", "hydrate"],
  );
});

for (const lab of LAB_LIST) {
  const { file, exportName } = core.LABS[lab.stage];

  test(`${lab.stage}: the built-in ${exportName} passes every case`, () => {
    const failed = runCases(lab, core[exportName]).filter((result) => result.error);
    assert.deepEqual(failed, []);
  });

  test(`${lab.stage}: the starter in ${file} fails at least one case`, async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fluffy-lab-"));
    const starterPath = path.join(dir, path.basename(file));
    fs.writeFileSync(starterPath, lab.starter);

    try {
      const starter = await import(pathToFileURL(starterPath).href);
      const results = runCases(lab, starter[exportName]);
      assert.ok(results.some((result) => result.error));
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
}

test("fluffy lab <stage> writes the starter, and lab test reports failing cases", () => {
  const appRoot = fs.mkdtempSync(path.join(os.tmpdir(), "fluffy-lab-app-"));

  try {
    const start = spawnSync("node", [cli, "lab", "match"], {
      cwd: appRoot,
      encoding: "utf8",
    });
    assert.equal(start.status, 0, start.stderr);
    assert.ok(fs.existsSync(path.join(appRoot, "labs/match.mjs")));

    const check = spawnSync("node", [cli, "lab", "test", "match"], {
      cwd: appRoot,
      encoding: "utf8",
    });
    assert.equal(check.status, 1);
    assert.match(check.stdout + check.stderr, /of 7 cases pass/);
  } finally {
    fs.rmSync(appRoot, { recursive: true, force: true });
  }
});

test("fluffy lab rejects an unknown stage", () => {
  const result = spawnSync("node", [cli, "lab", "nope"], { encoding: "utf8" });
  assert.equal(result.status, 1);
  assert.match(result.stdout + result.stderr, /Unknown lab: nope/);
});
