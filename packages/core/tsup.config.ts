import { defineConfig } from "tsup";

export default defineConfig({
  // match-route is also loaded by the browser entry, so it is built as its own file.
  entry: {
    index: "src/index.ts",
    "match-route": "src/router/matchRoute.ts",
  },
  format: ["cjs", "esm"],
  dts: true,
  clean: true,
  // The dev server finds match-route.js next to itself through import.meta.url,
  // which the CommonJS build only has with this shim.
  shims: true,
});
