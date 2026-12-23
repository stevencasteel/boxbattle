import { TAU, clamp } from "@/engine/math";
import type { King, Way } from "./king";
import { FIGHTS, type Move } from "@/game/world/fights";
import { audio } from "@/audio/audio";
import { RED } from "@/game/palette";
import { fidget, recover } from "./manners";
import { attempt } from "@/game/court/solids/hypercube";
import { point, stake, wave, type Shot } from "@/game/court/shots";
import { wait, type Script } from "@/engine/script";
import { DT } from "@/engine/time";
import { FLOOR, L, LANES, LANE_W, R, T, laneMid } from "@/game/tuning";

/** What he does to you, and what goes on in his head in between. What he is made of is in king.ts. */

/** The ones where he comes at you himself. */
const CHARGES: ReadonlySet<Move> = new Set<Move>(["swing", "swings", "skip", "skips", "roll", "slam", "lunge", "lunges", "feint", "saw"]);

const MOVES: Record<Move, (k: King) => Script> = {
  swing: (k) => swing(k, 1),
  swings: (k) => swing(k, 2),
  skip: (k) => skip(k, 2),
  skips: (k) => skip(k, 3),
  roll: (k) => roll(k),
  stakes: (k) => stakes(k, 3),
  slam: (k) => slam(k),
  lunge: (k) => lunge(k, 1),
  lunges: (k) => lunge(k, k.fight < 5 ? 2 : 3),
  organ: (k) => organ(k, 4, 0.78),
  chorale: (k) => organ(k, 3, 0.86),
  toss: (k) => toss(k, 2, 2),
  volley: (k) => volley(k, 3),
  feint: (k) => feint(k),
  halo: (k) => halo(k),
  saw: (k) => saw(k),
  hypercube: (k) => attempt(k),
};

/** What he does with himself, from when he is let go until he is stopped. */
export function* brain(k: King, first: boolean): Script {
  const { moves, fury, meek } = FIGHTS[k.fight];
  // The first time you ever meet him he gives you a moment to look around.
  yield* rest(k, first ? (k.fight ? 0.8 : 2.4) : 0.35);
  for (;;) {
    if (k.g.shield.lesson) {
      yield* rest(k, 0.3);
      continue;
    }
    if (meek && k.g.shield.exposed) {
      if (!k.fight) k.slump();
      yield* rest(k, 1.4);
      continue;
    }
    // He opens each act with what is new about it, then never repeats himself.
    let pick = moves[0];
    if (!first) {
      const others = (k.g.duel.bloodied ? [...moves, ...fury] : moves).filter((n) => n !== k.last);
      pick = others[Math.floor(k.g.dice.roll() * others.length)] ?? pick;
    }
    if (k.g.solids.hypercube.due) pick = "hypercube";
    first = false;
    k.last = pick;
    const next = k.manner.flows[pick];
    k.flowing = next !== undefined;
    yield* perform(k, pick);
    k.flowing = false;
    if (next) yield* perform(k, next);
    yield* rest(k, k.manner.rest);
  }
}

function* perform(k: King, move: Move): Script {
  // How near he ever got.
  let near = 999;
  const { player: p } = k.g;
  for (const s = MOVES[move](k); !s.next().done; ) {
    near = Math.min(near, Math.hypot(p.x - k.x, p.y - k.y));
    yield;
  }
  if (CHARGES.has(move) && near > 270) k.g.speech.mutter("missed");
  k.warning = null;
  k.settle();
}

/** Drift somewhere the player can get at him. This is their turn. */
export function* rest(k: King, s: number): Script {
  const spots = k.haunts;
  const p = k.g.player;
  // With nothing between him and you he would rather not stand about.
  if (k.g.shield.exposed) s *= 0.75;
  const open = spots.filter(([x]) => Math.abs(x - k.tx) > 60 && Math.abs(x - p.x) > 110);
  const [x, y] = open.length ? open[Math.floor(k.g.dice.roll() * open.length)] : (spots[1] ?? spots[0]);
  k.tx = x;
  k.ty = y;
  k.clear = s / k.tempo;
  yield* wait(s / k.tempo);
}

/** Show them. `ways` is asked again until it is fixed, `lock` of the way through; and he leans into it throughout. */
export function* warn(k: King, s: number, ways: () => readonly Way[], lean?: (t: number) => void, lock = 0.62): Script {
  const span = s / k.tempo;
  audio.king.warn(k.phase);
  let now = ways();
  for (let t = 0; t < span; t += DT) {
    const u = t / span;
    const locked = u >= lock;
    if (locked && !k.warning?.locked && t > 0) {
      audio.king.lock();
      // A last little gathering-in.
      k.sv -= 1.6;
      for (const l of k.limbs) l.v -= 4;
    }
    if (!locked) now = ways();
    lean?.(u);
    fidget(k, u, locked);
    k.warning = { ways: now, t: u, locked };
    yield;
  }
  k.warning = null;
}

/** Off, along whatever that was. */
export function launch(k: King, a: number): void {
  const { fx, wind } = k.g;
  const { theme } = k.g.backdrop;
  k.steer = null;
  wind.push(k.x, k.y, Math.cos(a) * 1100, Math.sin(a) * 1100, 300);
  // Everything that isn't stuck down is left behind for a moment.
  k.limbs.forEach((l, i) => {
    const across = Math.sin(k.angle(i) - a);
    l.bv += across * 9;
    l.v -= Math.cos(k.angle(i) - a) * 3;
  });
  const [x, y] = [k.x - Math.cos(a) * k.r * 0.6, k.y - Math.sin(a) * k.r * 0.6];
  fx.burst(x, y, 9, theme.text, 420, a + Math.PI, 0.8);
  fx.ring(k.x, k.y, k.r * 0.7, k.r * 1.7, RED, 7, 0.26);
}

/** Be there by the end of k tick. */
export function carry(k: King, x: number, y: number): void {
  k.vx = (x - k.x) / DT;
  k.vy = (y - k.y) / DT;
}

/** Go and stand somewhere, and take no longer about it than k. */
export function* to(k: King, x: number, y: number, s: number): Script {
  k.free = true;
  k.tx = x;
  k.ty = y;
  for (let t = 0; t < s / k.tempo && Math.hypot(k.x - x, k.y - y) > 26; t += DT) yield;
}

/** How high up his middle is when he is sitting on whatever is at k x. Spikes don't bother him. */
export function seat(k: King, x: number): number {
  return (k.g.arena.groundAt(x) ?? FLOOR + 26) - k.r * 0.72;
}

/** He has hit something. Everybody notices. */
export function land(k: King, hard: number): void {
  const { g } = k;
  k.axis = Math.PI / 2;
  k.st = -0.46 * hard;
  for (const l of k.limbs) {
    l.v += 8 * hard;
    l.bv += (Math.random() - 0.5) * 14 * hard;
  }
  g.fx.shake(14 * hard, 0, 1);
  // A scrap or two off him, and the air out from under.
  for (const d of [-1, 1]) {
    g.wind.push(k.x + d * 90, k.y, d * 900 * hard, -260 * hard, 300);
    g.fx.scrap(k.x + d * k.r * 0.6, k.y, d > 0 ? -0.7 : -2.4, 520 * hard, 9, k.bit());
  }
  g.instruments.quake(k.x, hard);
  audio.king.slam();
  if (g.arena.groundAt(k.x) !== null) g.dust(k.x, k.y + k.r * 0.72, Math.round(16 * hard));
}

/** The end of any effort: everything flung outward, then caught. */
export function burst(k: King): void {
  k.sv += 4.5;
  k.sTo = k.limbTo = 1;
  for (const l of k.limbs) l.v += 9;
}

export function rim(k: King, a: number): [number, number] {
  return [k.x + Math.cos(a) * k.r * 0.8, k.y + Math.sin(a) * k.r * 0.8];
}

/**
 * He hangs himself from the ceiling and swings across, from one side to the other. The corners are safe, and
 * so is above him, and so for that matter is on top of him.
 */
export function* swing(k: King, times: number): Script {
  const { g } = k;
  const [reach, wide, pivot] = [560, 0.69, 254];
  const on = (a: number): [number, number] => [500 + Math.sin(a) * reach, pivot + Math.cos(a) * reach];
  let from = k.x < 500 ? -wide : wide;
  yield* to(k, ...on(from), 1);
  k.thread = { x: 500, y: T };
  for (let n = 0; n < times; n++) {
    k.free = false;
    const start = from;
    const pts = Array.from({ length: 25 }, (_, i) => on(start * (1 - i / 12)));
    const back = Math.sign(start);
    yield* warn(
      k,
      n ? 0.6 : 1.05,
      () => [{ pts, w: k.r * 1.5 }],
      (t) => {
        // Drawn back a little farther than he need be, like anything on a string.
        const [x, y] = on(start + back * 0.07 * Math.sin(t * Math.PI * 0.5));
        carry(k, k.x + (x - k.x) * 0.2, k.y + (y - k.y) * 0.2);
        k.axis = Math.atan2(pivot - k.y, 500 - k.x);
        k.stTo = 0.16 * t;
        k.spinV = -5 * t * back;
      },
      0.7
    );
    const s = 1.42 / k.tempo;
    k.clear = s;
    launch(k, start < 0 ? 0.9 : Math.PI - 0.9);
    k.stTo = null;
    audio.king.swoop(s);
    for (let t = DT; t < s; t += DT) {
      // A pendulum: slow, quick, slow.
      const a = start * Math.cos((Math.PI * t) / s);
      carry(k, ...on(a));
      k.spinV = -7 * Math.sin((Math.PI * t) / s) * -back;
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

/** He has been watching you. He comes after you the way you go about, a bounce at a time, and the last is a heavy one. */
export function* skip(k: King, times: number, tired = true): Script {
  const { g } = k;
  k.free = true;
  for (let n = 0; n < times; n++) {
    const last = n === times - 1;
    let to = 0;
    let pts: [number, number][] = [];
    const from = [k.x, k.y];
    const plan = () => {
      from[0] = k.x;
      from[1] = k.y;
      to = clamp(g.player.x, L + k.r, R - k.r);
      // Never only up and down.
      if (Math.abs(to - from[0]) < 120)
        to = from[0] + 120 * (from[0] > R - 220 ? -1 : from[0] < L + 220 ? 1 : Math.sign(to - from[0]) || 1);
      const end = seat(k, to);
      const up = Math.max(170, Math.min(from[1] - (T + k.r * 0.8), 300 - Math.max(0, end - from[1]) * 0.4));
      pts = Array.from({ length: 19 }, (_, i) => {
        const u = i / 18;
        return [from[0] + (to - from[0]) * u, from[1] + (end - from[1]) * u - up * 4 * u * (1 - u)];
      });
      return [{ pts, w: k.r * 1.5 }];
    };
    k.free = false;
    yield* warn(
      k,
      n ? 0.5 : 0.85,
      plan,
      (t) => {
        k.vx *= 0.8;
        k.vy *= 0.8;
        // Down, before up.
        k.axis = Math.PI / 2;
        k.stTo = -0.34 * t;
        k.limbTo = 1 - 0.25 * t;
      },
      0.5
    );
    const s = 0.62 / k.tempo;
    launch(k, -Math.PI / 2);
    audio.king.spring();
    k.stTo = null;
    k.st = 0.4;
    k.limbTo = 1.06;
    // Over and over, so as to come down on a flat side.
    const over = k.flat(k.spin + 8 * s * (Math.sign(to - from[0]) || 1));
    for (let t = DT; t < s; t += DT) {
      k.bring(over, s - t);
      const u = (t / s) * 18;
      const i = Math.min(17, Math.floor(u));
      carry(k, pts[i][0] + (pts[i + 1][0] - pts[i][0]) * (u - i), pts[i][1] + (pts[i + 1][1] - pts[i][1]) * (u - i));
      yield;
    }
    carry(k, ...pts[18]);
    yield;
    k.vx = k.vy = 0;
    k.steer = 0;
    k.stTo = 0;
    k.limbTo = 1;
    land(k, last && tired ? 0.9 : 0.6);
    if (last && tired) {
      g.clock.freeze(0.05);
      if (g.arena.groundAt(k.x) !== null) for (const d of [-1, 1]) g.shots.push(wave(k.x + d * k.r * 0.7, d));
      yield* recover(k, "bounced");
    }
  }
}

/** Into the corner, round and round on the spot, and then along the floor to the far wall. He makes a very good wheel. */
export function* roll(k: King): Script {
  const { g } = k;
  const pad = k.r * 0.8;
  const way = k.x < 500 ? 1 : -1;
  const y = FLOOR + 6 - k.r * 0.72;
  yield* to(k, way > 0 ? L + pad : R - pad, y, 1);
  const [a, b] = way > 0 ? [L + pad, R - pad] : [R - pad, L + pad];
  k.free = false;
  let beat = 0;
  yield* warn(
    k,
    0.95,
    () => [
      {
        pts: [
          [a, y],
          [b, y],
        ],
        w: k.r * 1.5,
      },
    ],
    (t) => {
      carry(k, k.x + (a - way * 8 * t - k.x) * 0.25, k.y + (y - k.y) * 0.25);
      k.axis = Math.PI / 2;
      k.stTo = -0.14 * t;
      k.spinV = way * (3 + 19 * t * t);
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
  k.stTo = 0.1;
  k.axis = 0;
  const top = 700 * k.tempo;
  let v = 240;
  for (;;) {
    v = Math.min(top, v + 1500 * DT);
    const x = k.x + way * v * DT;
    if ((b - x) * way <= 0) break;
    // Over the boards, and over the gaps between them.
    carry(k, x, y + (g.arena.groundAt(x) === null ? -14 : Math.abs(Math.sin(x * 0.06)) * -5));
    k.spinV = (way * v) / (k.r * 0.8);
    g.arena.brush(k.x, k.y, k.r + 26, k.vx);
    beat += DT * 13;
    if (beat >= 1) {
      beat = 0;
      audio.king.rumble(1);
      if (g.arena.groundAt(x) !== null) g.fx.burst(x - way * k.r * 0.4, FLOOR, 4, g.backdrop.theme.text, 380, Math.PI / 2 + way * 1.3, 0.5);
    }
    yield;
  }
  k.vx = k.vy = 0;
  k.axis = 0;
  k.st = -0.44;
  k.stTo = 0;
  k.spinV = -way * 5;
  g.fx.shake(12, way, 0);
  g.fx.burst(way > 0 ? R : L, k.y, 11, g.backdrop.theme.slab, 420, way > 0 ? Math.PI : 0, 1);
  g.instruments.quake(k.x, 0.8);
  g.clock.freeze(0.05);
  audio.king.slam();
  yield* recover(k, "rolled");
}

/**
 * What he has been building. He starts up against the wall, and when his teeth can't be told apart he comes down it,
 * over whatever there is to stand on, and up the other side until he bites. Everywhere above him is safe, and
 * he is lowest where there is nothing to stand on. So is on top of him.
 */
export function* saw(k: King): Script {
  const { g } = k;
  const way = g.player.x > 500 ? 1 : -1;
  let pts = cut(k, way);
  yield* to(k, ...pts[0], 0.9);
  k.free = false;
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
      return [{ pts, w: k.r * 1.5 }];
    },
    (t) => {
      const [x, y] = pts[0];
      const shake = Math.sin(k.g.time * 80) * 2.5 * t;
      carry(k, k.x + (x + shake - k.x) * 0.25, k.y + (y - k.y) * 0.25);
      k.axis = Math.PI / 2;
      k.stTo = -0.06 * t;
      k.spinV = way * (3 + 27 * t * t);
      if (t > 0.25) shower(k.x - way * k.r * 0.8, k.y, -Math.PI / 2 + way * 0.35, t);
    },
    0.7
  );
  launch(k, Math.PI / 2);
  k.stTo = 0;
  k.spinV = way * 30;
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
  k.vx = k.vy = 0;
  k.axis = 0;
  k.st = -0.3;
  g.fx.shake(12, way, 0);
  g.fx.burst(way > 0 ? R : L, k.y, 11, g.backdrop.theme.slab, 420, way > 0 ? Math.PI : 0, 1);
  g.instruments.quake(k.x, 0.7);
  g.clock.freeze(0.05);
  audio.king.slam();
  yield* recover(k, "sawed");
}

/** The way he cuts: down one wall, along the top of everything, and some of the way up the other. */
function cut(k: King, way: number): [number, number][] {
  const pad = k.r * 0.8;
  const step = 20;
  const xs = Array.from({ length: Math.floor((R - L - pad * 2) / step) + 1 }, (_, i) => L + pad + i * step);
  // A round thing only fits so far into a corner.
  const clear = xs.map((x) => Math.min(...[-0.5, -0.25, 0, 0.25, 0.5].map((d) => seat(k, x + d * k.r))));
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

/**
 * His points come down through the ceiling, one after another, on a beat. Each shows you where. They stay in
 * the floor for a while, and then they are yours to climb on, or to send back.
 */
export function* stakes(k: King, count: number): Script {
  const { g } = k;
  yield* to(k, 500, 250, 0.6);
  k.sTo = 0.86;
  k.limbTo = 0.7;
  yield* wait(0.25 / k.tempo);
  const lane = clamp(Math.floor((g.player.x - L) / LANE_W), 0, LANES - 1);
  // The first where you are, and then out to either side, never two next to each other.
  const lanes = [0, 2, -2, 4, -4, 6, -6]
    .map((d) => lane + d)
    .filter((i) => i >= 0 && i < LANES)
    .slice(0, count);
  const beat = 0.5 / k.tempo;
  burst(k);
  const mine: Shot[] = [];
  for (const [n, i] of lanes.entries()) {
    const taken = k.limbs.findIndex((l) => !l.away);
    if (taken < 0) break;
    k.limbs[taken].away = true;
    k.limbs[taken].len = 0;
    const q = stake(laneMid(i), 1.1 / k.tempo, taken);
    mine.push(q);
    g.shots.push(q);
    g.fx.streaks.push({ x0: k.x, y0: k.y - k.r * 0.8, x1: laneMid(i), y1: T, life: 1, color: RED });
    k.sv += 1.6;
    if (k.fight < 4) k.vy += 90;
    if (n === 0) audio.king.throwPoint();
    audio.king.warn(i);
    yield* wait(beat);
  }
  // He can't do much without them.
  k.ty = 420;
  k.g.speech.mutter("stuck", 4);
  for (let t = 0; t < 2.6 && mine.some((q) => q.alive); t += DT) yield;
}

/**
 * Rise, hang over the player, fall. He sticks where he lands, which is an invitation. The ground runs away
 * from him on both sides.
 */
export function* slam(k: King): Script {
  const { g } = k;
  const { player } = g;
  k.free = true;
  k.stTo = null;
  k.ty = 210;
  for (let t = 0; t < 0.55 / k.tempo; t += DT) {
    k.tx = clamp(player.x, L + k.r, R - k.r);
    yield;
  }
  k.free = false;
  const x = clamp(player.x, L + k.r, R - k.r);
  const end = seat(k, x);
  yield* warn(
    k,
    0.62,
    () => [
      {
        pts: [
          [x, 180],
          [x, end],
        ],
        w: k.r * 1.5,
      },
    ],
    (t) => {
      k.vx = (x - k.x) * 14;
      // He draws himself up and gathers before he lets go.
      k.vy = (180 - 34 * t - k.y) * 10;
      k.axis = Math.PI / 2;
      k.stTo = -0.24 * t;
      k.limbTo = 1 - 0.3 * t;
    },
    0.7
  );
  launch(k, Math.PI / 2);
  k.vx = 0;
  k.vy = 700;
  k.stTo = 0.42;
  k.limbTo = 1.1;
  audio.king.rush();
  // To begin with he doesn't know which way up he will be. That crooked point does.
  const nose = k.fight ? 0 : Math.PI / 2 - k.angle(k.limbs.length - 1);
  const side = k.flat(k.spin + Math.atan2(Math.sin(nose), Math.cos(nose)));
  while (k.y + k.vy * DT < end) {
    k.bring(side, (end - k.y) / k.vy);
    k.vy = Math.min(2100, k.vy + 9000 * DT);
    yield;
  }
  k.y = end;
  k.vy = 0;
  k.stTo = 0;
  k.limbTo = 1;
  land(k, 1);
  g.clock.freeze(0.06);
  if (g.arena.groundAt(k.x) !== null) for (const d of [-1, 1]) g.shots.push(wave(k.x + d * k.r * 0.7, d));
  k.steer = 0;
  yield* recover(k, "fell");
}

/** Look at the player, settle on the line, go. */
export function* lunge(k: King, times: number): Script {
  const { g } = k;
  for (let n = 0; n < times; n++) {
    k.free = false;
    let a = 0;
    const pad = k.r * 0.75;
    const aim = () => {
      a = Math.atan2(g.player.y - k.y, g.player.x - k.x);
      // As far as the first wall, or as far as he can get.
      const [c, q] = [Math.cos(a), Math.sin(a)];
      const wall = (o: number, d: number, lo: number, hi: number) => (d > 0.001 ? (hi - o) / d : d < -0.001 ? (lo - o) / d : 9999);
      const far = Math.max(60, Math.min(775, wall(k.x, c, L + pad, R - pad), wall(k.y, q, T + pad, FLOOR - pad)));
      return [
        {
          pts: [
            [k.x, k.y],
            [k.x + c * far, k.y + q * far],
          ] as [number, number][],
          w: k.r * 1.5,
        },
      ];
    };
    yield* warn(k, n === 0 ? 0.78 : 0.56, aim, (t) => {
      // Back, back, and flat, like something pulled on a string.
      k.vx = -Math.cos(a) * 120 * t;
      k.vy = -Math.sin(a) * 120 * t;
      k.axis = a;
      k.stTo = -0.26 * t;
      k.limbTo = 1 - 0.25 * t;
    });
    launch(k, a);
    const v = 1250;
    k.vx = Math.cos(a) * v;
    k.vy = Math.sin(a) * v;
    k.stTo = null;
    k.st = 0.3;
    k.limbTo = 1.08;
    k.spinV = 14 * (Math.cos(a) < 0 ? -1 : 1);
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
        k.axis = ny > FLOOR - pad || ny < T + pad ? Math.PI / 2 : 0;
        k.st = -0.42;
        audio.king.slam();
        wall = true;
        break;
      }
      yield;
    }
    // He used to bounce.
    const back = k.fight < 4 ? -0.16 : 0;
    k.vx *= back;
    k.vy *= back;
    k.stTo = 0;
    k.spinV *= -back * 0.6;
    if (n < times - 1) yield* wait(0.24 / k.tempo);
    else {
      k.vx = k.vy = 0;
      yield* recover(k, wall ? "struck" : "stopped");
    }
  }
}

/**
 * His chords, spelled as lanes: three of the eight notes you are playing, always. What you dodge is
 * what you hear. No two neighbours share a note, so a lane that has just sounded is always the next
 * safe place to stand.
 */
const TRIADS = [
  [0, 2, 4],
  [3, 5, 7],
  [1, 4, 6],
  [0, 3, 5],
  [2, 4, 6],
  [1, 3, 5],
] as const;

/** He goes to the loft and plays: triads, one on each beat, each heard as it is seen. */
export function* organ(k: King, chords: number, beat: number): Script {
  k.tx = 500;
  k.ty = 200;
  yield* wait(0.45 / k.tempo);
  const from = Math.floor(k.g.dice.roll() * TRIADS.length);
  const step = beat / k.tempo;
  const flair = FLAIR[k.fight];
  for (let i = 0; i < chords; i++) {
    const lanes = TRIADS[(from + i) % TRIADS.length];
    for (const lane of lanes) k.pipes.push({ lane, t: 0, warn: step, fire: 0.3 });
    audio.king.warn(lanes[0]);
    // He conducts: up on the breath, down on the beat, leaning toward the chord.
    k.sTo = 1 - 0.12 * flair;
    k.limbTo = 1 - 0.28 * flair;
    k.ty = 200 - 32 * flair;
    k.tx = 500 + (laneMid(lanes[1]) - 500) * 0.16 * flair;
    if (flair > 1) yield* hunt(k, lanes, step);
    else {
      k.look = { ...k.manner.plan, at: [(laneMid(lanes[1]) - k.x) / 500, 0.8] };
      yield* wait(step);
    }
    burst(k);
    k.vy = 420 * flair;
    k.ty = 200;
    k.axis = Math.PI / 2;
    k.st = -0.2 * flair;
    // Was that him?
    if (flair > 1) k.awe = i ? 0.1 : 0.3;
    k.g.fx.shake(6, 0, 1);
    for (const lane of lanes) k.g.instruments.quake(laneMid(lane), 0.4);
    audio.king.fireLanes(lanes);
    yield* wait(0.12);
  }
  k.look = null;
  if (flair > 1) k.gloat = 0.7;
  yield* wait(0.3);
}

/** How much of a performance he makes of it, fight by fight. */
const FLAIR = [1, 1.7, 1, 0.8, 0.15, 0.15];

/** Which one was it? He goes along the keys with his eye, and his whole body after it, and finds each just in time. */
function* hunt(k: King, lanes: readonly number[], s: number): Script {
  for (let t = 0; t < s; t += DT) {
    const i = Math.min(2, Math.floor((t / s) * 3));
    const x = laneMid(lanes[[2, 0, 1][i]]);
    k.look = { lid: 0.24, pupil: 0.8, at: [(x - k.x) / 300, 0.9] };
    k.tx = 500 + (x - 500) * 0.22;
    k.spinV += Math.sign(x - k.x) * 9 * DT;
    yield;
  }
}

/** A bounce, to get above you, and before you have had time to be pleased about that, straight at you. */
export function* feint(k: King): Script {
  // He looks where he isn't going. The amber doesn't lie; it is the first time that he has.
  k.look = { lid: 0.3, pupil: 0.9, at: [Math.sign(k.x - k.g.player.x) || 1, -0.3] };
  yield* skip(k, 1, false);
  k.look = null;
  k.pupil = 0.5;
  k.spinV = 1;
  yield* wait(0.08 / k.tempo);
  yield* lunge(k, 1);
}

/** The limb that points nearest k way and is still attached. Never the first he made: he wouldn't throw that. */
export function limbAt(k: King, a: number, taken: ReadonlySet<number>): number {
  let best = -1;
  let near = 9;
  k.limbs.forEach((l, i) => {
    const d = Math.abs(Math.atan2(Math.sin(k.angle(i) - a), Math.cos(k.angle(i) - a)));
    // Never the crooked one. He couldn't say why.
    if (!l.away && !taken.has(i) && i < k.limbs.length - 1 && d < near) [near, best] = [d, i];
  });
  return best;
}

/** How far a point goes before it turns round. */
export function throwing(k: King, a: number, far = k.r + 415): Way {
  return {
    pts: [
      [k.x + Math.cos(a) * k.r, k.y + Math.sin(a) * k.r],
      [k.x + Math.cos(a) * far, k.y + Math.sin(a) * far],
    ],
    w: 46,
  };
}

/** One at a time, each at you, on the beat. Anyone who can count can send them all back. */
export function* volley(k: King, count: number): Script {
  const { g } = k;
  const mine: Shot[] = [];
  for (let n = 0; n < count; n++) {
    let a = 0;
    let far = 0;
    yield* warn(
      k,
      n ? 0.7 : 0.9,
      () => {
        a = Math.atan2(g.player.y - k.y, g.player.x - k.x);
        // Just past you, wherever you are.
        far = clamp(Math.hypot(g.player.y - k.y, g.player.x - k.x) + 60, 330, 720);
        return [throwing(k, a, far)];
      },
      (t) => {
        k.axis = a;
        k.stTo = -0.2 * t;
      },
      0.55
    );
    const i = limbAt(k, a, new Set());
    if (i < 0) break;
    k.limbs[i].away = true;
    k.limbs[i].len = 0;
    const q = point(...rim(k, a), a, (far - k.r * 0.8) * 3.05, i, "out");
    mine.push(q);
    g.shots.push(q);
    k.stTo = null;
    k.st = 0.26;
    k.sv += 3;
    k.vx -= Math.cos(a) * 220;
    k.vy -= Math.sin(a) * 220;
    audio.king.throwPoint();
    yield* wait(0.1 / k.tempo);
  }
  for (let t = 0; t < 1.6 && mine.some((q) => q.alive); t += DT) yield;
}

/** He throws parts of himself. They come back, and so can you make them. */
export function* toss(k: King, count: number, rounds: number): Script {
  const { g } = k;
  for (let n = 0; n < rounds; n++) {
    const angles = new Array<number>(count).fill(0);
    const spin = k.spinV;
    yield* warn(
      k,
      n === 0 ? 0.8 : 0.6,
      () => {
        const a = Math.atan2(g.player.y - k.y, g.player.x - k.x);
        for (let i = 0; i < count; i++) angles[i] = a + (i - (count - 1) / 2) * 0.6;
        return angles.map((b) => throwing(k, b));
      },
      (t) => {
        k.axis = (angles[0] + angles[count - 1]) / 2;
        k.stTo = -0.2 * t;
        k.spinV = -3 * t * Math.sign(spin);
      }
    );
    const taken = new Set<number>();
    const flung: Shot[] = [];
    for (const a of angles) {
      const i = limbAt(k, a, taken);
      if (i < 0) continue;
      taken.add(i);
      k.limbs[i].away = true;
      k.limbs[i].len = 0;
      flung.push(point(...rim(k, a), a, 1250, i, "out"));
    }
    g.shots.push(...flung);
    k.stTo = null;
    k.st = 0.28;
    k.spinV = 9 * Math.sign(spin);
    k.sv += 3;
    audio.king.throwPoint();
    const meant = k.fight > 1;
    if (!meant) k.awe = 0.45;
    let called = false;
    for (let t = 0; t < 3 && flung.some((s) => s.alive); t += DT) {
      k.spinV += (0.35 * Math.sign(spin) - k.spinV) * 3 * DT;
      if (!called && flung.some((s) => s.mode === "home")) {
        called = true;
        // He sends for them; or he sees that they are on their way, and he meant that all along.
        if (meant) k.sv -= 3;
        else k.gloat = 0.7;
      }
      yield;
    }
    k.spinV = spin;
    yield* wait(0.18 / k.tempo);
  }
}

/** Half of him steps off and circles. The ring breathes: in is a wall, out is a door. */
export function* halo(k: King): Script {
  const { g } = k;
  k.tx = 500;
  k.ty = 470;
  k.limbTo = 0.7;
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
  yield* warn(k, 1, round, undefined, 0.75);
  const way = k.spinV < 0 ? -1 : 1;
  const mine: Shot[] = [];
  burst(k);
  for (let i = 0; i < 10; i += 2) {
    const a = k.angle(i);
    k.limbs[i].away = true;
    k.limbs[i].len = 0;
    const s = point(...rim(k, a), a, 0, i, "orbit");
    mine.push(s);
    g.shots.push(s);
  }
  audio.king.throwPoint();
  const base = k.angle(0);
  const span = 4.6;
  for (let t = 0; t < span; t += DT) {
    const u = t * k.tempo;
    const open = Math.min(1, t / 0.4) * (0.5 - 0.5 * Math.cos(u * 2.2));
    const reach = k.r * 0.9 + 26 + open * 158;
    k.tx += clamp(g.player.x - k.tx, -45, 45) * DT;
    k.ty += clamp(Math.min(600, g.player.y) - k.ty, -30, 30) * DT;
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
  for (let t = 0; t < 1.5 && mine.some((s) => s.alive); t += DT) yield;
}
