/**
 * Development server for fluffy-ts apps.
 *
 * Each page request runs through the server stages in `src/stages`:
 * discover → match → render → document. The browser entry then runs the last
 * stage, hydrate. Every request records a trace of what each stage did.
 */
import express from "express";
import { createServer } from "http";
import path from "path";
import { fileURLToPath } from "url";
import react from "@vitejs/plugin-react";
import { createServer as createViteServer } from "vite";
import { pageFileGlobs } from "../../router/generateRoutes";
import { discoverRoutes } from "../../stages/discover";
import { CLIENT_ENTRY } from "../../stages/document";
import { hasLab, labPath } from "../../stages/labs";
import { runStages } from "../../stages/run";
import type { PageRequest, StageContext } from "../../stages/stage";
import { parseSwitch, SLOW_JS_DELAY_MS } from "../../stages/switches";
import type { FluffyTsConfig, FluffyTsRoute, Trace } from "../../types/core-types";

const CLIENT_ENTRY_ID = "\0fluffy-ts/client-entry";

/**
 * The built matcher and hydrate function the browser entry imports. tsup writes them
 * next to this bundle, so the server and the browser run the same code.
 */
const builtInBrowserStages = {
  match: fileURLToPath(new URL("./match-route.js", import.meta.url)),
  hydrate: fileURLToPath(new URL("./hydrate-page.js", import.meta.url)),
};

/**
 * Create a local dev server for the app in the current working directory.
 */
export async function createFluffyTsDevServer(config: FluffyTsConfig = {}) {
  const appRoot = process.cwd();
  const app = express();
  const server = createServer(app);
  const pagesDir = path.resolve(appRoot, config.pagesDir || "src/pages");
  const pagesUrl = toAppUrl(appRoot, pagesDir);
  const labsDir = path.join(appRoot, "labs");
  const requestedPort = config.port || 3000;
  const port = await findAvailablePort(requestedPort);

  const vite = await createViteServer({
    root: appRoot,
    appType: "custom",
    plugins: [
      react(),
      {
        name: "fluffy-ts-client-entry",
        resolveId(id) {
          // The query is dropped so `?slow` loads the same module.
          if (id.split("?")[0] === CLIENT_ENTRY) {
            return CLIENT_ENTRY_ID;
          }
          if (id === "/@fluffy-ts/stage/match" || id === "/@fluffy-ts/stage/hydrate") {
            const stage = id === "/@fluffy-ts/stage/match" ? "match" : "hydrate";
            return hasLab(appRoot, stage)
              ? labPath(appRoot, stage)
              : builtInBrowserStages[stage];
          }
        },
        async load(id) {
          if (id === CLIENT_ENTRY_ID) {
            return createClientEntry(await discoverRoutes(context), pagesUrl, {
              hydrateLab: hasLab(appRoot, "hydrate"),
            });
          }
        },
      },
      ...(config.vitePlugins ?? []),
    ],
    server: {
      middlewareMode: true,
      hmr: {
        port: port + 10000,
      },
    },
  });

  const context: StageContext = { appRoot, pagesDir, vite };

  // Adding, removing or editing a lab changes which functions the browser entry
  // imports, so rebuild it and reload the page.
  vite.watcher.on("all", (event, file) => {
    if (
      !["add", "unlink", "change"].includes(event) ||
      path.dirname(file) !== labsDir
    ) {
      return;
    }

    const entry = vite.moduleGraph.getModuleById(CLIENT_ENTRY_ID);
    if (entry) {
      vite.moduleGraph.invalidateModule(entry);
    }
    vite.ws.send({ type: "full-reload" });
  });

  // `?fluffy=slow-js` loads the entry as `?slow`: hold it back, then serve it as usual.
  app.use((req, _res, next) => {
    if (req.path === CLIENT_ENTRY && req.query.slow !== undefined) {
      setTimeout(next, SLOW_JS_DELAY_MS);
    } else {
      next();
    }
  });

  app.use(vite.middlewares);

  app.get("*", async (req, res) => {
    const canonicalPath = withoutTrailingSlash(req.path);
    if (canonicalPath) {
      const queryIndex = req.originalUrl.indexOf("?");
      const query = queryIndex >= 0 ? req.originalUrl.slice(queryIndex) : "";
      res.redirect(308, canonicalPath + query);
      return;
    }

    const parsed = parseSwitch(req.query.fluffy);
    const trace: Trace = {
      method: req.method,
      url: req.originalUrl,
      status: 200,
      switch: "switchName" in parsed ? parsed.switchName : null,
      steps: [],
    };

    try {
      if ("error" in parsed) {
        trace.status = 400;
        res.status(400).type("text").send(parsed.error);
        return;
      }

      const request: PageRequest = {
        pathname: req.path,
        url: req.originalUrl,
        switchName: parsed.switchName,
        routes: [],
        match: null,
        html: "",
        document: "",
      };
      const { steps, stop } = await runStages(request, context);
      trace.steps = steps;

      if (stop) {
        trace.status = stop.status;
        res.status(stop.status).type("text").send(stop.body);
        return;
      }

      res
        .status(200)
        .setHeader("Content-Type", "text/html")
        .end(embedTrace(request.document, trace));
    } catch (error) {
      trace.status = 500;
      vite.ssrFixStacktrace(error as Error);
      res.status(500).end(`<pre>${escapeHtml(String(error))}</pre>`);
    } finally {
      config.onTrace?.(trace);
    }
  });

  return {
    listen() {
      return new Promise<void>((resolve, reject) => {
        server.once("error", reject);
        server.listen(port, () => {
          server.off("error", reject);
          resolve();
        });
      });
    },
    port,
    server,
  };
}

export const createExpressServer = createFluffyTsDevServer;

/**
 * Find the requested dev-server port or the next free port after it.
 */
async function findAvailablePort(port: number): Promise<number> {
  if (port > 65535) {
    throw new Error("No available port found.");
  }

  if (await isPortAvailable(port)) {
    return port;
  }

  return findAvailablePort(port + 1);
}

/**
 * TODO: Figure out if the port was busy, was it because the same app was already running?
 * If so, we should probably just reuse that server instead of starting a new one.
 * Why would we want to start a new server if the same app is already running?
 * It would be confusing to have two servers running on different ports for the same app.
 */
function isPortAvailable(port: number) {
  return new Promise<boolean>((resolve) => {
    const probe = createServer();

    probe.once("error", () => {
      resolve(false);
    });

    probe.listen(port, () => {
      probe.close(() => resolve(true));
    });
  });
}

/**
 * Write the trace into the page as JSON, for the trace panel to read.
 * `<` is escaped so text in the trace cannot close the script tag.
 */
function embedTrace(document: string, trace: Trace): string {
  const json = JSON.stringify(trace).replace(/</g, "\\u003c");
  const tag = `<script type="application/json" id="fluffy-trace">${json}</script>`;

  // A function, so `$` patterns in the trace are not read as replacement patterns.
  return document.replace("</body>", () => `${tag}\n</body>`);
}

/**
 * Generate the browser entry module, which runs the hydrate stage.
 *
 * Vite transforms this string as a virtual module, so `import.meta.glob`
 * becomes concrete imports for the app's page files. It reports the hydrate step
 * on `window.__fluffySteps` and as a `fluffy:step` event, for the trace panel.
 */
function createClientEntry(
  routes: FluffyTsRoute[],
  pagesUrl: string,
  { hydrateLab }: { hydrateLab: boolean },
) {
  const clientRoutes = routes.map(({ path, clientPath }) => ({
    path,
    clientPath,
  }));

  return `
import React from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { matchRoute } from "/@fluffy-ts/stage/match";
import { hydratePage } from "/@fluffy-ts/stage/hydrate";

const modules = import.meta.glob(${JSON.stringify(pageFileGlobs(pagesUrl))}, { eager: true });
const routes = ${JSON.stringify(clientRoutes)};
const switchName = new URLSearchParams(window.location.search).get("fluffy");

const match = matchRoute(window.location.pathname, routes);
const pageModule = match ? modules[match.route.clientPath] : null;
const Page = pageModule && pageModule.default;

if (!Page) {
  throw new Error("fluffy-ts could not find a page component for " + window.location.pathname);
}

const container = document.getElementById("root");
const props = { params: match.params };
const serverHtmlSize = container.innerHTML.length;
const recoverableErrors = [];
const startedAt = performance.now();

function reportStep(step) {
  const done = {
    stage: "hydrate",
    input: serverHtmlSize + " B of server HTML in #root, params " + JSON.stringify(props.params),
    durationMs: Math.round((performance.now() - startedAt) * 10) / 10,
    ...step,
  };
  (window.__fluffySteps = window.__fluffySteps || []).push(done);
  window.dispatchEvent(new CustomEvent("fluffy:step", { detail: done }));
}

// ?fluffy=mismatch: the server rendered "Rendered on the server" here.
function MismatchPage(pageProps) {
  return React.createElement(
    React.Fragment,
    null,
    React.createElement("p", { "data-fluffy-switch": "mismatch" }, "Rendered in the browser"),
    React.createElement(Page, pageProps),
  );
}

// Renders the page and reports the hydrate step once React has committed it.
function Timed(pageProps) {
  React.useEffect(() => {
    const timer = setTimeout(() => {
      reportStep(switchName === "no-ssr"
        ? {
            status: "ran",
            output: "rendered into the empty #root with createRoot, as no-ssr sent no HTML",
            source: "createRoot(container).render(createElement(Page, props))",
          }
        : {
            status: ${JSON.stringify(hydrateLab ? "lab" : "ran")},
            output: recoverableErrors.length
              ? "React reported a hydration error and rendered #root again: " + recoverableErrors[0]
              : "hydrated #root; the page is interactive",
            source: String(hydratePage),
          });
    });
    return () => clearTimeout(timer);
  }, []);

  return React.createElement(switchName === "mismatch" ? MismatchPage : Page, pageProps);
}

if (switchName === "no-ssr") {
  createRoot(container).render(React.createElement(Timed, props));
} else {
  hydratePage(container, Timed, props, {
    createElement: React.createElement,
    hydrateRoot: (root, element) =>
      hydrateRoot(root, element, {
        onRecoverableError(error) {
          // Keep the first sentence; React's console message has the details.
          recoverableErrors.push(String(error && error.message ? error.message : error).split(/(?<=\\.)\\s/)[0]);
          reportError(error);
        },
      }),
  });
}
`;
}

/**
 * Turn a folder inside the app into the root-relative URL Vite serves it at,
 * e.g. `<appRoot>/app/pages` becomes `/app/pages`.
 */
function toAppUrl(appRoot: string, dir: string): string {
  const relative = path.relative(appRoot, dir);

  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    throw new Error(`pagesDir must be inside the app folder: ${dir}`);
  }

  return `/${relative.split(path.sep).join("/")}`;
}

/**
 * Return the path without its trailing slash, or null if it has none.
 *
 * `/about/` becomes `/about`, so both server matching and browser hydration see one
 * URL per page. Leading slashes are collapsed too: `//evil.example/` must become
 * `/evil.example`, because a Location of `//evil.example` would leave the site.
 */
function withoutTrailingSlash(pathname: string): string | null {
  if (pathname === "/" || !pathname.endsWith("/")) {
    return null;
  }

  return `/${pathname.replace(/^\/+|\/+$/g, "")}`;
}

/**
 * Escape server error text before writing it into a development error page.
 */
function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    switch (character) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      case "'":
        return "&#39;";
      default:
        return character;
    }
  });
}
