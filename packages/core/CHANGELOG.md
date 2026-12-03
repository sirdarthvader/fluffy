# @fluffy-ts/core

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
