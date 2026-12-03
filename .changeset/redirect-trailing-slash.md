---
"@fluffy-ts/core": patch
---

Redirect URLs with a trailing slash to the same path without it (308, query kept), so `/about/` renders the `/about` page instead of a 404.
