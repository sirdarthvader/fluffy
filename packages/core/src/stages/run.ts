/**
 * The stage runner: calls each server stage in order and records what it did.
 *
 * For each stage it uses the app's lab function if there is one, else the built-in.
 * The trace ends with a pending hydrate step, which the browser fills in.
 */
import type { TraceStep } from "../types/core-types";
import { discoverStage } from "./discover";
import { documentStage } from "./document";
import { loadLab } from "./labs";
import { matchStage } from "./match";
import { renderStage } from "./render";
import type { PageRequest, Stage, StageContext } from "./stage";
import { switchNote } from "./switches";

const SERVER_STAGES: Stage<unknown>[] = [
  discoverStage,
  matchStage,
  renderStage,
  documentStage,
];

export async function runStages(
  request: PageRequest,
  context: StageContext,
): Promise<{ steps: TraceStep[]; stop?: { status: number; body: string } }> {
  const steps: TraceStep[] = [];

  for (const stage of SERVER_STAGES) {
    const lab = await loadLab(context.vite, context.appRoot, stage.name);
    const impl = lab ?? stage.builtIn;
    const startedAt = performance.now();
    let result;

    try {
      result = await stage.run(request, impl, context);
    } catch (error) {
      if (error instanceof Error) {
        error.message = `The ${stage.name} stage failed${lab ? " in its lab file" : ""}: ${error.message}`;
      }
      throw error;
    }

    steps.push({
      stage: stage.name,
      status: result.skipped ? "skipped" : lab ? "lab" : "ran",
      input: result.input,
      output: result.output,
      durationMs: Math.round((performance.now() - startedAt) * 10) / 10,
      source: String(impl),
      note: switchNote(request.switchName, stage.name),
    });

    if (result.stop) {
      return { steps, stop: result.stop };
    }
  }

  steps.push(hydrateStep(request));
  return { steps };
}

function hydrateStep(request: PageRequest): TraceStep {
  const skipped = request.switchName === "no-hydrate";

  return {
    stage: "hydrate",
    status: skipped ? "skipped" : "pending",
    input: "the page HTML in #root",
    output: skipped
      ? "nothing: no-hydrate sent no hydration script"
      : "runs in the browser",
    durationMs: 0,
    source: "",
    note: switchNote(request.switchName, "hydrate"),
  };
}
