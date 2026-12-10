import { jumpTo } from "./viewport.ts";
import { setMode } from "./timeline.ts";
import type { Ctx, Mode, ViewTransform } from "./types.ts";

/** Where the view is kept across the reload onto a new version; read and removed once, by the page that follows. */
export const RESUME_STORAGE_KEY = "ai-concept-map:resume";

/** A kept view is only used when the reload that follows it happens within this time. */
const RESUME_MAX_AGE_MS = 60_000;

/** What the address does not hold and a reload onto a new version would otherwise lose. */
export interface Resume {
  readonly mode: Mode;
  readonly view: ViewTransform;
  readonly savedAt: number;
}

function isMode(value: unknown): value is Mode {
  return value === "deps" || value === "time";
}

function isNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/**
 * Reads a kept view back.
 * @param raw - The stored text.
 * @returns The kept view, or undefined when the text is not one.
 */
export function parseResume(raw: string): Resume | undefined {
  const value: unknown = JSON.parse(raw);
  if (typeof value !== "object" || value === null) return undefined;
  if (!("mode" in value) || !("x" in value) || !("y" in value) || !("k" in value) || !("savedAt" in value)) return undefined;
  const { mode, x, y, k, savedAt } = value;
  if (!isMode(mode) || !isNumber(x) || !isNumber(y) || !isNumber(k) || !isNumber(savedAt)) return undefined;

  return { mode, view: { x, y, k }, savedAt };
}

/**
 * Keeps the arrangement and the camera for the page that follows a reload onto a new version.
 * @param ctx - The running page.
 */
export function saveResume(ctx: Readonly<Ctx>): void {
  const { x, y, k } = ctx.view;
  sessionStorage.setItem(RESUME_STORAGE_KEY, JSON.stringify({ mode: ctx.mode, x, y, k, savedAt: Date.now() }));
}

/**
 * Takes the view kept before a reload, removing it so that it is used once.
 * @returns The kept view, or undefined when there is none or it is too old.
 */
export function takeResume(): Resume | undefined {
  const raw = sessionStorage.getItem(RESUME_STORAGE_KEY);
  if (raw === null) return undefined;
  sessionStorage.removeItem(RESUME_STORAGE_KEY);
  const resume = parseResume(raw);

  return resume !== undefined && Date.now() - resume.savedAt <= RESUME_MAX_AGE_MS ? resume : undefined;
}

/**
 * Puts the arrangement back before the address is applied. The timeline lays its own camera out when it arrives, so only
 * the arrangement is restored for it.
 * @param ctx - The running page.
 * @param resume - The kept view.
 */
export function resumeMode(ctx: Ctx, resume: Readonly<Resume>): void {
  if (resume.mode === "time") setMode(ctx, "time");
}

/**
 * Puts the camera back after the address is applied, over any flight to a selected card that it started.
 * @param ctx - The running page.
 * @param resume - The kept view.
 */
export function resumeCamera(ctx: Ctx, resume: Readonly<Resume>): void {
  if (resume.mode === "deps") jumpTo(ctx, resume.view);
}
