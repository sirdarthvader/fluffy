/**
 * Print a request's trace for `fluffy dev --trace`.
 */
import type { Trace } from "@fluffy-ts/core";

export function formatTrace(trace: Trace): string {
  const heading = `${trace.method} ${trace.url} ${trace.status}`;
  const lines = [trace.switch ? `${heading}  switch: ${trace.switch}` : heading];

  trace.steps.forEach((step, index) => {
    const duration =
      step.status === "pending" ? "" : `${step.durationMs.toFixed(1)} ms`;

    lines.push(
      `  ${index + 1} ${step.stage.padEnd(9)}${step.status.padEnd(8)}${duration.padStart(9)}  ${step.input} → ${step.output}`,
    );
    if (step.note) {
      lines.push(`      ${step.note}`);
    }
  });

  return `${lines.join("\n")}\n`;
}
