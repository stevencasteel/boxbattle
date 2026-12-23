import type { Script } from "@/engine/script";
import { DT } from "@/engine/time";
import { audio } from "@/audio/audio";
import type { King } from "@/game/king/king";
import { recover } from "@/game/king/recover";
import { L, R } from "@/game/tuning";
import type { Attack } from "./attack";
import { bodyPath, carry, goTo, hitWall, launch, restingHeight, warn } from "./common";

/**
 * What he has been building. He starts up against the wall, and when his teeth can't be told apart he comes down it,
 * over whatever there is to stand on, and up the other side until he bites. Everywhere above him is safe, and
 * he is lowest where there is nothing to stand on. So is on top of him.
 */
function* saw(k: King): Script {
  const { g, body } = k;
  const way = g.player.x > 500 ? 1 : -1;
  let pts = cut(k, way);
  yield* goTo(k, ...pts[0], 0.9);
  k.drifting = false;
  let beat = 0;
  /** Sparks from wherever he is touching, back the way he has come; and the noise of it. */
  const shower = (x: number, y: number, a: number, hard: number) => {
    beat += DT * (6 + 9 * hard);
    if (beat < 1) return;
    beat = 0;
    audio.king.grind(hard);
    g.fx.burst(x, y, 3 + Math.round(3 * hard), g.backdrop.theme.text, 300 + 320 * hard, a, 0.35);
  };
  yield* warn(
    k,
    1.1,
    () => {
      pts = cut(k, way);
      return [bodyPath(k, pts)];
    },
    (t) => {
      const [x, y] = pts[0];
      const shake = Math.sin(k.g.time * 80) * 2.5 * t;
      carry(k, k.x + (x + shake - k.x) * 0.25, k.y + (y - k.y) * 0.25);
      body.stretchAxis = Math.PI / 2;
      body.stretchTo = -0.06 * t;
      body.spinSpeed = way * (3 + 27 * t * t);
      if (t > 0.25) shower(k.x - way * k.r * 0.8, k.y, -Math.PI / 2 + way * 0.35, t);
    },
    0.7
  );
  launch(k, Math.PI / 2);
  body.stretchTo = 0;
  body.spinSpeed = way * 30;
  const top = 800 * k.tempo;
  let [v, i, along] = [200, 1, 0];
  while (i < pts.length) {
    v = Math.min(top, v + 1500 * DT);
    along += v * DT;
    let [[ax, ay], [bx, by]] = [pts[i - 1], pts[i]];
    let long = Math.hypot(bx - ax, by - ay);
    while (along > long && ++i < pts.length) {
      along -= long;
      [[ax, ay], [bx, by]] = [pts[i - 1], pts[i]];
      long = Math.hypot(bx - ax, by - ay);
    }
    const u = Math.min(1, along / long);
    carry(k, ax + (bx - ax) * u, ay + (by - ay) * u);
    const a = Math.atan2(by - ay, bx - ax);
    // The side of him that is against something.
    const side = a + (way * Math.PI) / 2;
    if (Math.abs(ax - bx) < 1 || g.arena.groundAt(k.x) !== null)
      shower(k.x + Math.cos(side) * k.r * 0.78, k.y + Math.sin(side) * k.r * 0.78, a + Math.PI + way * 0.35, 1);
    g.arena.brush(k.x, k.y, k.r + 26, k.vx);
    yield;
  }
  hitWall(k, way, 0.3, 0.7);
  yield* recover(k, "sawed");
}

/** The way he cuts: down one wall, along the top of everything, and some of the way up the other. */
function cut(k: King, way: number): [number, number][] {
  const pad = k.r * 0.8;
  const step = 20;
  const xs = Array.from({ length: Math.floor((R - L - pad * 2) / step) + 1 }, (_, i) => L + pad + i * step);
  // A round thing only fits so far into a corner.
  const clear = xs.map((x) => Math.min(...[-0.5, -0.25, 0, 0.25, 0.5].map((d) => restingHeight(k, x + d * k.r))));
  const along = xs.map((x, i): [number, number] => {
    const near = clear.slice(Math.max(0, i - 3), i + 4);
    return [x, near.reduce((s, y) => s + y, 0) / near.length];
  });
  if (way < 0) along.reverse();
  // And not all the way into it.
  const [from, to] = [along[0], along[along.length - 1]];
  const bend = (a: [number, number], b: [number, number], c: [number, number]) =>
    Array.from({ length: 7 }, (_, i): [number, number] => {
      const u = i / 6;
      const mix = (j: 0 | 1) => (1 - u) ** 2 * a[j] + 2 * u * (1 - u) * b[j] + u * u * c[j];
      return [mix(0), mix(1)];
    });
  const cuts = 5;
  return [
    [from[0], 470],
    ...bend([from[0], from[1] - cuts * step], from, along[cuts]),
    ...along.slice(cuts + 1, -cuts - 1),
    ...bend(along[along.length - 1 - cuts], to, [to[0], to[1] - cuts * step]),
    [to[0], 560],
  ];
}

/** Along the top of everything. */
export const SAW = [{ name: "saw", charges: true, run: saw }] as const satisfies readonly Attack[];
