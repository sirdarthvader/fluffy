import assert from "node:assert/strict";
import { test } from "node:test";
import { formatTrace } from "../dist/trace.js";

test("formatTrace prints one line per stage, with switch notes", () => {
  const text = formatTrace({
    method: "GET",
    url: "/?fluffy=no-ssr",
    status: 200,
    switch: "no-ssr",
    steps: [
      {
        stage: "match",
        status: "ran",
        input: "/ against 1 routes",
        output: "/",
        durationMs: 0.12,
        source: "",
      },
      {
        stage: "render",
        status: "skipped",
        input: "index.tsx",
        output: "nothing",
        durationMs: 0,
        source: "",
        note: "The server sent an empty root.",
      },
      {
        stage: "hydrate",
        status: "pending",
        input: "#root",
        output: "runs in the browser",
        durationMs: 0,
        source: "",
      },
    ],
  });

  assert.deepEqual(text.split("\n"), [
    "GET /?fluffy=no-ssr 200  switch: no-ssr",
    "  1 match    ran        0.1 ms  / against 1 routes → /",
    "  2 render   skipped    0.0 ms  index.tsx → nothing",
    "      The server sent an empty root.",
    "  3 hydrate  pending            #root → runs in the browser",
    "",
  ]);
});
