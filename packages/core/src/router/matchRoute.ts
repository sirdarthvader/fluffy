/**
 * Route matching shared by the server and the browser.
 *
 * The dev server uses this module to pick the page for a request, and the generated
 * browser entry imports the same built file to pick the page to hydrate. Keep it free
 * of Node imports so the browser can load it.
 */

/**
 * A route that fits a URL path, with the values of its dynamic segments.
 */
export interface RouteMatch<Route> {
  route: Route;
  /** Each `:name` segment by name, and the rest of the path under `*` for a catch-all. */
  params: Record<string, string>;
}

/**
 * Return the first route whose path fits `pathname`, or null if none does.
 *
 * Routes must already be ordered most specific first, as `generateRoutes` returns them.
 */
export function matchRoute<Route extends { path: string }>(
  pathname: string,
  routes: Route[],
): RouteMatch<Route> | null {
  for (const route of routes) {
    const params = matchPath(route.path, pathname);

    if (params) {
      return { route, params };
    }
  }

  return null;
}

/**
 * Match one route path, such as `/blog/:slug` or `/docs/*`, against a URL path.
 *
 * `:name` matches one non-empty segment. `*` matches the rest of the path, which may be
 * empty, so `/*` also matches `/`.
 */
function matchPath(routePath: string, pathname: string): Record<string, string> | null {
  const names: string[] = [];
  const pattern = routePath.replace(/:([^/]+)|\*/g, (_token, name?: string) => {
    names.push(name ?? "*");
    return name ? "([^/]+)" : "(.*)";
  });

  const match = new RegExp(`^${pattern}$`).exec(pathname);

  if (!match) {
    return null;
  }

  const params: Record<string, string> = {};
  names.forEach((name, index) => {
    params[name] = decodeSegment(match[index + 1]);
  });

  return params;
}

/**
 * Decode escapes such as `%20`. A malformed escape is kept as written, so a bad URL
 * still reaches the page instead of failing the request.
 */
function decodeSegment(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
