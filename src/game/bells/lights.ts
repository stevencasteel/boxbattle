import { DT } from "@/engine/time";
import type { Game } from "@/game/game";

/** The light of a bell, on its way to something. */
export interface Light {
  /** Its piece of the thing in the scene, the plate of his shield that it is to have off, or him. */
  to: "piece" | "plate" | "king";
  /** Which of them. */
  i: number;
  /** In the world, for a plate; for the others in the window, which is where the thing in the scene is. */
  x: number;
  y: number;
  /** Where it set off from. */
  sx: number;
  sy: number;
  /** How far it has got, 0 to 1, how long before it goes, and how far it swings out on the way. */
  t: number;
  delay: number;
  bend: number;
}

/** How long each of them takes about it. */
const SECONDS = { plate: 0.13, piece: 0.22, king: 0.32 };

/** Every light in the air. What a bell does to anything, it does by sending it one of these. */
export class Lights {
  all: Light[] = [];

  constructor(private readonly g: Game) {}

  clear(): void {
    this.all.length = 0;
  }

  /** Off to its place in the scene. That is in the window, so the light is too. */
  toPiece(x: number, y: number, i: number): void {
    const { cam, instruments } = this.g;
    const [sx, sy] = [x - cam.x, y - cam.y];
    this.push("piece", i, sx, sy, (sx - instruments.at(i)[0]) * 0.25);
  }

  /** In a fight it goes to his plate, and has it off him. The straighter, the easier to see what did it. */
  toPlate(x: number, y: number, i: number): void {
    this.push("plate", i, x, y, 0);
    const { cord } = this.g.shield;
    if (cord) cord.taut = 1;
  }

  /** The whole of it at once, for him. */
  toKing(): void {
    this.g.instruments.now.spots.forEach(([x, y], i) => this.push("king", i, x, y, (x - 500) * 0.35, 0.1 + i * 0.045));
  }

  /** Is anything still on its way to his shield? */
  get bound(): boolean {
    return this.all.some((f) => f.to === "plate" && f.t < 1);
  }

  private push(to: Light["to"], i: number, x: number, y: number, bend: number, delay = 0): void {
    this.all.push({ to, i, x, y, sx: x, sy: y, t: 0, delay, bend });
  }

  update(): void {
    const { g } = this;
    const { king, fx, cam, instruments } = g;
    const { ward } = g.melody;
    for (const f of this.all) {
      if (f.delay > 0) {
        f.delay -= DT;
        continue;
      }
      f.t = Math.min(1, f.t + DT / SECONDS[f.to]);
      const there = f.t >= 1;
      if (f.to === "plate") {
        const [x, y] = g.shield.at(f.i);
        [f.x, f.y] = [f.sx + (x - f.sx) * f.t, f.sy + (y - f.sy) * f.t];
        if (there) g.duel.chip(f.i, x, y);
      } else if (f.to === "piece") {
        this.arc(f, ...instruments.at(f.i), 50);
        if (!there) continue;
        instruments.receive(f.i);
        fx.burst(f.x + cam.x, f.y + cam.y, 3, ward.hue, 200, -Math.PI / 2, 0.9);
      } else {
        this.arc(f, king.x - cam.x, king.y - cam.y, 60);
        if (!there) continue;
        king.struck(0, 0, 2);
        fx.burst(king.x, king.y, 4, ward.hue, 480);
      }
    }
    this.all = this.all.filter((f) => f.t < 1);
  }

  /** Gathering speed, and over the top of a curve. */
  private arc(f: Light, x: number, y: number, up: number): void {
    const e = f.t * f.t;
    f.x = f.sx + (x - f.sx) * e + Math.sin(f.t * Math.PI) * f.bend;
    f.y = f.sy + (y - f.sy) * e - Math.sin(f.t * Math.PI) * up;
  }
}
