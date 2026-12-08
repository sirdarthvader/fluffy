/**
 * The HTML document the browser receives for a page.
 */

/**
 * Wrap rendered page HTML in a full document.
 *
 * `entryScript` is the URL of the hydration entry, or null to send the page without
 * one. The page HTML goes inside `<div id="root">`, where the browser hydrates it.
 *
 * This is the function the document lab replaces.
 */
export function buildDocument(appHtml: string, entryScript: string | null): string {
  const script = entryScript
    ? `\n    <script type="module" src="${entryScript}"></script>`
    : "";

  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>fluffy-ts App</title>
  </head>
  <body>
    <div id="root">${appHtml}</div>${script}
  </body>
</html>`;
}
