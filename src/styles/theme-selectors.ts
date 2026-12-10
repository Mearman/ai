/** The attribute on the root element that holds an explicit theme choice. Absent means Auto: the system setting applies. */
export const THEME_ATTRIBUTE = "data-theme";

/** The themes a user can choose explicitly. */
export const themes = ["light", "dark"] as const;
export type Theme = (typeof themes)[number];

/**
 * The selector for the root element when `theme` is chosen explicitly.
 * @param theme - The chosen theme.
 * @returns A selector that matches only while the root element carries that choice.
 */
export function explicitTheme(theme: Theme): string {
  return `:root[${THEME_ATTRIBUTE}="${theme}"]`;
}

/** The selector for the root element while no theme is chosen, so the system's colour scheme applies. */
export const AUTO_THEME = `:root:not([${THEME_ATTRIBUTE}])`;
