import type { Script } from "@/engine/script";
import type { King } from "@/game/king/king";
import type { Attack } from "./attack";
import { audio } from "@/audio/audio";
import { DT } from "@/engine/time";
import { clamp } from "@/engine/math";
import { wait } from "@/engine/script";
import { FLOOR, L, R, T } from "@/game/tuning";
import { recover } from "@/game/king/recover";
import { bodyPath, launch, towardPlayer, warn } from "./common";

/** Look at the player, settle on the line, go. */
export function* lunge(k: King, times: number): Script {
  const { g, body } = k;
  for (let n = 0; n < times; n++) {
    k.drifting = false;
    let a = 0;
    const pad = k.r * 0.75;
    const aim = () => {
      a = towardPlayer(k);
      // As far as the first wall, or as far as he can get.
      const [c, q] = [Math.cos(a), Math.sin(a)];
      const wall = (o: number, d: number, lo: number, hi: number) => (d > 0.001 ? (hi - o) / d : d < -0.001 ? (lo - o) / d : 9999);
      const far = Math.max(60, Math.min(775, wall(k.x, c, L + pad, R - pad), wall(k.y, q, T + pad, FLOOR - pad)));
      return [
        bodyPath(k, [
          [k.x, k.y],
          [k.x + c * far, k.y + q * far],
        ]),
      ];
    };
    yield* warn(k, n === 0 ? 0.78 : 0.56, aim, (t) => {
      // Back, back, and flat, like something pulled on a string.
      k.vx = -Math.cos(a) * 120 * t;
      k.vy = -Math.sin(a) * 120 * t;
      body.stretchAxis = a;
      body.stretchTo = -0.26 * t;
      body.limbsTo = 1 - 0.25 * t;
    });
    launch(k, a);
    const v = 1250;
    k.vx = Math.cos(a) * v;
    k.vy = Math.sin(a) * v;
    body.stretchTo = null;
    body.stretch = 0.3;
    body.limbsTo = 1.08;
    body.spinSpeed = 14 * (Math.cos(a) < 0 ? -1 : 1);
    audio.king.rush();
    let wall = false;
    for (let t = 0; t < 0.62; t += DT) {
      const nx = k.x + k.vx * DT;
      const ny = k.y + k.vy * DT;
      if (nx < L + pad || nx > R - pad || ny < T + pad || ny > FLOOR - pad) {
        g.fx.shake(10, Math.cos(a), Math.sin(a));
        g.fx.burst(clamp(nx, L, R), clamp(ny, T, FLOOR), 9, g.backdrop.theme.slab, 360, a + Math.PI, 1);
        g.instruments.quake(k.x, 0.6);
        // Flat against whatever stopped him.
        body.stretchAxis = ny > FLOOR - pad || ny < T + pad ? Math.PI / 2 : 0;
        body.stretch = -0.42;
        audio.king.slam();
        wall = true;
        break;
      }
      yield;
    }
    const back = -k.manner.rebound;
    k.vx *= back;
    k.vy *= back;
    body.stretchTo = 0;
    body.spinSpeed *= -back * 0.6;
    if (n < times - 1) yield* wait(0.24 / k.tempo);
    else {
      k.vx = k.vy = 0;
      yield* recover(k, wall ? "struck" : "stopped");
    }
  }
}

/** Straight at you: once, or as many times as he has the breath for. */
export const LUNGE = [
  { name: "lunge", charges: true, run: (k) => lunge(k, 1) },
  { name: "lunges", charges: true, run: (k) => lunge(k, k.manner.lunges) },
] as const satisfies readonly Attack[];
