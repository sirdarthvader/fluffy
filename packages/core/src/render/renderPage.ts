/**
 * Server rendering for one page component.
 *
 * React's functions are passed in rather than imported. The render stage passes the
 * real ones, and the render lab's tests can pass their own.
 */
import type { ComponentType, createElement } from "react";
import type { renderToString } from "react-dom/server";
import type { PageProps } from "../types/core-types";

export interface RenderTools {
  createElement: typeof createElement;
  renderToString: typeof renderToString;
}

/**
 * Render a page component with its props to an HTML string.
 *
 * This is the function the render lab replaces.
 */
export function renderPage(
  Page: ComponentType<PageProps>,
  props: PageProps,
  react: RenderTools,
): string {
  return react.renderToString(react.createElement(Page, props));
}
