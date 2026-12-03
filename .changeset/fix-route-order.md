---
"@fluffy-ts/core": patch
---

Match the most specific route first. Static segments now win over `[param]` segments, and both win over `[...catchAll]` segments, so `about.tsx` is no longer shadowed by `[id].tsx`, and a root catch-all no longer takes over `/`.
