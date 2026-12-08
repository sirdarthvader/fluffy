import { defineConfig } from "tsup";

export default defineConfig({
  // panel runs in the browser: the dev server serves dist/panel.js to every page.
  // labs and trace are their own entries so tests can import them without starting
  // the CLI.
  entry: {
    index: "src/index.ts",
    panel: "src/panel/panel.ts",
    labs: "src/labs/index.ts",
    trace: "src/trace.ts",
  },
  format: ["esm"],
  dts: true,
  clean: true,
});
