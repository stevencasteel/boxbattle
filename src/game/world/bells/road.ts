import type { BellDef } from "../roads/plan";
import { BELL_SIZE, makeBell, type Bell } from "./bell";

/** The bells along a road: some run on ahead of you, and some have to be struck as often as they have beads. */

/** How far above it the bar is that it hangs from. */
const BAR = 74;

export function roadBell(d: BellDef, marks: readonly number[]): Bell {
  return {
    ...makeBell(d.x, d.y, BELL_SIZE, "road", -0.4),
    hook: d.y - BAR,
    needs: d.needs ?? null,
    beads: d.hits ?? 0,
    beadsFull: d.hits ?? 0,
    gives: d.gives ?? null,
    rail: d.rail ? d.rail.map(([x, y]) => [x, y]) : null,
    marks,
  };
}

/** What a bell does about having been struck: goes on to its next stop, loses a bead, or gives what it was keeping. */
export function advance(b: Bell): "gives" | "runs" | "beads" | null {
  if (b.rail && b.stop < b.rail.length - 1) {
    b.stop++;
    return "runs";
  }
  if (!b.beads) return null;
  b.beads--;
  return b.beads || !b.gives ? "beads" : "gives";
}

/** As it was before anybody struck it, unless what it gives has been given. */
export function rewindBell(b: Bell, opened: ReadonlySet<string>): void {
  b.rest = 0;
  if (b.gives && !opened.has(b.gives)) b.beads = b.beadsFull;
  if (!b.rail) return;
  b.stop = 0;
  [b.x, b.y] = b.rail[0];
  b.hook = b.y - BAR;
}

/** On its way to wherever it goes next. */
export function moveAlongRail(b: Bell, rail: readonly [number, number][], dt: number): void {
  const [x, y] = rail[b.stop];
  const k = 1 - Math.exp(-11 * dt);
  b.x += (x - b.x) * k;
  b.y += (y - b.y) * k;
  b.hook = b.y - BAR;
}
