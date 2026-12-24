import type { Script } from "@/engine/script";
import { DT } from "@/engine/time";
import { audio } from "@/audio/audio";
import type { King } from "@/game/king/king";
import { recover } from "@/game/king/recover";
import { L, R, T } from "@/game/tuning";
import type { Attack } from "./attack";
import { bodyPath, carry, land, launch, overPlayer, restingHeight, sendWaves, warn } from "./common";

/** He has been watching you. He comes after you the way you go about, a bounce at a time, and the last is a heavy one. */
export function* skip(k: King, times: number, tired = true): Script {
  const { g, body } = k;
  k.drifting = true;
  for (let n = 0; n < times; n++) {
    const last = n === times - 1;
    let to = 0;
    let pts: [number, number][] = [];
    const from = [k.x, k.y];
    const plan = () => {
      from[0] = k.x;
      from[1] = k.y;
      to = overPlayer(k);
      // Never only up and down.
      if (Math.abs(to - from[0]) < 120)
        to = from[0] + 120 * (from[0] > R - 220 ? -1 : from[0] < L + 220 ? 1 : Math.sign(to - from[0]) || 1);
      const end = restingHeight(k, to);
      const up = Math.max(170, Math.min(from[1] - (T + k.r * 0.8), 300 - Math.max(0, end - from[1]) * 0.4));
      pts = Array.from({ length: 19 }, (_, i) => {
        const u = i / 18;
        return [from[0] + (to - from[0]) * u, from[1] + (end - from[1]) * u - up * 4 * u * (1 - u)];
      });
      return [bodyPath(k, pts)];
    };
    k.drifting = false;
    yield* warn(
      k,
      n ? 0.5 : 0.85,
      plan,
      (_, __, pose) => {
        k.vx *= 0.8;
        k.vy *= 0.8;
        // Down, before up.
        body.stretchAxis = Math.PI / 2;
        body.stretchTo = -0.34 * pose;
        body.limbsTo = 1 - 0.25 * pose;
      },
      0.5
    );
    const s = 0.62 / k.tempo;
    launch(k, -Math.PI / 2);
    audio.king.spring();
    body.stretchTo = null;
    body.stretch = 0.4;
    body.limbsTo = 1.06;
    // Over and over, so as to come down on a flat side.
    const over = body.flatAngle(body.spin + 8 * s * (Math.sign(to - from[0]) || 1));
    for (let t = DT; t < s; t += DT) {
      body.turnTo(over, s - t);
      const u = (t / s) * 18;
      const i = Math.min(17, Math.floor(u));
      carry(k, pts[i][0] + (pts[i + 1][0] - pts[i][0]) * (u - i), pts[i][1] + (pts[i + 1][1] - pts[i][1]) * (u - i));
      yield;
    }
    carry(k, ...pts[18]);
    yield;
    k.vx = k.vy = 0;
    body.steer = 0;
    body.stretchTo = 0;
    body.limbsTo = 1;
    land(k, last && tired ? 0.9 : 0.6);
    if (last && tired) {
      g.clock.freeze(0.05);
      sendWaves(k);
      yield* recover(k, "bounced");
    }
  }
}

/** After you in bounces: two of them, or three. */
export const SKIP = [
  { name: "skip", charges: true, run: (k) => skip(k, 2) },
  { name: "skips", charges: true, run: (k) => skip(k, 3) },
] as const satisfies readonly Attack[];
