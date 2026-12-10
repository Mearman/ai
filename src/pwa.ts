import { registerSW } from "virtual:pwa-register";

/**
 * Registers the service worker that precaches the built site, so the page opens offline.
 * With `registerType: "autoUpdate"` a new worker takes over on the next load without asking.
 * The plugin registers nothing in the dev server, so this is a no-op there.
 */
export function registerServiceWorker(): void {
  registerSW({ immediate: true });
}
