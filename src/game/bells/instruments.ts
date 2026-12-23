import type { Mood } from "@/audio/score";
import { DT } from "@/engine/time";
import type { Game } from "@/game/game";
import { FAR, MAX_NOTES } from "@/game/tuning";
import { EIGHT, perNote, spots, type At, type Ward } from "@/game/world/wards";

/** The thing in the scene that fills up as you play: where its pieces are, and how each of them is. */
export interface Instrument {
  ward: Ward;
  /** Where each piece is in the window, seen square on. */
  spots: [number, number][];
  /** Where the window would have to be to see it like that. */
  home: { x: number; y: number };
  /** On the road it is as far away as the farthest of the scenery, and goes by with it. */
  far: boolean;
  /** How brightly each piece is lit, 0 to 1. */
  glow: number[];
  /** 0 before it has arrived, 1 in place. */
  in: number;
}

/** What there is behind you to light up: the one that is filling now, and the one before it, on its way out. */
export class Instruments {
  now: Instrument = { ward: EIGHT, spots: spots(EIGHT, "title"), home: { x: 0, y: 0 }, far: false, glow: perNote(), in: 1 };
  old: Instrument | null = null;
  /** Each piece's own flash, as it is struck. */
  readonly pulse = perNote();
  /** All of it is loose in its sockets: anything heavy sets it rocking, nearest first. */
  readonly jolt = perNote();
  private readonly joltV = perNote();
  private quakes: { x: number; t: number; amp: number }[] = [];

  constructor(private readonly g: Game) {}

  clear(): void {
    this.quakes.length = 0;
  }

  /** Something new to fill. The old one goes back where it came from. */
  show(ward: Ward, mood: Mood, instant: boolean): void {
    const { road, cam } = this.g;
    this.old = instant ? null : this.now;
    const at = spots(ward, mood);
    const home = { x: 0, y: 0 };
    if (road) {
      // Square on half way along the stretch. Closer together, too, so that none of it is ever out of sight.
      const { rests, from } = road.plan;
      const [a, b] = [cam.aim(rests[road.leg - 1] ?? from), cam.aim(rests[road.leg] ?? from)];
      home.x = (a.x + b.x) / 2;
      home.y = (a.y + b.y) / 2;
      const slip = [Math.abs(a.x - b.x), Math.abs(a.y - b.y)].map((d) => 1 - Math.min(0.4, (d * FAR) / 2 / 440));
      // A wheel is one thing, and stays round.
      if (ward.shape !== "rose")
        for (const q of at) {
          q[0] = 500 + (q[0] - 500) * slip[0];
          q[1] = 430 + (q[1] - 430) * slip[1];
        }
    }
    this.now = { ward, spots: at, home, far: !!road, glow: perNote(), in: instant ? 1 : 0 };
    this.pulse.fill(0);
    this.jolt.fill(0);
    this.joltV.fill(0);
  }

  /** Where in the window piece `i` is to be seen. */
  at(i: number): At {
    const { spots, home } = this.now;
    if (!spots[i]) return [500, 400];
    const { cam } = this.g;
    return [spots[i][0] + (home.x - cam.x) * FAR, spots[i][1] + (home.y - cam.y) * FAR];
  }

  /** Piece `i` flashes, and jumps. */
  play(i: number, kick = 0): void {
    this.pulse[i] = 1;
    this.joltV[i] += kick;
  }

  /** A light has come home to piece `i`. */
  receive(i: number): void {
    this.pulse[i] = Math.max(this.pulse[i], 0.55);
    this.joltV[i] += 190;
  }

  /** All of them at once. */
  flash(): void {
    this.pulse.fill(1);
  }

  /** A blow to the room, spreading out from x. */
  quake(x: number, amp: number): void {
    this.quakes.push({ x, t: 0, amp });
  }

  shift(dx: number, dy: number): void {
    for (const o of [this.now, this.old]) {
      if (!o) continue;
      o.home.x += dx;
      o.home.y += dy;
    }
  }

  update(): void {
    const { g, now, old, pulse, jolt, joltV } = this;
    const { n } = now.ward;
    now.in += (1 - now.in) * (1 - Math.exp(-3.4 * DT));
    if (old) {
      old.in -= DT * 1.5;
      if (old.in <= 0) this.old = null;
    }
    for (let i = 0; i < MAX_NOTES; i++) {
      const on = !g.melody.alight(i) ? 0 : i === g.melody.waning ? 1 - 0.85 * g.melody.drain : 1;
      now.glow[i] += (on - now.glow[i]) * (1 - Math.exp(-(on ? 24 : 7) * DT));
      pulse[i] *= Math.exp(-7 * DT);
      for (const q of this.quakes) {
        const d = Math.abs((now.spots[i % n][0] ?? 500) - q.x) / 1500;
        if (d >= q.t && d < q.t + DT) joltV[i] += 620 * q.amp * Math.exp(-d * 2.4);
      }
      joltV[i] += (-300 * jolt[i] - 9 * joltV[i]) * DT;
      jolt[i] += joltV[i] * DT;
    }
    this.spread();
  }

  /** On through the room; and the draught of each of them, up off the floor and out to both sides. */
  private spread(): void {
    const { cam, wind } = this.g;
    for (const q of this.quakes) {
      if (!q.t) for (const way of [-1, 1]) wind.push(q.x + cam.x + way * 60, 820 + cam.y, way * 1700 * q.amp, -700 * q.amp, 1000);
      q.t += DT;
    }
    this.quakes = this.quakes.filter((q) => q.t < 0.8);
  }
}
