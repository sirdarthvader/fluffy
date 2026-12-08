/**
 * Stage 1, discover: list the page files and turn them into routes.
 */
import path from "path";
import { listPageFiles, routesFromFiles, toRoutes } from "../router/generateRoutes";
import type { FluffyTsRoute } from "../types/core-types";
import { loadLab } from "./labs";
import type { Stage, StageContext } from "./stage";

export const discoverStage: Stage<typeof routesFromFiles> = {
  name: "discover",
  builtIn: routesFromFiles,
  run(request, routesFromFilesImpl, { appRoot, pagesDir }) {
    const files = listPageFiles(pagesDir);
    request.routes = toRoutes(routesFromFilesImpl(files), pagesDir, appRoot);

    return {
      input: `${files.length} page files in ${path.relative(appRoot, pagesDir)}`,
      output: `${request.routes.length} routes: ${listPaths(request.routes)}`,
    };
  },
};

/**
 * The routes for the browser entry, from the same function the discover stage uses,
 * so a discover lab changes both.
 */
export async function discoverRoutes(context: StageContext): Promise<FluffyTsRoute[]> {
  const lab = await loadLab<typeof routesFromFiles>(
    context.vite,
    context.appRoot,
    "discover",
  );
  const files = listPageFiles(context.pagesDir);

  return toRoutes((lab ?? routesFromFiles)(files), context.pagesDir, context.appRoot);
}

function listPaths(routes: FluffyTsRoute[]): string {
  const shown = routes.slice(0, 5).map((route) => route.path);
  const more = routes.length - shown.length;

  return shown.join(", ") + (more > 0 ? `, and ${more} more` : "");
}
