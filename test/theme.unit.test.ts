import { describe, expect, it } from "vitest";
import { effectiveTheme, parsePreference, themePreferences } from "../src/app/theme.ts";
import { chromePalette } from "../src/styles/palette.ts";
import { explicitTheme, AUTO_THEME, themes } from "../src/styles/theme-selectors.ts";
import { visualPalette } from "../src/visuals/palette.ts";

describe("parsePreference", () => {
  it("returns every preference the app can store", () => {
    for (const preference of themePreferences) expect(parsePreference(preference)).toBe(preference);
  });

  it("treats a missing value as Auto", () => {
    expect(parsePreference(null)).toBe("auto");
  });

  it("ignores a stored value that is not a preference", () => {
    for (const stored of ["", "Dark", "dark ", "system", "1", "null", "undefined"]) expect(parsePreference(stored)).toBe("auto");
  });
});

describe("effectiveTheme", () => {
  it("follows the system in Auto", () => {
    expect(effectiveTheme("auto", true)).toBe("dark");
    expect(effectiveTheme("auto", false)).toBe("light");
  });

  it("ignores the system once a theme is chosen", () => {
    for (const system of [true, false]) {
      expect(effectiveTheme("light", system)).toBe("light");
      expect(effectiveTheme("dark", system)).toBe("dark");
    }
  });
});

describe("palettes", () => {
  it("define the same tokens in every theme", () => {
    for (const palette of [chromePalette, visualPalette]) {
      expect(Object.keys(palette.light).sort()).toEqual(Object.keys(palette.dark).sort());
    }
  });

  it("differ between themes for every chrome token", () => {
    for (const token of Object.keys(chromePalette.light) as (keyof typeof chromePalette.light)[]) {
      expect(chromePalette.light[token]).not.toBe(chromePalette.dark[token]);
    }
  });
});

describe("theme selectors", () => {
  it("name the attribute that a stylesheet rule and the app agree on", () => {
    for (const theme of themes) expect(explicitTheme(theme)).toBe(`:root[data-theme="${theme}"]`);
    expect(AUTO_THEME).toBe(":root:not([data-theme])");
  });
});
