import assert from "node:assert/strict";
import type { hydratePage } from "@fluffy-ts/core";
import { spy, type Lab } from "./lab";

type HydratePage = typeof hydratePage;

const container = { id: "root" };
const Page = () => null;
const props = { params: { slug: "hello" } };
const root = { render() {}, unmount() {} };

function hydrate(impl: HydratePage) {
  const react = {
    createElement: spy((type, elementProps) => ({ type, props: elementProps })),
    hydrateRoot: spy(() => root),
  };
  const result = impl(
    container as unknown as Element,
    Page,
    props,
    react as unknown as Parameters<HydratePage>[3],
  );

  return { result, react };
}

export const hydrateLab: Lab<HydratePage> = {
  stage: "hydrate",
  summary:
    "Attach React to the HTML the server rendered, so the page responds to input.",
  whileUnfinished: "The page shows the server HTML, but buttons do nothing.",
  starter: `// Lab: hydrate. While this file exists, the browser calls this function instead of
// the built-in one when a page loads.
// Check it with \`fluffy lab test hydrate\`. Delete this file to go back.

/**
 * Attach React to the HTML the server rendered.
 *
 * @param {Element} container The #root element, which holds the server HTML.
 * @param {Function} Page The page component.
 * @param {{ params: Record<string, string> }} props The props the server used.
 * @param {{ createElement: Function, hydrateRoot: Function }} react React's
 *   createElement and react-dom/client's hydrateRoot. Use these rather than
 *   importing React, so the test can check the calls.
 * @returns The root that hydrateRoot returns.
 *
 * Render the same element the server rendered, or React reports a mismatch.
 */
export function hydratePage(container, Page, props, react) {
  return null;
}
`,
  cases: [
    {
      name: "creates one element from Page and props",
      run(impl) {
        const { react } = hydrate(impl);
        assert.deepEqual(react.createElement.calls, [[Page, props]]);
      },
    },
    {
      name: "hydrates the container with that element",
      run(impl) {
        const { react } = hydrate(impl);
        assert.deepEqual(react.hydrateRoot.calls, [[container, { type: Page, props }]]);
      },
    },
    {
      name: "returns the root",
      run(impl) {
        assert.equal(hydrate(impl).result, root);
      },
    },
  ],
};
