/**
 * Labs: an app can replace one built-in stage function with its own, during
 * development, by adding the stage's lab file. Deleting the file restores the
 * built-in function. The list of stages is fixed; this is not a plugin API.
 */
import fs from "fs";
import path from "path";
import type { ViteDevServer } from "vite";
import type { StageName } from "../types/core-types";

/**
 * For each stage: the lab file, relative to the app root, and the function it must export.
 */
export const LABS: Record<StageName, { file: string; exportName: string }> = {
  discover: { file: "labs/discover.mjs", exportName: "routesFromFiles" },
  match: { file: "labs/match.mjs", exportName: "matchRoute" },
  render: { file: "labs/render.mjs", exportName: "renderPage" },
  document: { file: "labs/document.mjs", exportName: "buildDocument" },
  hydrate: { file: "labs/hydrate.mjs", exportName: "hydratePage" },
};

export function labPath(appRoot: string, stage: StageName): string {
  return path.join(appRoot, LABS[stage].file);
}

export function hasLab(appRoot: string, stage: StageName): boolean {
  return fs.existsSync(labPath(appRoot, stage));
}

/**
 * Load the app's lab function for a server stage, or null when it has no lab file.
 */
export async function loadLab<Impl>(
  vite: ViteDevServer,
  appRoot: string,
  stage: StageName,
): Promise<Impl | null> {
  if (!hasLab(appRoot, stage)) {
    return null;
  }

  const { file, exportName } = LABS[stage];
  const labModule = await vite.ssrLoadModule(labPath(appRoot, stage));
  const impl = labModule[exportName];

  if (typeof impl !== "function") {
    throw new Error(`${file} must export a function named ${exportName}.`);
  }

  return impl as Impl;
}
