import { ACTIONS, save, type Action } from "@/game/save";
import { DT } from "@/engine/time";
import { PLAYER } from "@/game/tuning";

type Flags = Record<Action, boolean>;
const none = (): Flags => ({ left: false, right: false, up: false, down: false, jump: false, slash: false, dash: false });

/**
 * Keyboard, gamepad and touch folded into one set of actions. Presses are latched between ticks, so a
 * tap shorter than a frame still counts, and buffered in simulation time, so hit-stop never eats one.
 */
export class Input {
  readonly held = none();
  private readonly keys = none();
  /** Every key that is down, whoever is listening. */
  private readonly down = new Set<string>();
  private readonly latched = none();
  readonly touch = none();
  private readonly scripted = none();
  private readonly buffer: Record<Action, number> = { left: 0, right: 0, up: 0, down: 0, jump: 0, slash: 0, dash: 0 };
  released = none();
  /** Which way was still held when they were put back after a fall: 0 once it is let go of, or anything is pressed. */
  private leftOver = 0;
  enabled = true;
  /** What they have already found out how to do. */
  readonly used = new Set<Action>();
  device: "keys" | "pad" | "touch" = "keys";
  onStart: (() => void) | null = null;
  private padStart = false;

  constructor() {
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("blur", this.letGo);
  }

  destroy(): void {
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("blur", this.letGo);
  }

  private actionOf(code: string): Action | undefined {
    return ACTIONS.find((a) => save.bindings[a].includes(code));
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey) return;
    this.down.add(e.code);
    if (!this.enabled) return;
    // A button or a link with the focus takes Space and Enter for itself. Not the ones under your thumbs.
    if ((e.code === "Space" || e.code === "Enter") && (e.target as Element).closest?.("a, button:not(.buttons button)")) return;
    const a = this.actionOf(e.code);
    if (!a) return;
    e.preventDefault();
    if (e.repeat) return;
    this.device = "keys";
    this.keys[a] = this.latched[a] = true;
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.down.delete(e.code);
    const a = this.actionOf(e.code);
    if (a) this.keys[a] = false;
  };

  clear = () => {
    for (const a of ACTIONS) {
      this.keys[a] = this.latched[a] = this.touch[a] = this.scripted[a] = false;
      this.buffer[a] = 0;
    }
    // What a pad is still holding when play goes on is not a new press: it has to come up first.
    this.pad = none();
    this.padWas = { left: true, right: true, up: true, down: true, jump: true, slash: true, dash: true };
  };

  /** Nobody says when a key comes up in another window. */
  private letGo = () => {
    this.down.clear();
    this.clear();
  };

  /** Playing again: whichever way is being held already is the way you go. Holding anything else is still not a press. */
  resume(): void {
    for (const a of ["left", "right", "up", "down"] as const) this.keys[a] = save.bindings[a].some((code) => this.down.has(code));
  }

  press(a: Action, down: boolean): void {
    this.device = "touch";
    if (down) this.latched[a] = true;
    this.touch[a] = down;
  }

  /** Used by the QA harness to play the game through the same door as everyone else. */
  script(a: Action, down: boolean): void {
    if (down && !this.scripted[a]) this.latched[a] = true;
    this.scripted[a] = down;
  }

  private readPad(out: Flags): void {
    const pads = navigator.getGamepads?.() ?? [];
    let start = false;
    for (const p of pads) {
      if (!p || !p.connected) continue;
      const b = (i: number) => !!p.buttons[i]?.pressed;
      const [x = 0, y = 0] = p.axes;
      const read: Flags = {
        left: x < -0.4 || b(14),
        right: x > 0.4 || b(15),
        up: y < -0.5 || b(12),
        down: y > 0.5 || b(13),
        jump: b(0),
        slash: b(2) || b(3),
        dash: b(1) || b(5) || b(7),
      };
      for (const a of ACTIONS) {
        if (read[a]) {
          out[a] = true;
          this.device = "pad";
        }
      }
      start ||= b(9);
    }
    if (start && !this.padStart) this.onStart?.();
    this.padStart = start;
  }

  /** Once per rendered frame, so the start button works while the simulation is paused. */
  private pad = none();
  private padWas = none();
  poll(): void {
    const next = none();
    this.readPad(next);
    // Latched as it goes down, like a key, so a tap that no tick sees still counts.
    if (this.enabled) for (const a of ACTIONS) if (next[a] && !this.padWas[a]) this.latched[a] = true;
    this.pad = this.padWas = next;
  }

  /** Once per simulated tick. */
  tick(): void {
    if (ACTIONS.some((a) => this.latched[a])) this.leftOver = 0;
    for (const a of ACTIONS) {
      const was = this.held[a];
      const now = this.enabled && (this.latched[a] || this.keys[a] || this.pad[a] || this.touch[a] || this.scripted[a]);
      // Every way of pressing latches, so only the latch is a press: still holding something is not.
      if (this.enabled && this.latched[a]) this.buffer[a] = PLAYER.buffer;
      else this.buffer[a] = Math.max(0, this.buffer[a] - DT);
      if (now) this.used.add(a);
      this.released[a] = was && !now;
      this.held[a] = now;
      this.latched[a] = false;
    }
    if (this.x !== this.leftOver) this.leftOver = 0;
  }

  /** They have been put back somewhere else. Whatever is held now was meant for where they were. */
  carryOver(): void {
    this.leftOver = this.x;
  }

  /** Is this way only still held from before a fall, and not asked for since? */
  stale(way: number): boolean {
    return way !== 0 && way === this.leftOver;
  }

  /** Nothing could be done about it this tick, so a press that is waiting gets no older. */
  keep(a: Action): void {
    if (this.buffer[a] > 0) this.buffer[a] = Math.min(PLAYER.buffer, this.buffer[a] + DT);
  }

  /** True once per press, up to a few frames late. */
  take(a: Action): boolean {
    if (this.buffer[a] <= 0) return false;
    this.buffer[a] = 0;
    return true;
  }

  get x(): number {
    return (this.held.right ? 1 : 0) - (this.held.left ? 1 : 0);
  }
}
