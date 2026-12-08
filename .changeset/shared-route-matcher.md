---
"@fluffy-ts/core": patch
---

The dev server and the browser hydration entry now share one route matcher, built as `dist/match-route.js`. Before, the browser entry carried its own copy of the matching code as a string. The matcher also returns the values of dynamic segments, such as `slug` for `/blog/:slug`. Pages do not receive them yet.
