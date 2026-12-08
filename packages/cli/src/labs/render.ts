import assert from "node:assert/strict";
import type { renderPage } from "@fluffy-ts/core";
import { spy, type Lab } from "./lab";

type RenderPage = typeof renderPage;

/** Fake React tools: the element is a plain object, and the HTML names it. */
function fakeReact() {
  const createElement = spy((type, props) => ({ type, props }));
  const renderToString = spy(() => "<h1>hello</h1>");

  return { createElement, renderToString };
}

const Page = () => null;
const props = { params: { slug: "hello" } };

function render(impl: RenderPage) {
  const react = fakeReact();
  const html = impl(Page, props, react as unknown as Parameters<RenderPage>[2]);

  return { html, react };
}

export const renderLab: Lab<RenderPage> = {
  stage: "render",
  summary: "Render the page component to an HTML string.",
  whileUnfinished:
    "The server sends an empty root, so the page appears only after JavaScript runs, with a hydration error.",
  starter: `// Lab: render. While this file exists, the dev server calls this function instead
// of its built-in one on every page request.
// Check it with \`fluffy lab test render\`. Delete this file to go back.

/**
 * Render a page component to an HTML string.
 *
 * @param {Function} Page The page file's default export.
 * @param {{ params: Record<string, string> }} props The props to render it with.
 * @param {{ createElement: Function, renderToString: Function }} react React's
 *   createElement and react-dom/server's renderToString. Use these rather than
 *   importing React, so the test can check the calls.
 * @returns {string} The page's HTML.
 */
export function renderPage(Page, props, react) {
  return "";
}
`,
  cases: [
    {
      name: "creates one element from Page and props",
      run(impl) {
        const { react } = render(impl);
        assert.deepEqual(react.createElement.calls, [[Page, props]]);
      },
    },
    {
      name: "renders that element with renderToString",
      run(impl) {
        const { react } = render(impl);
        assert.deepEqual(react.renderToString.calls, [[{ type: Page, props }]]);
      },
    },
    {
      name: "returns the HTML from renderToString",
      run(impl) {
        assert.equal(render(impl).html, "<h1>hello</h1>");
      },
    },
  ],
};
