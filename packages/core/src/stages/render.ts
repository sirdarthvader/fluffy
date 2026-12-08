/**
 * Stage 3, render: load the matched page module and render it to HTML.
 */
import path from "path";
import { createElement, Fragment, type ComponentType } from "react";
import { renderToString } from "react-dom/server";
import { renderPage } from "../render/renderPage";
import type { PageProps } from "../types/core-types";
import { describeSize, type Stage } from "./stage";

export const renderStage: Stage<typeof renderPage> = {
  name: "render",
  builtIn: renderPage,
  async run(request, renderPageImpl, { appRoot, vite }) {
    if (!request.match) {
      throw new Error("render needs a matched route.");
    }

    const { route, params } = request.match;
    const file = path.relative(appRoot, route.component);

    if (request.switchName === "no-ssr") {
      request.html = "";
      return {
        input: file,
        output: "nothing: no-ssr leaves the root empty",
        skipped: true,
      };
    }

    const pageModule = await vite.ssrLoadModule(route.component);
    const Page = pageModule.default;

    if (typeof Page !== "function") {
      throw new Error(`Route ${route.path} must default export a React component.`);
    }

    const PageToRender =
      request.switchName === "mismatch"
        ? withLine(Page, "Rendered on the server")
        : Page;
    request.html = renderPageImpl(
      PageToRender,
      { params },
      { createElement, renderToString },
    );

    return {
      input: `${file} with params ${JSON.stringify(params)}`,
      output: `${describeSize(request.html)} of HTML`,
    };
  },
};

/**
 * For `?fluffy=mismatch`: the page with a first line that the browser entry renders
 * with different text.
 */
function withLine(
  Page: ComponentType<PageProps>,
  text: string,
): ComponentType<PageProps> {
  return function MismatchPage(props) {
    return createElement(
      Fragment,
      null,
      createElement("p", { "data-fluffy-switch": "mismatch" }, text),
      createElement(Page, props),
    );
  };
}
