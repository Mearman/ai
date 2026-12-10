import { bindThemeControl, initTheme } from "./app/theme.ts";
import { createCtx } from "./app/context.ts";
import { bindHud } from "./app/hud.ts";
import { applyFragment } from "./app/pinning.ts";
import { bindSelectionEvents, render } from "./app/selection.ts";
import { bindViewportEvents, startView } from "./app/viewport.ts";
import { registerServiceWorker } from "./pwa.ts";

// Before anything is built, so the first frame is already in the chosen theme.
const theme = initTheme();
const ctx = createCtx(document.body);
bindViewportEvents(ctx);
bindSelectionEvents(ctx);
bindHud(ctx);
bindThemeControl(ctx.shell.themeButtons, theme);
render(ctx);
startView(ctx);
applyFragment(ctx);
registerServiceWorker();
