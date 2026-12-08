/**
 * Browser hydration for one page component.
 *
 * The generated browser entry imports the built copy of this file. Keep it free of
 * imports: React's functions are passed in, which also lets the hydrate lab's tests
 * pass their own.
 */
import type { ComponentType, createElement } from "react";
import type { hydrateRoot, Root } from "react-dom/client";
import type { PageProps } from "../types/core-types";

export interface HydrateTools {
  createElement: typeof createElement;
  hydrateRoot: typeof hydrateRoot;
}

/**
 * Attach React to the server-rendered HTML inside `container`.
 *
 * The page and props must be the same ones the server rendered, or React reports a
 * hydration mismatch. This is the function the hydrate lab replaces.
 */
export function hydratePage(
  container: Element,
  Page: ComponentType<PageProps>,
  props: PageProps,
  react: HydrateTools,
): Root {
  return react.hydrateRoot(container, react.createElement(Page, props));
}
