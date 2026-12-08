/**
 * Public entry point for @fluffy-ts/core.
 *
 * The CLI imports from this file instead of reaching into internal folders.
 * Keeping this surface small makes it easier to see what the framework
 * currently promises to other packages.
 */
export { createFluffyTsDevServer, createExpressServer } from "./server/express/server";
export { generateRoutes, routesFromFiles } from "./router/generateRoutes";
export type { DiscoveredRoute } from "./router/generateRoutes";
export { matchRoute } from "./router/matchRoute";
export type { RouteMatch } from "./router/matchRoute";
export { renderPage } from "./render/renderPage";
export { buildDocument } from "./render/buildDocument";
export { hydratePage } from "./render/hydratePage";
export { LABS } from "./stages/labs";
export { SWITCHES } from "./stages/switches";
export type {
  FluffyTsConfig,
  FluffyTsRoute,
  GetServerProps,
  PageProps,
  ServerPropsContext,
  StageName,
  SwitchName,
  Trace,
  TraceStep,
} from "./types/core-types";
