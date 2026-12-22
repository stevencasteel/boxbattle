import type { Game } from "./game";
import { audio } from "./audio";
import { FLOOR, L, LANES, R, SPIKE_Y, T, laneMid, pipeTop } from "./tuning";
import { clampX } from "./arena";

// --- shots ------------------------------------------------------------------------------------------------

/**
 * orb:   flies straight.
 * wave:  runs along the ground from a slam, and ends where the ground does.
 * point: one of the king's own points. It goes out, it comes home, and it can be sent home early.
 */
export interface Shot {
  kind: "orb" | "wave" | "point";
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  r: number;
  a: number;
  age: number;
  alive: boolean;
  /** Which of his points this is. */
  index: number;
  mode: "out" | "orbit" | "home" | "struck";
}

const shot = (kind: Shot["kind"], x: number, y: number, a: number, v: number, r: number): Shot => ({
  kind,
  x,
  y,
  px: x,
  py: y,
  vx: Math.cos(a) * v,
  vy: Math.sin(a) * v,
  r,
  a,
  age: 0,
  alive: true,
  index: -1,
  mode: "out",
});

export const orb = (x: number, y: number, a: number, v: number): Shot => shot("orb", x, y, a, v, 10);
export const wave = (x: number, dir: number): Shot => shot("wave", x, FLOOR - 15, dir > 0 ? 0 : Math.PI, 430, 15);
export const point = (x: number, y: number, a: number, v: number, index: number, mode: Shot["mode"]): Shot => ({ ...shot("point", x, y, a, v, 21), index, mode });

export function stepShot(g: Game, s: Shot, dt: number): void {
  s.age += dt;
  if (s.mode === "orbit") {
    // The king carries these himself; see King.halo.
    s.a += 5 * dt;
    return;
  }
  s.px = s.x;
  s.py = s.y;
  if (s.kind === "point") return stepPoint(g, s, dt);
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  if (s.kind === "wave") {
    if (g.arena.groundAt(s.x) === null) s.alive = false;
    else s.y = FLOOR - s.r;
  }
  if (s.x < L + s.r || s.x > R - s.r || s.y < T + s.r || s.y > SPIKE_Y) {
    s.alive = false;
    if (s.kind === "orb") g.fx.burst(s.x, s.y, 3, g.red, 160);
  } else if (s.kind === "orb" && s.vy > 0) {
    const top = g.arena.groundAt(s.x);
    if (top !== null && s.y + s.r > top) {
      s.alive = false;
      g.fx.burst(s.x, top, 3, g.red, 160);
    }
  }
}

function stepPoint(g: Game, s: Shot, dt: number): void {
  const k = g.king;
  const dx = k.x - s.x;
  const dy = k.y - s.y;
  const d = Math.hypot(dx, dy) || 1;
  if (s.mode === "out") {
    // Thrown hard, slowing, hanging for a moment at the far end of its arc.
    const drag = Math.exp(-2.9 * dt);
    s.vx *= drag;
    s.vy *= drag;
    if (s.age > 1.05) s.mode = "home";
    if (s.x < L + s.r || s.x > R - s.r) s.vx *= -0.6;
    if (s.y < T + s.r || s.y > FLOOR + 20) s.vy *= -0.6;
  } else {
    const v = s.mode === "struck" ? 1350 : 620;
    const grip = s.mode === "struck" ? 14 : 4;
    s.vx += ((dx / d) * v - s.vx) * Math.min(1, grip * dt);
    s.vy += ((dy / d) * v - s.vy) * Math.min(1, grip * dt);
    if (d < k.r * 0.75) {
      s.alive = false;
      k.regain(s.index, s.mode === "struck");
      if (s.mode === "struck") g.returned(s);
    }
  }
  s.x = clampX(s.x + s.vx * dt, s.r);
  s.y = Math.max(T + s.r, s.y + s.vy * dt);
  s.a += (s.mode === "struck" ? 30 : 15) * dt;
}

// --- the court ----------------------------------------------------------------------------------------------

/**
 * Five performers, each asking something different of someone who won't come down.
 *
 * mote (3 sides)    swims after you in pulses. The stepping stone that comes to you.
 * shell (half a circle)  hard on top. Strike it and it tips over: soft, harmless, and worth another note.
 * plumb (3, long)   sleeps on a thread over the best place to stand. Don't stand there.
 * spitter (6)       keeps its distance, breathes in, spits.
 * twins (3 and 3)   turn about each other on a wire. Break either one and the wire goes.
 */
export type Kind = "mote" | "shell" | "plumb" | "spitter" | "twins";

export interface Foe {
  kind: Kind;
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  hp: number;
  r: number;
  /** Facing, or for twins the turn of the wire. */
  a: number;
  pa: number;
  age: number;
  flash: number;
  alive: boolean;
  lane: number;
  homeX: number;
  homeY: number;
  /** What it is doing, and for how long it has been. */
  mode: number;
  t: number;
  /** Squash (positive is flat and wide), on a spring. */
  sq: number;
  sqV: number;
  /** Shell: 0 upright, 1 belly up. */
  flip: number;
  way: number;
}

/** Everyone but the plumbs comes out of an organ pipe: it glows, coughs, and there they are. */
export const BIRTH = 0.85;
const POP = 0.45;
const ARM = 74;

const RADIUS: Record<Kind, number> = { mote: 22, shell: 30, plumb: 23, spitter: 26, twins: 19 };

type Call = readonly [Kind, number];

/** What each phase sends, in order, and then round again from `from`. */
export const COURT: readonly { fixtures: readonly Call[]; waves: readonly (readonly Call[])[]; from: number }[] = [
  {
    fixtures: [],
    waves: [[["mote", 3]], [["mote", 5], ["mote", 1]], [["shell", 3]], [["shell", 5], ["mote", 2]]],
    from: 1,
  },
  {
    fixtures: [["plumb", 2], ["plumb", 5]],
    waves: [[["mote", 3]], [["shell", 4], ["mote", 1]], [["spitter", 6], ["mote", 3]], [["shell", 2], ["shell", 5]]],
    from: 1,
  },
  {
    fixtures: [["plumb", 0], ["plumb", 7]],
    waves: [[["mote", 2], ["mote", 5]], [["twins", 4]], [["spitter", 6], ["mote", 2]], [["twins", 2], ["mote", 6]]],
    from: 0,
  },
];

export function summon(g: Game, [kind, wanted]: Call): void {
  // Never out of a pipe the player is standing in front of.
  let lane = wanted;
  if (kind !== "plumb" && Math.abs(laneMid(lane) - g.player.x) < 130 && Math.abs(pipeTop(lane) - g.player.y) < 200) lane = LANES - 1 - lane;
  const x = laneMid(lane);
  const hang = kind === "plumb";
  const y = hang ? T - 30 : pipeTop(lane) + 20;
  g.foes.push({
    kind,
    x,
    y,
    px: x,
    py: y,
    vx: 0,
    vy: 0,
    hp: kind === "spitter" ? 3 : 1,
    r: RADIUS[kind],
    a: kind === "mote" ? -Math.PI / 2 : 0,
    pa: 0,
    age: hang ? BIRTH : 0,
    flash: 0,
    alive: true,
    lane,
    homeX: x,
    homeY: hang ? 168 : Math.max(170, Math.min(430, pipeTop(lane) - 130)),
    mode: 0,
    t: 0,
    sq: 0,
    sqV: 0,
    flip: 0,
    way: lane < LANES / 2 ? 1 : -1,
  });
}

/** The two ends of a wire. */
export const ends = (f: Foe, a = f.a): [number, number][] => [
  [f.x + Math.cos(a) * ARM, f.y + Math.sin(a) * ARM],
  [f.x - Math.cos(a) * ARM, f.y - Math.sin(a) * ARM],
];

/** Every circle of it that can be struck. */
export const bodies = (f: Foe): [number, number][] => (f.kind === "twins" ? ends(f) : [[f.x, f.y]]);

/** Whether touching this point would hurt. */
export function stings(f: Foe, x: number, y: number, pad: number): boolean {
  if (f.age < BIRTH || (f.kind === "shell" && f.mode === 1)) return false;
  if (bodies(f).some(([bx, by]) => Math.hypot(bx - x, by - y) < f.r * 0.72 + pad)) return true;
  if (f.kind !== "twins") return false;
  const [[ax, ay], [bx, by]] = ends(f);
  const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / (4 * ARM * ARM)));
  return Math.hypot(ax + (bx - ax) * t - x, ay + (by - ay) * t - y) < pad * 0.7;
}

export function stepFoe(g: Game, f: Foe, dt: number): void {
  f.px = f.x;
  f.py = f.y;
  f.pa = f.a;
  f.flash = Math.max(0, f.flash - dt);
  f.sqV += (-300 * f.sq - 13 * f.sqV) * dt;
  f.sq += f.sqV * dt;
  const newborn = f.age < BIRTH;
  f.age += dt;
  if (newborn) {
    if (f.age >= BIRTH) {
      f.vy = -Math.sqrt(Math.max(90, f.y - f.homeY) * 2 * 1500);
      f.sq = -0.5;
      g.jolt[f.lane] = 34;
      g.fx.burst(f.x, f.y, 6, g.red, 240, -Math.PI / 2, 0.6);
      audio.pop();
    }
    return;
  }
  f.t += dt;
  if (f.kind !== "plumb" && f.age < BIRTH + POP) {
    f.vy += 1500 * dt;
    f.y += f.vy * dt;
    if (f.vy > 0) f.age = BIRTH + POP;
    return;
  }
  MINDS[f.kind](g, f, dt);
}

const MINDS: Record<Kind, (g: Game, f: Foe, dt: number) => void> = {
  /** Swims like a jellyfish: gather, shove, glide. The gather is your warning. */
  mote(g, f, dt) {
    const p = g.player;
    const beat = 1.15;
    const t = f.t % beat;
    const want = Math.atan2(p.y - f.y, p.x - f.x);
    if (t < 0.3) {
      f.a += Math.atan2(Math.sin(want - f.a), Math.cos(want - f.a)) * Math.min(1, 9 * dt);
      f.sqV += 26 * dt;
      f.mode = 1;
    } else if (f.mode === 1) {
      f.mode = 0;
      f.vx += Math.cos(f.a) * 330;
      f.vy += Math.sin(f.a) * 330;
      f.sqV = -9;
    }
    const drag = Math.exp(-2.4 * dt);
    f.vx *= drag;
    f.vy = f.vy * drag + 22 * dt;
    for (const o of g.foes) {
      const d = Math.hypot(f.x - o.x, f.y - o.y);
      if (o !== f && d < 80 && d > 0) {
        f.vx += ((f.x - o.x) / d) * 260 * dt;
        f.vy += ((f.y - o.y) / d) * 260 * dt;
      }
    }
    drift(f, dt);
  },

  /** Paces back and forth, unbothered. On its back it spins down slowly and hates it. */
  shell(g, f, dt) {
    if (f.mode === 1) {
      f.flip += (1 - f.flip) * Math.min(1, 14 * dt);
      f.vx *= Math.exp(-2.5 * dt);
      f.vy += (34 - f.vy) * 3 * dt;
      f.a = Math.sin(f.t * 13) * 0.16 * Math.max(0, 1 - f.t / 3);
      if (f.t > 3.2) {
        f.mode = 0;
        f.t = 0;
        f.sqV = 6;
      }
    } else {
      f.flip += (0 - f.flip) * Math.min(1, 12 * dt);
      if (f.x < L + 90) f.way = 1;
      if (f.x > R - 90) f.way = -1;
      f.vx += (f.way * 92 - f.vx) * 2.2 * dt;
      f.vy += ((f.homeY + 150 + Math.sin(f.t * 1.7) * 26 - f.y) * 5 - f.vy * 3) * dt;
      f.a += (f.vx * 0.0016 - f.a) * 5 * dt;
    }
    drift(f, dt);
    if (g.arena.groundAt(f.x) === null && f.y > FLOOR - 70) f.vy = -120;
  },

  /** Asleep until you are underneath. Opens an eye, shrugs upward, and falls. */
  plumb(g, f, dt) {
    const p = g.player;
    const go = (m: number) => {
      f.mode = m;
      f.t = 0;
    };
    if (f.mode === 0) {
      f.y += (f.homeY - f.y) * Math.min(1, 3.2 * dt);
      f.vy = 0;
      // One thing at a time: never while the pipes are sounding, or he is on his way down.
      const live = g.scene === "fight" && f.t > 1.2 && !p.dead && !g.king.pipes.length && !g.king.warning;
      if (live && Math.abs(p.x - f.x) < 52 && p.y > f.y + 60) {
        go(1);
        f.sqV = 5;
        audio.creak();
      }
    } else if (f.mode === 1) {
      f.y += (f.homeY - 20 - f.y) * Math.min(1, 9 * dt);
      if (f.t > 0.42) {
        go(2);
        f.vy = 240;
        f.sq = -0.35;
      }
    } else if (f.mode === 2) {
      f.vy = Math.min(1500, f.vy + 5200 * dt);
      f.y += f.vy * dt;
      const stop = (g.arena.groundAt(f.x) ?? SPIKE_Y + 6) - f.r;
      if (f.y >= stop) {
        f.y = stop;
        f.sqV = 11;
        go(3);
        g.fx.shake(6, 0, 1);
        g.dust(f.x, stop + f.r, 6);
        audio.thud();
      }
    } else if (f.mode === 3) {
      if (f.t > 0.7) go(4);
    } else {
      f.y -= 260 * dt;
      if (f.y <= f.homeY) go(0);
    }
  },

  spitter(g, f, dt) {
    const p = g.player;
    const hx = f.homeX + Math.sin(f.age * 0.9) * 46;
    const hy = f.homeY + Math.cos(f.age * 1.3) * 24;
    f.vx += ((hx - f.x) * 4 - f.vx * 3) * dt;
    f.vy += ((hy - f.y) * 4 - f.vy * 3) * dt;
    const breath = spitWarning(f);
    if (breath < 0.75) f.a = Math.atan2(p.y - f.y, p.x - f.x);
    if (breath > 0) f.sq = breath * 0.1 * Math.sin(f.t * 40);
    if (f.t > 2.9) {
      f.t = 0;
      g.shots.push(orb(f.x + Math.cos(f.a) * f.r, f.y + Math.sin(f.a) * f.r, f.a, 320));
      f.vx -= Math.cos(f.a) * 260;
      f.vy -= Math.sin(f.a) * 260;
      f.sqV = 10;
      audio.spit();
    }
    drift(f, dt);
  },

  /** A slow turning gate that comes to where you are. */
  twins(g, f, dt) {
    const p = g.player;
    f.a += f.way * 1.5 * dt;
    f.vx += (Math.sign(p.x - f.x) * 46 - f.vx) * 0.9 * dt;
    f.vy += (Math.sign(p.y - f.y) * 34 - f.vy) * 0.9 * dt;
    drift(f, dt, ARM + 20);
  },
};

function drift(f: Foe, dt: number, pad = f.r): void {
  f.x = clampX(f.x + f.vx * dt, pad);
  f.y = Math.max(T + pad, Math.min(FLOOR - 34, f.y + f.vy * dt));
}

/** How far into its breath a spitter is, 0 to 1. */
export const spitWarning = (f: Foe): number => (f.kind === "spitter" && f.age > BIRTH + POP ? Math.max(0, (f.t - 2.2) / 0.7) : 0);
