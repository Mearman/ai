import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { themeBootstrapScript } from "../scripts/lib/theme-bootstrap.ts";
import { THEME_STORAGE_KEY } from "../src/app/theme.ts";
import { chromePalette } from "../src/styles/palette.ts";

/** What the bootstrap script leaves on a fake page after running with a stored value and a system setting. */
function run(stored: string | null, systemDark: boolean): { readonly attribute: string | undefined; readonly themeColour: string } {
  const attributes = new Map<string, string>();
  const meta = { content: "" };
  runInNewContext(themeBootstrapScript(), {
    localStorage: { getItem: (key: string) => (key === THEME_STORAGE_KEY ? stored : null) },
    matchMedia: () => ({ matches: systemDark }),
    document: {
      documentElement: { setAttribute: (name: string, value: string) => attributes.set(name, value) },
      querySelector: () => meta,
    },
  });

  return { attribute: attributes.get("data-theme"), themeColour: meta.content };
}

describe("theme bootstrap script", () => {
  it("applies a stored choice and the matching theme colour whatever the system says", () => {
    expect(run("dark", false)).toEqual({ attribute: "dark", themeColour: chromePalette.dark.bg });
    expect(run("light", true)).toEqual({ attribute: "light", themeColour: chromePalette.light.bg });
  });

  it("leaves the attribute off for Auto or an unknown value and follows the system for the theme colour", () => {
    expect(run(null, true)).toEqual({ attribute: undefined, themeColour: chromePalette.dark.bg });
    expect(run("auto", false)).toEqual({ attribute: undefined, themeColour: chromePalette.light.bg });
    expect(run("sepia", true)).toEqual({ attribute: undefined, themeColour: chromePalette.dark.bg });
  });
});
