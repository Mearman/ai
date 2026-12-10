import { registerSW } from "virtual:pwa-register";
import { isQuiet, mayCheck } from "./update-policy.ts";
import type { Activity } from "./update-policy.ts";

/** How often a waiting update looks again for a quiet moment. */
const APPLY_RETRY_MS = 250;

/** What the page lends the update logic. */
export interface UpdateHooks {
  /** What the page is doing right now, asked each time an update is waiting. */
  readonly activity: () => Activity;
  /** Called just before the page reloads onto the new version, to keep what the address does not hold. */
  readonly beforeReload: () => void;
}

/**
 * Registers the service worker that precaches the built site, so the page opens offline, and keeps a page that stays open
 * up to date by itself. The worker is checked for a new deployment on a timer and when the page becomes visible, regains focus
 * or comes back online (a browser otherwise checks only when a page is navigated to). The new worker takes over at once
 * (the plugin's autoUpdate output skips waiting and claims the clients), and the page then reloads onto the new version at a
 * quiet moment: never during a gesture, an animation or an unsubmitted search edit, and at once when the page is hidden.
 * The plugin registers nothing in the dev server, so this is a no-op there.
 * @param hooks - The page's activity and the state to keep across the reload.
 */
export function registerServiceWorker(hooks: Readonly<UpdateHooks>): void {
  let registration: ServiceWorkerRegistration | undefined;
  let lastCheck: number | null = null;
  let applyTimer: number | undefined;
  let updateWaiting = false;

  const applyWhenQuiet = (): void => {
    window.clearTimeout(applyTimer);
    if (document.visibilityState === "hidden" || isQuiet(hooks.activity())) {
      hooks.beforeReload();
      location.reload();

      return;
    }
    applyTimer = window.setTimeout(applyWhenQuiet, APPLY_RETRY_MS);
  };

  const check = (): void => {
    if (registration === undefined) return;
    const now = Date.now();
    if (!mayCheck(now, lastCheck, __UPDATE_MIN_GAP_MS__)) return;
    lastCheck = now;
    // A failed check (offline) leaves nothing to wait out: the next trigger may try again at once.
    registration.update().catch(() => {
      lastCheck = null;
    });
  };

  registerSW({
    immediate: true,
    onRegisteredSW: (_url, registered) => {
      registration = registered;
    },
    onNeedReload: () => {
      updateWaiting = true;
      applyWhenQuiet();
    },
  });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") check();
    else if (updateWaiting) applyWhenQuiet();
  });
  window.addEventListener("focus", check);
  window.addEventListener("online", check);
  window.setInterval(check, __UPDATE_CHECK_INTERVAL_MS__);
}
