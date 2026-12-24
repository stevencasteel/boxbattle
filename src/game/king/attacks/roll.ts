import type { Script } from "@/engine/script";
import { DT } from "@/engine/time";
import { audio } from "@/audio/audio";
import type { King } from "@/game/king/king";
import { recover } from "@/game/king/recover";
import { FLOOR, L, R } from "@/game/tuning";
import type { Attack } from "./attack";
import { bodyPath, carry, goTo, hitWall, launch, warn } from "./common";

/** Into the corner, round and round on the spot, and then along the floor to the far wall. He makes a very good wheel. */
function* roll(k: King): Script {
  const { g, body } = k;
  const pad = k.r * 0.8;
  const way = k.x < 500 ? 1 : -1;
  const y = FLOOR + 6 - k.r * 0.72;
  yield* goTo(k, way > 0 ? L + pad : R - pad, y, 1);
  const [a, b] = way > 0 ? [L + pad, R - pad] : [R - pad, L + pad];
  k.drifting = false;
  let beat = 0;
  yield* warn(
    k,
    0.95,
    () => [
      bodyPath(k, [
        [a, y],
        [b, y],
      ]),
    ],
    (t, _, pose) => {
      carry(k, k.x + (a - way * 8 * t - k.x) * 0.25, k.y + (y - k.y) * 0.25);
      body.stretchAxis = Math.PI / 2;
      body.stretchTo = -0.14 * pose;
      body.spinSpeed = way * (3 + 19 * t * t);
      beat += DT * (4 + 14 * t);
      if (beat < 1) return;
      beat = 0;
      audio.king.rumble(t * 0.5);
      if (g.arena.groundAt(k.x) !== null)
        g.fx.burst(k.x - way * 20, FLOOR, 4, g.backdrop.theme.text, 260 + 240 * t, Math.PI / 2 + way * 1.35, 0.4);
    },
    0.7
  );
  launch(k, way > 0 ? 0 : Math.PI);
  body.stretchTo = 0.1;
  body.stretchAxis = 0;
  const top = 700 * k.tempo;
  let v = 240;
  for (;;) {
    v = Math.min(top, v + 1500 * DT);
    const x = k.x + way * v * DT;
    if ((b - x) * way <= 0) break;
    // Over the boards, and over the gaps between them.
    carry(k, x, y + (g.arena.groundAt(x) === null ? -14 : Math.abs(Math.sin(x * 0.06)) * -5));
    body.spinSpeed = (way * v) / (k.r * 0.8);
    g.arena.brush(k.x, k.y, k.r + 26, k.vx);
    beat += DT * 13;
    if (beat >= 1) {
      beat = 0;
      audio.king.rumble(1);
      if (g.arena.groundAt(x) !== null) g.fx.burst(x - way * k.r * 0.4, FLOOR, 4, g.backdrop.theme.text, 380, Math.PI / 2 + way * 1.3, 0.5);
    }
    yield;
  }
  hitWall(k, way, 0.44, 0.8);
  body.stretchTo = 0;
  body.spinSpeed = -way * 5;
  yield* recover(k, "rolled");
}

/** Along the floor. */
export const ROLL = [{ name: "roll", charges: true, run: roll }] as const satisfies readonly Attack[];
