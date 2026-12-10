import { createCtx } from "./app/context.ts";
import { bindHud } from "./app/hud.ts";
import { applyFragment } from "./app/pinning.ts";
import { bindSelectionEvents, render } from "./app/selection.ts";
import { bindViewportEvents, startView } from "./app/viewport.ts";
import { registerServiceWorker } from "./pwa.ts";

const ctx = createCtx(document.body);
bindViewportEvents(ctx);
bindSelectionEvents(ctx);
bindHud(ctx);
render(ctx);
startView(ctx);
applyFragment(ctx);
registerServiceWorker();
