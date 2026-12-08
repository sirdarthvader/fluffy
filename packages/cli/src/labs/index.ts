/**
 * `fluffy lab`: list the labs, start one, or test one.
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { log, outro } from "@clack/prompts";
import { LABS } from "@fluffy-ts/core";
import { discoverLab } from "./discover";
import { documentLab } from "./document";
import { hydrateLab } from "./hydrate";
import { runCases, type Lab } from "./lab";
import { matchLab } from "./match";
import { renderLab } from "./render";

export { runCases } from "./lab";

/** In stage order. */
export const LAB_LIST: Lab<never>[] = [
  discoverLab,
  matchLab,
  renderLab,
  documentLab,
  hydrateLab,
];

export async function runLabCommand(args: string[], appRoot = process.cwd()) {
  const [first, second] = args;

  if (!first) {
    listLabs(appRoot);
  } else if (first === "test") {
    await testLab(findLab(second), appRoot);
  } else {
    startLab(findLab(first), appRoot);
  }
}

function findLab(name: string | undefined): Lab<never> {
  const lab = LAB_LIST.find((candidate) => candidate.stage === name);

  if (!lab) {
    const names = LAB_LIST.map((candidate) => candidate.stage).join(", ");
    throw new Error(
      name ? `Unknown lab: ${name}. Labs: ${names}.` : `Name a lab: ${names}.`,
    );
  }

  return lab;
}

function listLabs(appRoot: string) {
  const lines = LAB_LIST.map((lab) => {
    const { file, exportName } = LABS[lab.stage];
    const state = fs.existsSync(path.join(appRoot, file)) ? "in use" : "not started";

    return `${lab.stage.padEnd(9)}${exportName.padEnd(16)}${file.padEnd(20)}${state}`;
  });

  log.message(
    [
      "Each lab replaces one stage function with your own, while its file exists.",
      "",
      ...lines,
    ].join("\n"),
  );
  outro("Start one: fluffy lab match");
}

function startLab(lab: Lab<never>, appRoot: string) {
  const { file, exportName } = LABS[lab.stage];
  const filePath = path.join(appRoot, file);

  if (fs.existsSync(filePath)) {
    log.warn(`${file} already exists, so it was left as it is.`);
  } else {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, lab.starter);
    log.success(`Created ${file}.`);
  }

  log.message(
    [
      `${exportName}: ${lab.summary}`,
      "",
      `While ${file} exists, the dev server uses it instead of the built-in ${exportName}.`,
      `Until it is written: ${lab.whileUnfinished}`,
      `Delete ${file} to go back to the built-in function.`,
    ].join("\n"),
  );
  outro(`Next: write ${exportName} in ${file}, then run fluffy lab test ${lab.stage}`);
}

async function testLab(lab: Lab<never>, appRoot: string) {
  const { file, exportName } = LABS[lab.stage];
  const filePath = path.join(appRoot, file);

  if (!fs.existsSync(filePath)) {
    throw new Error(
      `${file} does not exist. Start the lab first: fluffy lab ${lab.stage}`,
    );
  }

  const labModule = await import(pathToFileURL(filePath).href);
  const impl = labModule[exportName];

  if (typeof impl !== "function") {
    throw new Error(`${file} must export a function named ${exportName}.`);
  }

  const results = runCases(lab, impl as never);
  const failed = results.filter((result) => result.error);

  for (const result of results) {
    if (result.error) {
      log.error(`${result.name}\n${indent(firstLines(result.error, 12))}`);
    } else {
      log.success(result.name);
    }
  }

  const summary = `${results.length - failed.length} of ${results.length} cases pass`;

  if (failed.length > 0) {
    throw new Error(summary);
  }

  outro(`${summary}. The dev server uses your ${exportName}.`);
}

function firstLines(text: string, count: number): string {
  return text.split("\n").slice(0, count).join("\n");
}

function indent(text: string): string {
  return text
    .split("\n")
    .map((line) => `  ${line}`)
    .join("\n");
}
