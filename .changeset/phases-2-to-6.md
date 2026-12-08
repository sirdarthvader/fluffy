---
"@fluffy-ts/core": minor
"@fluffy-ts/cli": minor
"@fluffy-ts/create-app": minor
---

Close Phases 2 to 6.

- Pages receive `params` for dynamic segments, such as `params.slug` for `src/pages/blog/[slug].tsx`, on the server and in the browser.
- New apps depend on the current framework version instead of a fixed one.
- Each page request runs through named stages: discover, match, render, and document on the server, then hydrate in the browser. Every request records a trace of each stage's input, output, duration, and source.
- `fluffy dev --trace` prints each request's trace in the terminal.
- In `fluffy dev`, every page has a trace panel that steps through the current request's stages.
- `?fluffy=no-hydrate`, `?fluffy=no-ssr`, `?fluffy=slow-js`, and `?fluffy=mismatch` disable or alter one stage for a request. An unknown switch is a 400 that lists the valid ones.
- `fluffy lab <stage>` replaces one stage function with the app's own `labs/<stage>.mjs` during development, and `fluffy lab test <stage>` checks it. There is one lab per stage.
- Core exports the built-in stage functions: `routesFromFiles`, `matchRoute`, `renderPage`, `buildDocument`, and `hydratePage`.
