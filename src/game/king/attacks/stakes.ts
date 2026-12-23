import type { Script } from "@/engine/script";
import type { King } from "@/game/king/king";
import type { Attack } from "./attack";
import { audio } from "@/audio/audio";
import { DT } from "@/engine/time";
import { clamp } from "@/engine/math";
import { wait } from "@/engine/script";
import { L, LANES, LANE_W, T, laneMid } from "@/game/tuning";
import { RED } from "@/game/palette";
import { stake, type Shot } from "@/game/court/shots";
import { goTo, springOut } from "./common";

/**
 * His points come down through the ceiling, one after another, on a beat. Each shows you where. They stay in
 * the floor for a while, and then they are yours to climb on, or to send back.
 */
function* stakes(k: King, count: number): Script {
  const { g, body } = k;
  yield* goTo(k, 500, 250, 0.6);
  body.sizeTo = 0.86;
  body.limbsTo = 0.7;
  yield* wait(0.25 / k.tempo);
  const lane = clamp(Math.floor((g.player.x - L) / LANE_W), 0, LANES - 1);
  // The first where you are, and then out to either side, never two next to each other.
  const lanes = [0, 2, -2, 4, -4, 6, -6]
    .map((d) => lane + d)
    .filter((i) => i >= 0 && i < LANES)
    .slice(0, count);
  const beat = 0.5 / k.tempo;
  springOut(k);
  const mine: Shot[] = [];
  for (const [n, i] of lanes.entries()) {
    const taken = body.limbs.findIndex((l) => !l.away);
    if (taken < 0) break;
    body.detach(taken);
    const q = stake(laneMid(i), 1.1 / k.tempo, taken);
    mine.push(q);
    g.shots.push(q);
    g.fx.streaks.push({ x0: k.x, y0: k.y - k.r * 0.8, x1: laneMid(i), y1: T, life: 1, color: RED });
    body.sizeV += 1.6;
    k.vy += k.manner.recoil;
    if (n === 0) audio.king.throwPoint();
    audio.king.warn(i);
    yield* wait(beat);
  }
  // He can't do much without them.
  k.toY = 420;
  g.speech.mutter("stuck", 4);
  for (let t = 0; t < 2.6 && mine.some((q) => q.alive); t += DT) yield;
}

/** Points through the ceiling. */
export const STAKES = [{ name: "stakes", run: (k) => stakes(k, 3) }] as const satisfies readonly Attack[];
