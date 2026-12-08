/**
 * A lab: a starter file for one stage function, and the cases that check it.
 *
 * `fluffy lab <stage>` writes the starter to the app's lab file. The dev server
 * then uses that file instead of the built-in function. `fluffy lab test <stage>`
 * runs the cases against it.
 */
import type { StageName } from "@fluffy-ts/core";

export interface LabCase<Impl> {
  name: string;
  /** Throws when the function under test gets the case wrong. */
  run(impl: Impl): void;
}

export interface Lab<Impl> {
  stage: StageName;
  /** What the function does, in one line. */
  summary: string;
  /** What the app does while the lab file still holds the starter. */
  whileUnfinished: string;
  starter: string;
  cases: LabCase<Impl>[];
}

export interface CaseResult {
  name: string;
  error?: string;
}

export function runCases<Impl>(lab: Lab<Impl>, impl: Impl): CaseResult[] {
  return lab.cases.map((labCase) => {
    try {
      labCase.run(impl);
      return { name: labCase.name };
    } catch (error) {
      return {
        name: labCase.name,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  });
}

/**
 * A stand-in for a function the lab receives, which records each call.
 */
export function spy<Result>(result: (...args: unknown[]) => Result) {
  const calls: unknown[][] = [];
  const fn = (...args: unknown[]) => {
    calls.push(args);
    return result(...args);
  };

  return Object.assign(fn, { calls });
}
