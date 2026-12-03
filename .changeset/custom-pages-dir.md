---
"@fluffy-ts/core": patch
---

Hydrate pages from the configured `pagesDir`. The browser entry was hard-coded to `/src/pages`, so a custom folder rendered on the server but found no page in the browser.
