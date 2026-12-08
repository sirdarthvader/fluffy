import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import { buildFramework } from "./build-framework.mjs";

const exampleAppRoot = fileURLToPath(new URL("../examples/minimal", import.meta.url));

run().catch((error) => {
  console.error(`\nSmoke test failed:\n${error.message}`);
  process.exit(1);
});

async function run() {
  console.log("Example app smoke test\n");

  buildFramework();

  const port = await findAvailablePort(3211);
  const baseUrl = `http://127.0.0.1:${port}`;
  const server = spawn(
    "node",
    ["../../packages/cli/dist/index.js", "dev", "--port", String(port), "--trace"],
    {
      cwd: exampleAppRoot,
      stdio: ["ignore", "pipe", "pipe"],
    },
  );

  let output = "";
  server.stdout.on("data", (chunk) => {
    output += chunk.toString();
  });
  server.stderr.on("data", (chunk) => {
    output += chunk.toString();
  });

  try {
    await runAsyncStep("Start example app dev server", () =>
      waitForServer(baseUrl, server, () => output),
    );

    const html = await fetchText(`${baseUrl}/`);
    await runAsyncStep("Assert server-rendered page HTML", () =>
      assertIncludes(html, "<h1>fluffy-ts Example App</h1>", "server-rendered page"),
    );
    await runAsyncStep("Assert HTML includes hydration script", () =>
      assertIncludes(html, "/@fluffy-ts/client-entry", "hydration script"),
    );

    const clientEntry = await fetchText(`${baseUrl}/@fluffy-ts/client-entry`);
    await runAsyncStep("Assert hydration entry calls hydrateRoot", () =>
      assertIncludes(clientEntry, "hydrateRoot", "hydration entry"),
    );
    await runAsyncStep("Assert hydration entry imports the page module", () =>
      assertIncludes(clientEntry, "/src/pages/index.tsx", "page module import"),
    );

    await runAsyncStep("Assert the page loads the trace panel", () =>
      assertIncludes(html, "/@fluffy-ts/trace-panel", "trace panel script"),
    );

    const post = await fetchText(`${baseUrl}/blog/hello`);
    await runAsyncStep("Assert a route param reaches the page", () =>
      assertIncludes(post, "<h1>hello</h1>", "blog post page"),
    );
    await runAsyncStep("Assert --trace prints the request's stages", async () => {
      await delay(200);
      assertIncludes(output, "GET /blog/hello 200", "trace output");
      assertIncludes(
        output,
        '/blog/:slug with params {"slug":"hello"}',
        "trace output",
      );
    });

    const noHydrate = await fetchText(`${baseUrl}/?fluffy=no-hydrate`);
    await runAsyncStep("Assert ?fluffy=no-hydrate sends no hydration script", () => {
      if (noHydrate.includes("/@fluffy-ts/client-entry")) {
        throw new Error("Expected no hydration script with ?fluffy=no-hydrate");
      }
    });

    const noSsr = await fetchText(`${baseUrl}/?fluffy=no-ssr`);
    await runAsyncStep("Assert ?fluffy=no-ssr sends an empty root", () =>
      assertIncludes(noSsr, '<div id="root"></div>', "page with no-ssr"),
    );

    await runAsyncStep("Assert an unknown switch is a 400", async () => {
      const response = await fetch(`${baseUrl}/?fluffy=nope`);
      if (response.status !== 400) {
        throw new Error(`Expected 400 for ?fluffy=nope, got ${response.status}`);
      }
    });

    await runAsyncStep("Assert trailing slash redirects, keeping the query", () =>
      assertRedirect(`${baseUrl}/about/?ref=smoke`, "/about?ref=smoke"),
    );
    await runAsyncStep("Assert trailing-slash redirect stays on this site", () =>
      assertRedirect(`${baseUrl}//evil.example/`, "/evil.example"),
    );

    console.log("\nExample app smoke test passed.");
  } finally {
    server.kill("SIGINT");
  }
}

async function runAsyncStep(label, action) {
  process.stdout.write(`- ${label}... `);
  await action();
  console.log("ok");
}

async function waitForServer(url, server, getOutput) {
  const startedAt = Date.now();

  while (Date.now() - startedAt < 20000) {
    if (server.exitCode !== null) {
      throw new Error(`Dev server exited early:\n${getOutput()}`);
    }

    try {
      await fetchText(url);
      return;
    } catch {
      await delay(100);
    }
  }

  throw new Error(`Timed out waiting for dev server:\n${getOutput()}`);
}

async function assertRedirect(url, expectedLocation) {
  const response = await fetch(url, { redirect: "manual" });
  const location = response.headers.get("location");

  if (response.status !== 308 || location !== expectedLocation) {
    throw new Error(
      `Expected ${url} to redirect (308) to ${expectedLocation}, got ${response.status} ${location}`,
    );
  }
}

async function fetchText(url) {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`${url} returned ${response.status}`);
  }

  return response.text();
}

function findAvailablePort(port) {
  return new Promise((resolve, reject) => {
    const probe = createServer();

    probe.once("error", (error) => {
      if (error.code === "EADDRINUSE") {
        resolve(findAvailablePort(port + 1));
        return;
      }

      reject(error);
    });

    probe.listen(port, () => {
      probe.close(() => resolve(port));
    });
  });
}

function assertIncludes(value, expected, label) {
  if (!value.includes(expected)) {
    throw new Error(`Expected ${label} to include ${expected}`);
  }
}
