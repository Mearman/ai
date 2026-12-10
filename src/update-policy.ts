/** What the page is doing that a version switch must not interrupt. */
export interface Activity {
  /** A pointer is down or a pinch or minimap drag is under way. */
  readonly gesture: boolean;
  /** The camera or the focused card is still moving, or the arrangement is changing. */
  readonly viewMoving: boolean;
  /** The search box has focus and holds text that a reload would lose. */
  readonly editingText: boolean;
}

/** The parts of the view that change while the camera or a card is animating. */
export interface ViewSnapshot {
  readonly x: number;
  readonly y: number;
  readonly k: number;
  readonly focus: number;
}

/**
 * Whether a new version may take over the page now: only when nothing the person is doing would be cut short.
 * @param activity - What the page is doing now.
 * @returns True when no gesture, animation or unsubmitted text edit is in progress.
 */
export function isQuiet(activity: Readonly<Activity>): boolean {
  return !activity.gesture && !activity.viewMoving && !activity.editingText;
}

/**
 * Whether enough time has passed since the last update check for another one.
 * @param now - The current time in milliseconds.
 * @param lastCheck - When the last check was made, or null when none has been, or the last one failed.
 * @param minGapMs - The shortest gap allowed between two checks.
 * @returns True when a check may be made.
 */
export function mayCheck(now: number, lastCheck: number | null, minGapMs: number): boolean {
  return lastCheck === null || now - lastCheck >= minGapMs;
}

/**
 * Whether the view has changed since the previous snapshot; the first snapshot counts as a change, because a movement
 * that began before it cannot be ruled out.
 * @param previous - The snapshot taken at the previous look, or null at the first.
 * @param next - The snapshot taken now.
 * @returns True when the camera or the focused card moved.
 */
export function viewMoved(previous: Readonly<ViewSnapshot> | null, next: Readonly<ViewSnapshot>): boolean {
  if (previous === null) return true;

  return previous.x !== next.x || previous.y !== next.y || previous.k !== next.k || previous.focus !== next.focus;
}
