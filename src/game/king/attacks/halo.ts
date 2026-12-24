import { TAU, clamp } from "@/engine/math";
import type { Script } from "@/engine/script";
import { DT } from "@/engine/time";
import { audio } from "@/audio/audio";
import type { Shot } from "@/game/court/shots";
import type { King } from "@/game/king/king";
import type { Attack } from "./attack";
import { hold, springOut, throwLimb, warn, untilGone } from "./common";

/** Half of him steps off and circles. The ring breathes: in is a wall, out is a door. */
function* halo(k: King): Script {
  const { g, body } = k;
  k.toX = 500;
  k.toY = 470;
  // On his way to the middle, whoever is in the way.
  k.setOff();
  body.limbsTo = 0.7;
  // As far out as they will go.
  const round = () => [
    {
      pts: Array.from({ length: 33 }, (_, i): [number, number] => [
        k.x + Math.cos((i / 32) * TAU) * (k.r * 0.9 + 184),
        k.y + Math.sin((i / 32) * TAU) * (k.r * 0.9 + 184),
      ]),
      w: 42,
    },
  ];
  const stop = (_: number, locked: boolean) => {
    if (!locked) return;
    k.arrive();
    hold(k);
  };
  yield* warn(k, 1, round, stop, 0.75);
  k.drifting = true;
  const way = body.spinSpeed < 0 ? -1 : 1;
  const mine: Shot[] = [];
  springOut(k);
  for (let i = 0; i < 10; i += 2) {
    const a = body.limbAngle(i);
    mine.push(throwLimb(k, i, a, 0, "orbit"));
  }
  audio.king.throwPoint();
  const base = body.limbAngle(0);
  const span = 4.6;
  for (let t = 0; t < span; t += DT) {
    const u = t * k.tempo;
    const open = Math.min(1, t / 0.4) * (0.5 - 0.5 * Math.cos(u * 2.2));
    const reach = k.r * 0.9 + 26 + open * 158;
    k.toX += clamp(g.player.x - k.toX, -45, 45) * DT;
    k.toY += clamp(Math.min(600, g.player.y) - k.toY, -30, 30) * DT;
    mine.forEach((s, i) => {
      if (s.mode !== "orbit") return;
      const a = base + way * u * 1.4 + (i / mine.length) * TAU;
      s.px = s.x;
      s.py = s.y;
      s.x = k.x + Math.cos(a) * reach;
      s.y = k.y + Math.sin(a) * reach;
    });
    if (!mine.some((s) => s.alive)) break;
    yield;
  }
  for (const s of mine) if (s.mode === "orbit") s.mode = "home";
  yield* untilGone(mine, 1.5);
}

/** His points round and round him. */
export const HALO = [{ name: "halo", run: halo }] as const satisfies readonly Attack[];
