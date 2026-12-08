/**
 * Shared framework types.
 *
 * These types describe the small contract between route discovery, the request
 * stages, the dev server, and future data-loading work.
 */
import type { PluginOption } from "vite";

/**
 * A page file after fluffy-ts has discovered it in the app's `src/pages` folder.
 */
export interface FluffyTsRoute {
  /** URL path exposed by the framework, such as `/` or `/blog/:slug`. */
  path: string;
  /** Browser import path used by the generated hydration entry. */
  clientPath: string;
  /** Absolute filesystem path used by Vite's SSR loader on the server. */
  component: string;
  /** Whether the page currently exports `getServerProps`. Reserved for Phase 2. */
  isSSR: boolean;
}

/**
 * Context passed to future server data functions.
 */
export interface ServerPropsContext {
  params: Record<string, string>;
  request?: Request;
}

/**
 * Future page-level server data hook.
 */
export type GetServerProps<T = any> = (context: ServerPropsContext) => Promise<T> | T;

/**
 * Runtime options accepted by the fluffy-ts dev server.
 */
export interface FluffyTsConfig {
  pagesDir?: string;
  port?: number;
  /** Called with the trace of every page request, for example to print it. */
  onTrace?: (trace: Trace) => void;
  /** Extra Vite plugins for the dev server, such as the CLI's trace panel. */
  vitePlugins?: PluginOption[];
}

/**
 * Props every page component receives.
 */
export interface PageProps {
  /** Dynamic segments by name, such as `slug` for `/blog/:slug`. A catch-all's rest of the path is under `*`. */
  params: Record<string, string>;
}

/**
 * The fixed list of stages a page request runs through. The first four run on the
 * server. `hydrate` runs in the browser.
 */
export type StageName = "discover" | "match" | "render" | "document" | "hydrate";

/**
 * Query parameter values for `?fluffy=`, which disable or alter one stage in development.
 */
export type SwitchName = "no-hydrate" | "no-ssr" | "slow-js" | "mismatch";

/**
 * What one stage did for one request.
 */
export interface TraceStep {
  stage: StageName;
  /**
   * `ran`: the built-in function ran. `lab`: the app's lab file ran instead.
   * `skipped`: a switch turned the stage off. `pending`: it runs later, in the browser.
   */
  status: "ran" | "lab" | "skipped" | "pending";
  /** A short description of what went in. */
  input: string;
  /** A short description of what came out. */
  output: string;
  durationMs: number;
  /** Source code of the function that ran. */
  source: string;
  /** What to look for, when a switch changed this stage. */
  note?: string;
}

/**
 * The record of one page request: every stage, in order.
 */
export interface Trace {
  method: string;
  url: string;
  /** HTTP status of the response. */
  status: number;
  switch: SwitchName | null;
  steps: TraceStep[];
}
