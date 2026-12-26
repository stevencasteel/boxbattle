import { audio } from "@/audio/audio";
import type { Box } from "@/engine/shapes";
import { anythingIn, strike } from "@/game/bells/strike";
import type { Game } from "@/game/game";
import { WORN, wearing } from "@/game/inside/worn";
import { PLAYER } from "@/game/tuning";
import { shudder } from "@/game/world/breaking";
import type { Player } from "./player";

export type Dir = "side" | "up" | "down";

/** One swing of it, `t` seconds in. */
export interface Swing {
  dir: Dir;
  /** Down was held, whichever way it went. */
  down: boolean;
  face: number;
  t: number;
  /** It has met something. One swing meets one thing. */
  hit: boolean;
  /** Every other one goes the other way round. */
  flip: boolean;
}

/** Seconds a swing can be seen for. It only bites for the first part of that. */
const SHOWN = 0.2;

/** The player's blade: which way it goes, how far it reaches and when it can go again. What it does is in bells/strike.ts. */
export class Blade {
  swing: Swing | null = null;
  /** Seconds before the next. */
  cooldown = 0;
  private flip = false;

  constructor(
    private readonly g: Game,
    private readonly p: Player
  ) {}

  reset(): void {
    this.swing = null;
    this.cooldown = 0;
  }

  update(dt: number): void {
    this.cooldown = Math.max(0, this.cooldown - dt);
    if (!this.swing) return;
    this.swing.t += dt;
    if (this.swing.t > SHOWN) this.swing = null;
  }

  /** Swing it, if that has been asked for; and see what it meets. */
  use(): void {
    if (this.cooldown <= 0 && this.g.input.take("slash")) {
      const dir = this.aim();
      this.flip = !this.flip;
      const { down } = this.g.input.held;
      this.swing = { dir, down, face: this.p.face, t: 0, hit: false, flip: this.flip };
      this.cooldown = PLAYER.swingCooldown;
      if (dir === "side") this.p.pose.squash(1.2, 0.86);
      else this.p.pose.squash(0.86, 1.2);
      audio.player.swing(this.flip);
    }
    const { swing } = this;
    if (swing && !swing.hit && swing.t <= PLAYER.swingTime) {
      swing.hit = strike(this.g, this.reach(swing.dir, swing.face), swing.dir);
      // Down, at the floor you are standing on: one that can be broken gives a little, and wants it from higher up.
      if (!swing.hit && !swing.t && swing.down) shudder(this.g);
    }
  }

  /**
   * Nobody should lose a melody to a missed direction: a swing with no direction held finds what is in reach, and in
   * the air anything you are over is something to bounce on.
   */
  private aim(): Dir {
    const { g, p } = this;
    const { held } = g.input;
    const flying = p.airborne;
    if (held.down && flying) return "down";
    if (held.up) return "up";
    const near = (dir: Dir) => anythingIn(g, this.reach(dir, p.face));
    if (flying && anythingIn(g, this.beneath(), true)) return "down";
    if (near("side")) return "side";
    if (flying && near("down")) return "down";
    return near("up") ? "up" : "side";
  }

  private reach(dir: Dir, face: number): Box {
    const { x, y } = this.p;
    const worn = wearing(this.g);
    if (worn === "board") return { x0: x - WORN.round, x1: x + WORN.round, y0: y - WORN.round, y1: y + WORN.round };
    const k = worn === "workbasket" ? WORN.long : 1;
    if (dir === "up") return { x0: x - 50, x1: x + 50, y0: y - 108 * k, y1: y - 6 };
    // Wider than it looks. You needn't be over the middle of a thing to bounce off it.
    if (dir === "down") return { x0: x - 54, x1: x + 54, y0: y + 6, y1: y + 94 * k };
    return face > 0 ? { x0: x + 2, x1: x + 112 * k, y0: y - 46, y1: y + 46 } : { x0: x - 112 * k, x1: x - 2, y0: y - 46, y1: y + 46 };
  }

  /** Close under your feet, and more below you than beside you. */
  private beneath(): Box {
    const { x, y } = this.p;
    return { x0: x - 30, x1: x + 30, y0: y + 34, y1: y + 94 };
  }
}
