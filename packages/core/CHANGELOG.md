# @fluffy-ts/core

## 0.4.0

### Minor Changes

- 6e95d07: Use the name fluffy everywhere except the npm package names. Breaking: `createFluffyTsDevServer`, `FluffyTsConfig` and `FluffyTsRoute` are now `createFluffyDevServer`, `FluffyConfig` and `FluffyRoute`.

## 0.3.0

### Minor Changes

- 7f72f10: Close Phases 2 to 6.

  - Pages receive `params` for dynamic segments, such as `params.slug` for `src/pages/blog/[slug].tsx`, on the server and in the browser.
  - New apps depend on the current framework version instead of a fixed one.
  - Each page request runs through named stages: discover, match, render, and document on the server, then hydrate in the browser. Every request records a trace of each stage's input, output, duration, and source.
  - `fluffy dev --trace` prints each request's trace in the terminal.
  - In `fluffy dev`, every page has a trace panel that steps through the current request's stages.
  - `?fluffy=no-hydrate`, `?fluffy=no-ssr`, `?fluffy=slow-js`, and `?fluffy=mismatch` disable or alter one stage for a request. An unknown switch is a 400 that lists the valid ones.
  - `fluffy lab <stage>` replaces one stage function with the app's own `labs/<stage>.mjs` during development, and `fluffy lab test <stage>` checks it. There is one lab per stage.
  - Core exports the built-in stage functions: `routesFromFiles`, `matchRoute`, `renderPage`, `buildDocument`, and `hydratePage`.

## 0.2.1

### Patch Changes

- 32738ff: The dev server and the browser hydration entry now share one route matcher, built as `dist/match-route.js`. Before, the browser entry carried its own copy of the matching code as a string. The matcher also returns the values of dynamic segments, such as `slug` for `/blog/:slug`. Pages do not receive them yet.

## 0.2.0

### Minor Changes

- 9e1f379: Breaking: remove the `staticDir` and `ssr` options from `FluffyTsConfig`. The dev server accepted both but never read them. If you pass either to `createFluffyTsDevServer`, delete it: behavior does not change, but TypeScript now reports it as an unknown property.

## 0.1.1

### Patch Changes

- 413c549: Remove unused prototype code: the React Router adapter, an old Vite middleware helper, two empty client entry files, and an unused Vite config. Core no longer depends on `react-router-dom`. The public API is unchanged.

## 0.1.0

### Minor Changes

- 68011d7: Close Phase 1, the first working vertical slice: scaffold an app, run `fluffy dev`, render a file-based route on the server, and hydrate it in the browser. From this release on, all fluffy-ts packages share one version, and versions follow the roadmap phases.

## 0.0.5

### Patch Changes

- f97efa7: Hydrate pages from the configured `pagesDir`. The browser entry was hard-coded to `/src/pages`, so a custom folder rendered on the server but found no page in the browser.
- 6e010b5: Ignore `*.test.*`, `*.spec.*` and `*.d.ts` files in the pages folder, so they no longer become routes or get bundled into the browser entry.

## 0.0.4

### Patch Changes

- 9d31bec: Match the most specific route first. Static segments now win over `[param]` segments, and both win over `[...catchAll]` segments, so `about.tsx` is no longer shadowed by `[id].tsx`, and a root catch-all no longer takes over `/`.
- 5d07a5c: Redirect URLs with a trailing slash to the same path without it (308, query kept), so `/about/` renders the `/about` page instead of a 404.

## 0.0.3

### Patch Changes

- b51c06e: Rename the published packages and developer-facing commands to fluffy-ts.

## 0.0.2

### Patch Changes

- 7f1e344: Pin publishConfig registry to npmjs.org so releases always publish to the public npm registry regardless of the local/CI default registry.

## 0.0.1

### Patch Changes

- e330768: Add the first usable fluffy-ts dev workflow with file-based routing, server rendering,
  browser hydration, the `fluffy-ts dev` CLI, an example app, and repository formatting
  and linting checks.
