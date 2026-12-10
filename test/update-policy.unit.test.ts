import { describe, expect, it } from "vitest";
import { isQuiet, mayCheck, viewMoved } from "../src/update-policy.ts";

const MIN_GAP_MS = 60_000;
const START_MS = 1_000_000;
const SNAPSHOT = { x: 10, y: 20, k: 1.5, focus: 0 };

describe("isQuiet", () => {
  const quiet = { gesture: false, viewMoving: false, editingText: false };

  it("allows a switch when nothing is going on", () => {
    expect(isQuiet(quiet)).toBe(true);
  });

  it.each([
    ["a gesture", { ...quiet, gesture: true }],
    ["a moving view", { ...quiet, viewMoving: true }],
    ["an unsubmitted text edit", { ...quiet, editingText: true }],
  ])("waits during %s", (_name, activity) => {
    expect(isQuiet(activity)).toBe(false);
  });
});

describe("mayCheck", () => {
  it("allows the first check and the retry after a failed one", () => {
    expect(mayCheck(START_MS, null, MIN_GAP_MS)).toBe(true);
  });

  it("holds back a check inside the gap and allows one at its end", () => {
    expect(mayCheck(START_MS + MIN_GAP_MS - 1, START_MS, MIN_GAP_MS)).toBe(false);
    expect(mayCheck(START_MS + MIN_GAP_MS, START_MS, MIN_GAP_MS)).toBe(true);
  });

  it("allows every check when there is no gap", () => {
    expect(mayCheck(START_MS, START_MS, 0)).toBe(true);
  });
});

describe("viewMoved", () => {
  it("counts the first reading as movement", () => {
    expect(viewMoved(null, SNAPSHOT)).toBe(true);
  });

  it("reports no movement for an identical reading", () => {
    expect(viewMoved(SNAPSHOT, { ...SNAPSHOT })).toBe(false);
  });

  it.each(["x", "y", "k", "focus"] as const)("reports movement when %s changes", (field) => {
    expect(viewMoved(SNAPSHOT, { ...SNAPSHOT, [field]: SNAPSHOT[field] + 1 })).toBe(true);
  });
});
