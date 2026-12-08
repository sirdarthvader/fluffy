---
"@fluffy-ts/core": patch
---

Remove unused prototype code: the React Router adapter, an old Vite middleware helper, two empty client entry files, and an unused Vite config. Core no longer depends on `react-router-dom`. The public API is unchanged.
