import { clamp } from "@/engine/math";
import { wait, type Script } from "@/engine/script";
import { DT } from "@/engine/time";
import { audio } from "@/audio/audio";
import { stake, type Shot } from "@/game/court/shots";
import type { King } from "@/game/king/king";
import { RED } from "@/game/palette";
import { L, LANES, LANE_W, T, laneMid } from "@/game/tuning";
import type { Attack } from "./attack";
import { goTo, springOut, untilGone } from "./common";

/**
 * His points come down through the ceiling, one after another, on a beat. Each shows you where. They stay in
 * the floor for a while, and then they are yours to climb on, or to send back.
 */
function* stakes(k: King, count: number): Script {
  const { g, body } = k;
  yield* goTo(k, 500, 250, 0.6);
  // Still getting ready: the first amber is the first stake.
  k.setOff();
  body.sizeTo = 0.86;
  body.limbsTo = 0.7;
  // The one that goes next: whichever is nearest the top of him. It comes out ahead of the rest before it goes.
  const next = () => body.limbToward(-Math.PI / 2);
  const reach = (s: number) =>
    (function* (): Script {
      for (let t = 0; t < s; t += DT) {
        body.cock(new Set([next()]), Math.min(1, t / s));
        yield;
      }
    })();
  yield* reach(0.25 / k.tempo);
  const lane = clamp(Math.floor((g.player.x - L) / LANE_W), 0, LANES - 1);
  // The first where you are, and then out to either side, never two next to each other.
  const lanes = [0, 2, -2, 4, -4, 6, -6]
    .map((d) => lane + d)
    .filter((i) => i >= 0 && i < LANES)
    .slice(0, count);
  const beat = 0.5 / k.tempo;
  k.arrive();
  springOut(k);
  const mine: Shot[] = [];
  for (const [n, i] of lanes.entries()) {
    const taken = next();
    if (taken < 0) break;
    body.cock();
    body.detach(taken);
    // Off the top of him, and down he goes under the push of it.
    body.stretchAxis = Math.PI / 2;
    body.stretch = -0.24;
    const q = stake(laneMid(i), 1.1 / k.tempo, taken);
    mine.push(q);
    g.shots.push(q);
    g.fx.streaks.push({ x0: k.x, y0: k.y - k.r * 0.8, x1: laneMid(i), y1: T, life: 1, color: RED });
    body.sizeV += 1.6;
    k.vy += k.manner.recoil;
    if (n === 0) audio.king.throwPoint();
    audio.king.warn(i);
    yield* n < lanes.length - 1 ? reach(beat) : wait(beat);
  }
  // He can't do much without them.
  k.toY = 420;
  g.speech.mutter("stuck", 4);
  yield* untilGone(mine, 2.6);
}

/** Points through the ceiling. */
export const STAKES = [{ name: "stakes", run: (k) => stakes(k, 3) }] as const satisfies readonly Attack[];
