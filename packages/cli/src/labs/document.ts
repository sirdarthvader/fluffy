import assert from "node:assert/strict";
import type { buildDocument } from "@fluffy-ts/core";
import type { Lab } from "./lab";

type BuildDocument = typeof buildDocument;

export const documentLab: Lab<BuildDocument> = {
  stage: "document",
  summary: "Wrap the page HTML in the document the browser receives.",
  whileUnfinished: "The server sends an empty response, so every page is blank.",
  starter: `// Lab: document. While this file exists, the dev server calls this function instead
// of its built-in one on every page request.
// Check it with \`fluffy lab test document\`. Delete this file to go back.

/**
 * Wrap the page HTML in the full document the browser receives.
 *
 * @param {string} appHtml The page HTML from the render stage.
 * @param {string | null} entryScript URL of the hydration script, or null when the
 *   page gets none (?fluffy=no-hydrate).
 * @returns {string} The document.
 *
 * Rules:
 * - Start with <!DOCTYPE html>, and include <head> and <body>: Vite adds its
 *   scripts to them.
 * - Put appHtml inside <div id="root"></div> with nothing around it, or the
 *   browser's first render will not match.
 * - Load entryScript with <script type="module" src="..."></script> in the body.
 */
export function buildDocument(appHtml, entryScript) {
  return "";
}
`,
  cases: [
    {
      name: "starts with <!DOCTYPE html>",
      run: (impl) => assert.match(impl("", null), /^<!DOCTYPE html>/i),
    },
    {
      name: "has a <head> and a <body>",
      run(impl) {
        const html = impl("", null);
        assert.match(html, /<head>[\s\S]*<\/head>/);
        assert.match(html, /<body>[\s\S]*<\/body>/);
      },
    },
    {
      name: "puts the page HTML in #root as it is",
      run: (impl) =>
        assert.ok(
          impl("<h1>hello</h1>", null).includes('<div id="root"><h1>hello</h1></div>'),
          'expected <div id="root"><h1>hello</h1></div> in the document',
        ),
    },
    {
      name: "loads the entry script as a module in the body",
      run: (impl) =>
        assert.match(
          impl("", "/entry.js"),
          /<body>[\s\S]*<script type="module" src="\/entry\.js"><\/script>[\s\S]*<\/body>/,
        ),
    },
    {
      name: "has no script when the entry script is null",
      run: (impl) =>
        assert.ok(!impl("", null).includes("<script"), "expected no <script> tag"),
    },
  ],
};
