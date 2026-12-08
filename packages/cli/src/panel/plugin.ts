/**
 * The Vite plugin that adds the trace panel to every page in development.
 */
import { fileURLToPath } from "node:url";

const PANEL_URL = "/@fluffy-ts/trace-panel";

/** dist/panel.js, which tsup builds next to this bundle. */
const panelPath = fileURLToPath(new URL("./panel.js", import.meta.url));

export function tracePanel() {
  return {
    name: "fluffy-ts-trace-panel",
    resolveId(id: string) {
      return id === PANEL_URL ? panelPath : undefined;
    },
    transformIndexHtml() {
      return [
        {
          tag: "script",
          attrs: { type: "module", src: PANEL_URL },
          injectTo: "body" as const,
        },
      ];
    },
  };
}
