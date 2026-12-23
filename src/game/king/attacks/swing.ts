import type { Script } from "@/engine/script";
import { DT } from "@/engine/time";
import { audio } from "@/audio/audio";
import type { King } from "@/game/king/king";
import { recover } from "@/game/king/recover";
import { FLOOR, T } from "@/game/tuning";
import type { Attack } from "./attack";
import { bodyPath, carry, goTo, launch, warn } from "./common";

/**
 * He hangs himself from the ceiling and swings across, from one side to the other. The corners are safe, and
 * so is above him, and so for that matter is on top of him.
 */
function* swing(k: King, times: number): Script {
  const { g, body } = k;
  const [reach, wide, pivot] = [560, 0.69, 254];
  const on = (a: number): [number, number] => [500 + Math.sin(a) * reach, pivot + Math.cos(a) * reach];
  let from = k.x < 500 ? -wide : wide;
  yield* goTo(k, ...on(from), 1);
  k.thread = { x: 500, y: T };
  for (let n = 0; n < times; n++) {
    k.drifting = false;
    const start = from;
    const pts = Array.from({ length: 25 }, (_, i) => on(start * (1 - i / 12)));
    const back = Math.sign(start);
    yield* warn(
      k,
      n ? 0.6 : 1.05,
      () => [bodyPath(k, pts)],
      (t) => {
        // Drawn back a little farther than he need be, like anything on a string.
        const [x, y] = on(start + back * 0.07 * Math.sin(t * Math.PI * 0.5));
        carry(k, k.x + (x - k.x) * 0.2, k.y + (y - k.y) * 0.2);
        body.stretchAxis = Math.atan2(pivot - k.y, 500 - k.x);
        body.stretchTo = 0.16 * t;
        body.spinSpeed = -5 * t * back;
      },
      0.7
    );
    const s = 1.42 / k.tempo;
    k.untilWarning = s;
    launch(k, start < 0 ? 0.9 : Math.PI - 0.9);
    body.stretchTo = null;
    audio.king.swoop(s);
    for (let t = DT; t < s; t += DT) {
      // A pendulum: slow, quick, slow.
      const a = start * Math.cos((Math.PI * t) / s);
      carry(k, ...on(a));
      body.spinSpeed = -7 * Math.sin((Math.PI * t) / s) * -back;
      g.arena.brush(k.x, k.y, k.r + 26, k.vx);
      if (Math.abs(a) < 0.3 && g.arena.groundAt(k.x) !== null && Math.random() < 0.4) g.dust(k.x, FLOOR, 2);
      yield;
    }
    from = -start;
  }
  k.vx = k.vy = 0;
  // Caught up in it, or done with it.
  if (k.manner.wobble === 0) k.thread = null;
  yield* recover(k, "swung");
}

/** Hung from the ceiling: once across, or there and back. */
export const SWING = [
  { name: "swing", charges: true, run: (k) => swing(k, 1) },
  { name: "swings", charges: true, run: (k) => swing(k, 2) },
] as const satisfies readonly Attack[];
