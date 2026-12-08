/**
 * The trace panel: shows each stage of the current page request, one at a time.
 *
 * Runs in the browser. It reads the server's trace from `#fluffy-trace`, and takes
 * the hydrate step from the browser entry, which reports it on
 * `window.__fluffySteps` and as a `fluffy:step` event. It uses no framework and
 * renders into a shadow root, so it cannot change the page or be styled by it.
 */
import type { SwitchName, Trace, TraceStep } from "@fluffy-ts/core";

declare global {
  interface Window {
    __fluffySteps?: TraceStep[];
  }
}

const OPEN_KEY = "fluffy-trace-open";
const SWITCH_NAMES: SwitchName[] = ["no-hydrate", "no-ssr", "slow-js", "mismatch"];

const STYLES = `
:host { all: initial; }
* { box-sizing: border-box; }
.toggle, .panel {
  position: fixed; right: 12px; bottom: 12px; z-index: 2147483647;
  font: 13px/1.45 system-ui, sans-serif; color: #1f2328;
}
.toggle {
  padding: 6px 12px; border: 1px solid #d0d7de; border-radius: 6px;
  background: #fff; cursor: pointer; box-shadow: 0 2px 8px rgb(0 0 0 / 0.12);
}
.panel {
  width: min(460px, calc(100vw - 24px)); max-height: calc(100vh - 24px); overflow: auto;
  border: 1px solid #d0d7de; border-radius: 6px; background: #fff;
  box-shadow: 0 4px 16px rgb(0 0 0 / 0.16);
}
header, footer, .stages, .step, .switches { padding: 8px 12px; }
header { display: flex; gap: 8px; align-items: center; border-bottom: 1px solid #d0d7de; }
header strong { flex: 1; font-family: ui-monospace, monospace; }
button { font: inherit; }
.close { border: 0; background: none; font-size: 16px; cursor: pointer; }
.stages { display: flex; gap: 4px; flex-wrap: wrap; margin: 0; list-style: none; }
.stages button {
  padding: 2px 8px; border: 1px solid #d0d7de; border-radius: 12px;
  background: #f6f8fa; cursor: pointer;
}
.stages button[aria-current="step"] { border-color: #1f2328; background: #fff; font-weight: 600; }
.step h2 { margin: 0 0 6px; font-size: 14px; display: flex; gap: 8px; align-items: baseline; }
.status { font-size: 12px; font-weight: 600; }
.ran { color: #1a7f37; } .lab { color: #8250df; }
.skipped { color: #6e7781; } .pending { color: #9a6700; }
dl { margin: 0; display: grid; grid-template-columns: max-content 1fr; gap: 2px 10px; }
dt { color: #59636e; } dd { margin: 0; overflow-wrap: anywhere; }
.note { margin: 8px 0 0; padding: 6px 8px; border-left: 3px solid #9a6700; background: #fff8c5; }
pre {
  margin: 8px 0 0; padding: 8px; max-height: 220px; overflow: auto; background: #f6f8fa;
  border-radius: 4px; font: 12px/1.4 ui-monospace, monospace; white-space: pre;
}
footer { display: flex; gap: 8px; align-items: center; border-top: 1px solid #d0d7de; }
footer span { flex: 1; text-align: center; color: #59636e; }
footer button {
  padding: 4px 12px; border: 1px solid #d0d7de; border-radius: 6px;
  background: #f6f8fa; cursor: pointer;
}
footer button:disabled { cursor: default; opacity: 0.5; }
.switches { border-top: 1px solid #d0d7de; color: #59636e; }
.switches a { margin-left: 6px; color: #0969da; }
.switches a[aria-current="page"] { color: #1f2328; font-weight: 600; text-decoration: none; }
`;

const traceElement = document.getElementById("fluffy-trace");

if (traceElement?.textContent) {
  mount(JSON.parse(traceElement.textContent) as Trace);
}

function mount(trace: Trace) {
  const steps = trace.steps.slice();
  let index = 0;
  let open = sessionStorage.getItem(OPEN_KEY) === "true";

  const host = document.createElement("div");
  host.id = "fluffy-trace-panel";
  const shadow = host.attachShadow({ mode: "open" });
  document.body.appendChild(host);

  // A browser step replaces the server's placeholder for the same stage, and keeps
  // its switch note.
  function addBrowserStep(step: TraceStep) {
    const at = steps.findIndex((candidate) => candidate.stage === step.stage);

    if (at >= 0) {
      steps[at] = { ...steps[at], ...step };
    } else {
      steps.push(step);
    }
    render();
  }

  shadow.addEventListener("click", (event) => {
    const target = (event.target as Element).closest("[data-action]");
    const action = target?.getAttribute("data-action");

    if (action === "open" || action === "close") {
      open = action === "open";
      sessionStorage.setItem(OPEN_KEY, String(open));
    } else if (action === "back") {
      index = Math.max(0, index - 1);
    } else if (action === "next") {
      index = Math.min(steps.length - 1, index + 1);
    } else if (action === "go") {
      index = Number(target?.getAttribute("data-index"));
    } else {
      return;
    }
    render();
  });

  function render() {
    shadow.innerHTML = `<style>${STYLES}</style>${open ? panelHtml() : '<button class="toggle" data-action="open">trace</button>'}`;
  }

  function panelHtml() {
    const step = steps[index];

    return `
<section class="panel" aria-label="fluffy trace">
  <header>
    <strong>${escape(`${trace.method} ${trace.url} ${trace.status}`)}</strong>
    <span>switch: ${escape(trace.switch ?? "none")}</span>
    <button class="close" data-action="close" aria-label="Close the trace">×</button>
  </header>
  <ol class="stages">${steps
    .map(
      (candidate, at) =>
        `<li><button data-action="go" data-index="${at}" class="${candidate.status}"${at === index ? ' aria-current="step"' : ""}>${at + 1} ${candidate.stage}</button></li>`,
    )
    .join("")}</ol>
  ${step ? stepHtml(step) : ""}
  <footer>
    <button data-action="back"${index === 0 ? " disabled" : ""}>Back</button>
    <span>${index + 1} of ${steps.length}</span>
    <button data-action="next"${index >= steps.length - 1 ? " disabled" : ""}>Next</button>
  </footer>
  <nav class="switches">Switches:${switchLinks()}</nav>
</section>`;
  }

  function stepHtml(step: TraceStep) {
    const duration =
      step.status === "pending" ? "" : `${step.durationMs.toFixed(1)} ms`;

    return `
  <div class="step">
    <h2>${index + 1} ${step.stage} <span class="status ${step.status}">${step.status}</span> <span>${duration}</span></h2>
    <dl>
      <dt>Input</dt><dd>${escape(step.input)}</dd>
      <dt>Output</dt><dd>${escape(step.output)}</dd>
    </dl>
    ${step.note ? `<p class="note">${escape(step.note)}</p>` : ""}
    ${step.source ? `<pre>${escape(step.source)}</pre>` : ""}
  </div>`;
  }

  function switchLinks() {
    const links = SWITCH_NAMES.map(
      (name) =>
        `<a href="${location.pathname}?fluffy=${name}"${trace.switch === name ? ' aria-current="page"' : ""}>${name}</a>`,
    );
    links.push(
      `<a href="${location.pathname}"${trace.switch ? "" : ' aria-current="page"'}>off</a>`,
    );

    return links.join("");
  }

  for (const step of window.__fluffySteps ?? []) {
    addBrowserStep(step);
  }
  window.addEventListener("fluffy:step", (event) =>
    addBrowserStep((event as CustomEvent<TraceStep>).detail),
  );
  render();
}

function escape(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
