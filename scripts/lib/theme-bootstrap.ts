import type { Plugin } from "vite";
import { THEME_STORAGE_KEY } from "../../src/app/theme.ts";
import { chromePalette } from "../../src/styles/palette.ts";
import { THEME_ATTRIBUTE, themes } from "../../src/styles/theme-selectors.ts";

const DARK_SCHEME_QUERY = "(prefers-color-scheme: dark)";

/**
 * The script that puts the stored theme choice on the root element before the first frame is painted.
 * It is built from the constants the app itself uses, so the key, the attribute and the valid values cannot drift apart.
 * Run by the browser while the document head is parsed, because the page's module script only runs after the first frame
 * and a stored choice that differs from the system setting would otherwise show the wrong theme until then.
 * @returns The source of an immediately invoked function expression.
 */
export function themeBootstrapScript(): string {
  const background = Object.fromEntries(themes.map((theme) => [theme, chromePalette[theme].bg]));

  return `(function(){var s=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});var t=${JSON.stringify(themes)};var c=${JSON.stringify(background)};var d=document.documentElement;if(t.indexOf(s)>=0)d.setAttribute(${JSON.stringify(THEME_ATTRIBUTE)},s);var e=t.indexOf(s)>=0?s:matchMedia(${JSON.stringify(DARK_SCHEME_QUERY)}).matches?"dark":"light";document.querySelector('meta[name="theme-color"]').content=c[e];})();`;
}

/** Adds the theme bootstrap script to the page's head, after the theme-color meta tag it updates. */
export function themeBootstrap(): Plugin {
  return {
    name: "theme-bootstrap",
    transformIndexHtml: () => [{ tag: "script", children: themeBootstrapScript(), injectTo: "head" }],
  };
}
