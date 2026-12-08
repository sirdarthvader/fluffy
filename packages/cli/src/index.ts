#!/usr/bin/env node

import { createRequire } from "node:module";
import { intro, outro, cancel, log, spinner } from "@clack/prompts";
import { createFluffyTsDevServer } from "@fluffy-ts/core";
import { runLabCommand } from "./labs";
import { tracePanel } from "./panel/plugin";
import { formatTrace } from "./trace";

// Read at runtime so the printed version always matches the published package.
// From dist/index.js, ../package.json is this package's manifest.
const { version } = createRequire(import.meta.url)("../package.json") as {
  version: string;
};

main().catch((error) => {
  cancel(error instanceof Error ? error.message : String(error));
  process.exit(1);
});

async function main() {
  const [command, ...args] = process.argv.slice(2);

  if (!command || command === "--help" || command === "-h") {
    printHelp();
    return;
  }

  if (command === "--version" || command === "-v") {
    log.message(version);
    return;
  }

  if (command === "dev") {
    await runDev(args);
  } else if (command === "lab") {
    intro("fluffy lab");
    await runLabCommand(args);
  } else {
    throw new Error(`Unknown command: ${command}`);
  }
}

async function runDev(args: string[]) {
  const port = readPort(args);
  const trace = args.includes("--trace");
  const s = spinner();

  intro("fluffy");
  s.start("Starting dev server");

  const devServer = await createFluffyTsDevServer({
    port,
    vitePlugins: [tracePanel()],
    onTrace: trace
      ? (request) => process.stdout.write(`\n${formatTrace(request)}`)
      : undefined,
  });
  await devServer.listen();

  s.stop("Dev server started");
  if (devServer.port !== port) {
    log.warn(`Port ${port} was busy, so fluffy used ${devServer.port}.`);
  }
  outro(
    `Ready at http://localhost:${devServer.port}` +
      (trace ? ". Each page request prints its trace here." : ""),
  );
}

function readPort(args: string[]) {
  const portFlagIndex = args.findIndex((arg) => arg === "--port" || arg === "-p");
  const inlinePortArg = args.find((arg) => arg.startsWith("--port="));

  if (portFlagIndex >= 0 && !args[portFlagIndex + 1]) {
    throw new Error("Missing value for --port.");
  }

  const portValue =
    inlinePortArg?.slice("--port=".length) ??
    (portFlagIndex >= 0 ? args[portFlagIndex + 1] : undefined) ??
    "3000";

  const port = Number.parseInt(portValue, 10);

  if (Number.isNaN(port)) {
    throw new Error(`Invalid port: ${portValue}`);
  }

  return port;
}

function printHelp() {
  intro("fluffy");
  log.message(`Usage:
  fluffy dev [--port <port>] [--trace]
  fluffy lab [<stage>]
  fluffy lab test <stage>
  fluffy --help
  fluffy --version`);
  outro("Build tiny, learn deeply.");
}
