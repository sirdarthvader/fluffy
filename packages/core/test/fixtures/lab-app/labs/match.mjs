// A lab matcher that only knows static paths.
export function matchRoute(pathname, routes) {
  const route = routes.find((candidate) => candidate.path === pathname);
  return route ? { route, params: {} } : null;
}
