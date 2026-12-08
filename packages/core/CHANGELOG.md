# @fluffy-ts/core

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
