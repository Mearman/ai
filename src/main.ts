import { bindThemeControl, initTheme } from "./app/theme.ts";
import { createCtx } from "./app/context.ts";
import { bindHud } from "./app/hud.ts";
import { createActivityProbe } from "./app/activity.ts";
import { applyFragment } from "./app/pinning.ts";
import { resumeCamera, resumeMode, saveResume, takeResume } from "./app/resume.ts";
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
// A reload onto a newly deployed version keeps the arrangement and the camera, which the address does not hold.
const resume = takeResume();
if (resume !== undefined) resumeMode(ctx, resume);
applyFragment(ctx);
if (resume !== undefined) resumeCamera(ctx, resume);
registerServiceWorker({ activity: createActivityProbe(ctx), beforeReload: () => { saveResume(ctx); } });
