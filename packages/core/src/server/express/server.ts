/**
 * Development server for fluffy-ts apps.
 *
 * This is the current Phase 1 runtime:
 * 1. discover routes from `src/pages`
 * 2. let Vite load the matched page module for SSR
 * 3. render the page to HTML
 * 4. serve a generated browser entry that hydrates the same page
 */
import express from "express";
import { createServer } from "http";
import path from "path";
import react from "@vitejs/plugin-react";
import { createServer as createViteServer, ViteDevServer } from "vite";
import { generateRoutes, pageFileGlobs } from "../../router/generateRoutes";
import type { FluffyTsConfig, FluffyTsRoute } from "../../types/core-types";
import { renderFluffyTsApp } from "../renderer";

/**
 * Create a local dev server for the app in the current working directory.
 */
export async function createFluffyTsDevServer(config: FluffyTsConfig = {}) {
  const appRoot = process.cwd();
  const app = express();
  const server = createServer(app);
  const pagesDir = path.resolve(appRoot, config.pagesDir || "src/pages");
  const pagesUrl = toAppUrl(appRoot, pagesDir);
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
          if (id === "/@fluffy-ts/client-entry") {
            return "\0fluffy-ts/client-entry";
          }
        },
        load(id) {
          if (id === "\0fluffy-ts/client-entry") {
            return createClientEntry(generateRoutes(pagesDir, appRoot), pagesUrl);
          }
        },
      },
    ],
    server: {
      middlewareMode: true,
      hmr: {
        port: port + 10000,
      },
    },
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

    try {
      const routes = generateRoutes(pagesDir, appRoot);
      const route = matchRoute(req.path, routes);

      if (!route) {
        res.status(404).send("Not found");
        return;
      }

      const pageModule = await vite.ssrLoadModule(route.component);
      const { html } = await renderFluffyTsApp(pageModule, route);
      const document = await renderDocument(req.originalUrl, html, vite);

      res.status(200).setHeader("Content-Type", "text/html").end(document);
    } catch (error) {
      vite.ssrFixStacktrace(error as Error);
      res.status(500).end(`<pre>${escapeHtml(String(error))}</pre>`);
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
 * Generate the browser entry module for the current route manifest.
 *
 * Vite transforms this string as a virtual module, so `import.meta.glob`
 * becomes concrete imports for the app's page files.
 */
function createClientEntry(routes: FluffyTsRoute[], pagesUrl: string) {
  const clientRoutes = routes.map(({ path, clientPath }) => ({
    path,
    clientPath,
  }));

  return `
import React from "react";
import { hydrateRoot } from "react-dom/client";

const modules = import.meta.glob(${JSON.stringify(pageFileGlobs(pagesUrl))}, { eager: true });
const routes = ${JSON.stringify(clientRoutes)};

function matchRoute(pathname) {
  return routes.find((route) => routeToRegex(route.path).test(pathname));
}

function routeToRegex(routePath) {
  const pattern = routePath
    .replace(/\\\\/g, "/")
    .replace(/:[^/]+/g, "[^/]+")
    .replace(/\\*/g, ".*");
  return new RegExp("^" + pattern + "$");
}

const route = matchRoute(window.location.pathname);
const pageModule = route ? modules[route.clientPath] : null;
const Page = pageModule && pageModule.default;

if (!Page) {
  throw new Error("fluffy-ts could not find a page component for " + window.location.pathname);
}

hydrateRoot(document.getElementById("root"), React.createElement(Page));
`;
}

/**
 * Wrap server-rendered page HTML in the minimal document needed for hydration.
 */
async function renderDocument(url: string, appHtml: string, vite: ViteDevServer) {
  const html = `<!DOCTYPE html>
<html>
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>fluffy-ts App</title>
  </head>
  <body>
    <div id="root">${appHtml}</div>
    <script type="module" src="/@fluffy-ts/client-entry"></script>
  </body>
</html>`;

  return vite.transformIndexHtml(url, html);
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
 * Match a request path against the file-based route manifest.
 */
function matchRoute(pathname: string, routes: FluffyTsRoute[]) {
  return routes.find((route) => routeToRegex(route.path).test(pathname));
}

/**
 * Convert fluffy-ts's `:param` and `*` path syntax into a simple matcher.
 */
function routeToRegex(routePath: string) {
  const pattern = routePath
    .replace(/\\/g, "/")
    .replace(/:[^/]+/g, "[^/]+")
    .replace(/\*/g, ".*");

  return new RegExp(`^${pattern}$`);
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
