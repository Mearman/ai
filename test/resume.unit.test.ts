import { describe, expect, it } from "vitest";
import { parseResume } from "../src/app/resume.ts";

const SAVED_AT = 1_700_000_000_000;
const VIEW = { x: -120.5, y: 40, k: 2.25 };

describe("parseResume", () => {
  it("reads back what was kept", () => {
    const raw = JSON.stringify({ mode: "deps", ...VIEW, savedAt: SAVED_AT });
    expect(parseResume(raw)).toEqual({ mode: "deps", view: VIEW, savedAt: SAVED_AT });
  });

  it("reads the timeline arrangement", () => {
    expect(parseResume(JSON.stringify({ mode: "time", ...VIEW, savedAt: SAVED_AT }))?.mode).toBe("time");
  });

  it.each([
    ["not an object", "5"],
    ["null", "null"],
    ["a missing field", JSON.stringify({ mode: "deps", x: 1, y: 2, savedAt: SAVED_AT })],
    ["an unknown arrangement", JSON.stringify({ mode: "grid", ...VIEW, savedAt: SAVED_AT })],
    ["a number that is not finite", '{"mode":"deps","x":1e999,"y":0,"k":1,"savedAt":1}'],
    ["a number given as text", JSON.stringify({ mode: "deps", x: "1", y: 2, k: 3, savedAt: SAVED_AT })],
  ])("rejects %s", (_name, raw) => {
    expect(parseResume(raw)).toBeUndefined();
  });
});
