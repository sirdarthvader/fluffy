/**
 * The contract every server stage follows.
 *
 * A page request runs through the stages in a fixed order. Each stage reads the
 * fields earlier stages filled in on the `PageRequest`, fills in its own, and
 * describes what went in and what came out for the trace.
 */
import type { ViteDevServer } from "vite";
import type { RouteMatch } from "../router/matchRoute";
import type { FluffyTsRoute, StageName, SwitchName } from "../types/core-types";

/**
 * One page request, filled in stage by stage.
 */
export interface PageRequest {
  /** URL path, such as `/blog/hello`. */
  pathname: string;
  /** Path and query, as the browser sent them. */
  url: string;
  /** The `?fluffy=` switch, if any. */
  switchName: SwitchName | null;
  /** Filled in by discover. */
  routes: FluffyTsRoute[];
  /** Filled in by match. */
  match: RouteMatch<FluffyTsRoute> | null;
  /** Filled in by render: the page's HTML. */
  html: string;
  /** Filled in by document: the full HTML document. */
  document: string;
}

export interface StageContext {
  appRoot: string;
  pagesDir: string;
  vite: ViteDevServer;
}

export interface StageResult {
  input: string;
  output: string;
  /** True when a switch turned the stage off. */
  skipped?: boolean;
  /** Set when the stage ends the request early, for example with a 404. */
  stop?: { status: number; body: string };
}

/**
 * A server stage. `builtIn` is the function a lab can replace. `run` calls whichever
 * one is active with what the stage needs from the request.
 */
export interface Stage<Impl> {
  name: Exclude<StageName, "hydrate">;
  builtIn: Impl;
  run(
    request: PageRequest,
    impl: Impl,
    context: StageContext,
  ): StageResult | Promise<StageResult>;
}

/**
 * Size of an HTML string, for trace descriptions.
 */
export function describeSize(html: string): string {
  return html.length < 1024
    ? `${html.length} B`
    : `${(html.length / 1024).toFixed(1)} KB`;
}
