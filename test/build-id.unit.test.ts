import { describe, expect, it } from "vitest";
import { resolveBuildId } from "../scripts/lib/build-id.ts";

const gitHead = (): string => "from-git";

describe("resolveBuildId", () => {
  it("prefers an explicit id over the CI commit and the working tree", () => {
    expect(resolveBuildId({ BUILD_ID: "named", GITHUB_SHA: "ci" }, gitHead)).toBe("named");
  });

  it("uses the commit CI builds when no id is named", () => {
    expect(resolveBuildId({ GITHUB_SHA: "ci" }, gitHead)).toBe("ci");
  });

  it("ignores empty values", () => {
    expect(resolveBuildId({ BUILD_ID: "", GITHUB_SHA: "" }, gitHead)).toBe("from-git");
  });

  it("reads the working tree on a developer's machine", () => {
    expect(resolveBuildId({}, gitHead)).toBe("from-git");
  });
});
