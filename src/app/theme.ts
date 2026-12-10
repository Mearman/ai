import { chromePalette } from "../styles/palette.ts";
import { THEME_ATTRIBUTE, themes } from "../styles/theme-selectors.ts";
import type { Theme } from "../styles/theme-selectors.ts";
import { required } from "./dom.ts";

/** What a user can choose: follow the system, or one theme. */
export type ThemePreference = "auto" | Theme;

export const themePreferences: readonly ThemePreference[] = ["auto", ...themes];

/** The localStorage key that holds the chosen preference. Auto is stored as no key at all. */
export const THEME_STORAGE_KEY = "ai-concept-map:theme";

const DARK_SCHEME_QUERY = "(prefers-color-scheme: dark)";

/**
 * Reads a stored preference. Anything that is not a preference this app writes, including a missing value, means Auto.
 * @param stored - The value found in storage, or null when there is none.
 * @returns The stored preference, or "auto".
 */
export function parsePreference(stored: string | null): ThemePreference {
  for (const preference of themePreferences) {
    if (preference === stored) return preference;
  }

  return "auto";
}

/**
 * Works out which theme is in effect.
 * @param preference - The user's choice.
 * @param systemPrefersDark - Whether the system asks for a dark colour scheme.
 * @returns The theme the page is drawn in.
 */
export function effectiveTheme(preference: ThemePreference, systemPrefersDark: boolean): Theme {
  if (preference === "auto") return systemPrefersDark ? "dark" : "light";

  return preference;
}

function systemIsDark(): boolean {
  return window.matchMedia(DARK_SCHEME_QUERY).matches;
}

/**
 * Puts a preference into effect: the root element's theme attribute (absent for Auto, so the stylesheet follows the system) and the browser's theme colour.
 * @param preference - The preference to apply.
 */
export function applyTheme(preference: ThemePreference): void {
  const root = document.documentElement;
  if (preference === "auto") root.removeAttribute(THEME_ATTRIBUTE);
  else root.setAttribute(THEME_ATTRIBUTE, preference);
  const meta = required(document.head, 'meta[name="theme-color"]', HTMLMetaElement);
  meta.content = chromePalette[effectiveTheme(preference, systemIsDark())].bg;
}

/**
 * Reads the stored preference and applies it. Run before the page is built, so the first frame is already in the chosen theme.
 * @returns The preference that is now in effect.
 */
export function initTheme(): ThemePreference {
  const preference = parsePreference(localStorage.getItem(THEME_STORAGE_KEY));
  applyTheme(preference);

  return preference;
}

/**
 * Makes the theme control work: a click applies and stores the choice, and in Auto the theme colour follows the system setting live.
 * @param buttons - The control's buttons by the preference each one selects.
 * @param initial - The preference already in effect.
 */
export function bindThemeControl(buttons: ReadonlyMap<ThemePreference, HTMLButtonElement>, initial: ThemePreference): void {
  let current = initial;
  const show = (): void => {
    for (const [preference, button] of buttons) button.setAttribute("aria-pressed", String(preference === current));
  };
  for (const [preference, button] of buttons) {
    button.addEventListener("click", () => {
      current = preference;
      if (preference === "auto") localStorage.removeItem(THEME_STORAGE_KEY);
      else localStorage.setItem(THEME_STORAGE_KEY, preference);
      applyTheme(preference);
      show();
    });
  }
  window.matchMedia(DARK_SCHEME_QUERY).addEventListener("change", () => {
    if (current === "auto") applyTheme(current);
  });
  show();
}
