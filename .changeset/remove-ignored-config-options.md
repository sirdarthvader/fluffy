---
"@fluffy-ts/core": minor
---

Breaking: remove the `staticDir` and `ssr` options from `FluffyTsConfig`. The dev server accepted both but never read them. If you pass either to `createFluffyTsDevServer`, delete it: behavior does not change, but TypeScript now reports it as an unknown property.
