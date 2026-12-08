import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import handlebars from "handlebars";

const packageJson = JSON.parse(
  fs.readFileSync(new URL("../package.json", import.meta.url), "utf8"),
);
const template = fs.readFileSync(
  new URL("../src/template/base/package.json.hbs", import.meta.url),
  "utf8",
);

test("the template has no hard-coded framework versions", () => {
  assert.doesNotMatch(template, /"@fluffy-ts\/[a-z-]+": "\^?\d/);
});

test("a new app depends on this release of core and cli", () => {
  const rendered = JSON.parse(
    handlebars.compile(template)({
      projectName: "my-app",
      fluffyVersion: packageJson.version,
    }),
  );

  assert.equal(rendered.dependencies["@fluffy-ts/core"], `^${packageJson.version}`);
  assert.equal(rendered.dependencies["@fluffy-ts/cli"], `^${packageJson.version}`);
});
