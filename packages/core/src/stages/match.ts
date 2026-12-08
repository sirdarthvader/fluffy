/**
 * Stage 2, match: pick the route for the request's URL path.
 */
import { matchRoute } from "../router/matchRoute";
import type { Stage } from "./stage";

export const matchStage: Stage<typeof matchRoute> = {
  name: "match",
  builtIn: matchRoute,
  run(request, matchRouteImpl) {
    request.match = matchRouteImpl(request.pathname, request.routes);
    const input = `${request.pathname} against ${request.routes.length} routes`;

    if (!request.match) {
      return {
        input,
        output: "no route fits, so the response is a 404",
        stop: { status: 404, body: "Not found" },
      };
    }

    return {
      input,
      output: `${request.match.route.path} with params ${JSON.stringify(request.match.params)}`,
    };
  },
};
