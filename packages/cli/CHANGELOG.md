# @fluffy-ts/cli

## 0.4.0

### Minor Changes

- 6e95d07: Use the name fluffy everywhere except the npm package names. Breaking: `createFluffyTsDevServer`, `FluffyTsConfig` and `FluffyTsRoute` are now `createFluffyDevServer`, `FluffyConfig` and `FluffyRoute`.

### Patch Changes

- Updated dependencies [6e95d07]
  - @fluffy-ts/core@0.4.0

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

### Patch Changes

- Updated dependencies [7f72f10]
  - @fluffy-ts/core@0.3.0

## 0.2.1

### Patch Changes

- Updated dependencies [32738ff]
  - @fluffy-ts/core@0.2.1

## 0.2.0

### Patch Changes

- Updated dependencies [9e1f379]
  - @fluffy-ts/core@0.2.0

## 0.1.1

### Patch Changes

- Updated dependencies [413c549]
  - @fluffy-ts/core@0.1.1

## 0.1.0

### Minor Changes

- 68011d7: Close Phase 1, the first working vertical slice: scaffold an app, run `fluffy dev`, render a file-based route on the server, and hydrate it in the browser. From this release on, all fluffy-ts packages share one version, and versions follow the roadmap phases.

### Patch Changes

- Updated dependencies [68011d7]
  - @fluffy-ts/core@0.1.0

## 0.0.5

### Patch Changes

- Updated dependencies [f97efa7]
- Updated dependencies [6e010b5]
  - @fluffy-ts/core@0.0.5

## 0.0.4

### Patch Changes

- c154205: `fluffy --version` now prints the installed package version instead of a hard-coded `0.0.1-alpha.0`.
- Updated dependencies [9d31bec]
- Updated dependencies [5d07a5c]
  - @fluffy-ts/core@0.0.4

## 0.0.3

### Patch Changes

- b51c06e: Rename the published packages and developer-facing commands to fluffy-ts.
- Updated dependencies [b51c06e]
  - @fluffy-ts/core@0.0.3

## 0.0.2

### Patch Changes

- 7f1e344: Pin publishConfig registry to npmjs.org so releases always publish to the public npm registry regardless of the local/CI default registry.
- Updated dependencies [7f1e344]
  - @fluffy-ts/core@0.0.2

## 0.0.1

### Patch Changes

- e330768: Add the first usable fluffy-ts dev workflow with file-based routing, server rendering,
  browser hydration, the `fluffy-ts dev` CLI, an example app, and repository formatting
  and linting checks.
- Updated dependencies [e330768]
  - @fluffy-ts/core@0.0.1
