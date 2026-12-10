import { createCtx } from "./app/context.ts";
import { bindHud } from "./app/hud.ts";
import { bindSelectionEvents, render, select } from "./app/selection.ts";
import { registerServiceWorker } from "./pwa.ts";
import { bindViewportEvents, startView } from "./app/viewport.ts";

const ctx = createCtx(document.body);
bindViewportEvents(ctx);
bindSelectionEvents(ctx);
bindHud(ctx);
render(ctx);
startView(ctx);
const hash = location.hash.slice(1);
if (hash && ctx.nodeById.has(hash)) select(ctx, hash);
registerServiceWorker();
