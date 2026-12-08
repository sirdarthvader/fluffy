/**
 * Development switches: `?fluffy=<name>` disables or alters one stage for a request,
 * so its effect on the page is visible.
 */
import type { StageName, SwitchName } from "../types/core-types";

export const SWITCHES: Record<SwitchName, { stage: StageName; lookFor: string }> = {
  "no-hydrate": {
    stage: "hydrate",
    lookFor:
      "The server did not send the hydration script. The page looks complete, but buttons do nothing.",
  },
  "no-ssr": {
    stage: "render",
    lookFor:
      "The server sent an empty root. The page appears only after JavaScript runs, and view-source shows no page HTML.",
  },
  "slow-js": {
    stage: "hydrate",
    lookFor:
      "The hydration script arrives 3 seconds late. The page is visible at once, but buttons do nothing until it lands.",
  },
  mismatch: {
    stage: "hydrate",
    lookFor:
      "The server and the browser render different text. React logs a hydration error and renders the page again in the browser.",
  },
};

/**
 * How long `slow-js` holds back the hydration script.
 */
export const SLOW_JS_DELAY_MS = 3000;

/**
 * Read `?fluffy=` from a request query. Returns an error message for an unknown value.
 */
export function parseSwitch(
  value: unknown,
): { switchName: SwitchName | null } | { error: string } {
  if (value === undefined || value === "") {
    return { switchName: null };
  }

  if (
    typeof value === "string" &&
    Object.prototype.hasOwnProperty.call(SWITCHES, value)
  ) {
    return { switchName: value as SwitchName };
  }

  return {
    // The value is not echoed back, so the response never contains request input.
    error: `Unknown ?fluffy= switch. Valid switches: ${Object.keys(SWITCHES).join(", ")}.`,
  };
}

/**
 * The note to show on a stage's trace step, when the request's switch changes it.
 */
export function switchNote(
  switchName: SwitchName | null,
  stage: StageName,
): string | undefined {
  return switchName && SWITCHES[switchName].stage === stage
    ? SWITCHES[switchName].lookFor
    : undefined;
}
