/**
 * Stage 4, document: wrap the page HTML in the document the browser receives.
 */
import { buildDocument } from "../render/buildDocument";
import { describeSize, type Stage } from "./stage";

/** URL of the generated browser entry that hydrates the page. */
export const CLIENT_ENTRY = "/@fluffy-ts/client-entry";

export const documentStage: Stage<typeof buildDocument> = {
  name: "document",
  builtIn: buildDocument,
  async run(request, buildDocumentImpl, { vite }) {
    const entryScript =
      request.switchName === "no-hydrate"
        ? null
        : request.switchName === "slow-js"
          ? `${CLIENT_ENTRY}?slow`
          : CLIENT_ENTRY;
    const html = buildDocumentImpl(request.html, entryScript);

    // Vite adds its dev client, React refresh, and plugin tags such as the trace panel.
    request.document = await vite.transformIndexHtml(request.url, html);

    return {
      input: `${describeSize(request.html)} of page HTML`,
      output: `${describeSize(request.document)} document, ${entryScript ? "with" : "without"} the hydration script`,
    };
  },
};
