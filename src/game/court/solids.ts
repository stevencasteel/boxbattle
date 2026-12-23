import { TAU, clamp } from "@/engine/math";
import { slab, type Slab } from "@/game/world/arena";
import { audio } from "@/audio/audio";
import type { Game } from "@/game/game";
import { Hypercube } from "./hypercube";
import { NETS, type SolidKind } from "./nets";
import { BONE, RED } from "@/game/palette";
import type { Box, Dir } from "@/game/player/player";
import { LANES, laneMid } from "@/game/tuning";

/**
 * What he folds, late on. He has got past animals: these have nobody in them. Each is flicked out flat, on a thread
 * of his, and lies there for a moment being creased, which is all the warning anybody should need; then it shuts.
 *
 * cube     goes over and over, a face at a time, on the beat. Struck, it falls open, and is somewhere to stand.
 * pyramid  stands there with its point up, and then goes where it is pointing. Struck, its sides slap down and throw you.
 * gem      spins on one corner, and wanders. Struck, it comes undone in a long strip and is gone.
 *
 * The top of a cube or a gem never hurt anybody. What it stands on is drawn in amber before it goes anywhere.
 */
type Mode = "flicked" | "flat" | "folding" | "resting" | "telling" | "moving" | "falling open" | "open" | "undone" | "leaving";
type At = [number, number];

export interface Solid {
  kind: SolidKind;
  /** The middle of what it is standing on. */
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  mode: Mode;
  t: number;
  /** How far each crease has turned, and had when it began to. */
  bends: number[];
  from: number[];
  /** Head over heels, round and round, and over on its side. */
  tip: number;
  spin: number;
  roll: number;
  pRoll: number;
  way: 1 | -1;
  /** All of where it is about to go, and how near it is to going: 0 to 1. */
  path: At[];
  tell: number;
  /** How much of his dark has gone out of it. */
  calm: number;
  /** Squash (positive is flat and wide), on a spring. */
  sq: number;
  sqV: number;
  flash: number;
  /** Journeys it has made; and for a cube, how many times it has still to go over in this one, and when. */
  trips: number;
  steps: number;
  wait: number;
  fromX: number;
  fromY: number;
  /** What there is to stand on, once it is open. */
  slab: Slab | null;
  alive: boolean;
}

/** Where a fight has room for them: between here and there, on a thread at this height. */
export interface Track {
  x0: number;
  x1: number;
  y: number;
}

/** Seconds of each part of it. */
const LASTS = {
  flick: 0.95,
  flat: 0.45,
  rest: 0.8,
  tell: 1.2,
  over: 0.36,
  leap: 1.1,
  glide: 1,
  fallOpen: 0.3,
  open: 4.8,
  tremble: 0.8,
} as const;
/** How many journeys before it is put away. */
const TRIPS: Record<SolidKind, number> = { cube: 5, pyramid: 3, gem: 3 };
/** How high a pyramid goes. */
const LEAP = 215;
/** How big each is to the touch. */
const RADIUS: Record<SolidKind, number> = { cube: 33, pyramid: 34, gem: 36 };
const SHUT: ReadonlySet<Mode> = new Set<Mode>(["resting", "telling", "moving"]);
const PAPER: ReadonlySet<Mode> = new Set<Mode>(["flat", "folding"]);

const smooth = (u: number): number => u * u * (3 - 2 * u);

/** Going over on an edge moves the middle of it along: so far, for something this big. */
export const along = (roll: number, half: number): number => Math.sign(roll) * half * (1 - Math.cos(roll) + Math.sin(Math.abs(roll)));

/** The middle of it, and how far that is from its sides. */
export function body(s: Solid): { x: number; y: number; r: number } {
  const { side, tall } = NETS[s.kind];
  const r = RADIUS[s.kind];
  if (s.kind === "cube" && !PAPER.has(s.mode))
    return { x: s.x + along(s.roll, side / 2), y: s.y - (side / 2) * (Math.cos(s.roll) + Math.abs(Math.sin(s.roll))), r };
  return { x: s.x, y: s.y - (PAPER.has(s.mode) ? 12 : s.kind === "pyramid" ? tall * 0.36 : tall / 2), r };
}

export class Solids {
  all: Solid[] = [];
  readonly grand: Hypercube;

  constructor(private readonly g: Game) {
    this.grand = new Hypercube(g);
  }

  /** Is there anything of his about? */
  get busy(): boolean {
    return this.all.length > 0 || this.grand.on;
  }

  flick(kind: SolidKind, wanted: number, track: Track): void {
    const { king, player: p } = this.g;
    const lane = Math.abs(laneMid(wanted) - p.x) < 170 ? LANES - 1 - wanted : wanted;
    const left = laneMid(lane) < (track.x0 + track.x1) / 2;
    const half = NETS[kind].side / 2;
    const x =
      kind === "cube" ? (left ? track.x0 + half : track.x1 - half) : Math.max(track.x0 + half, Math.min(track.x1 - half, laneMid(lane)));
    const shut = new Array<number>(NETS[kind].leaves.length - 1).fill(Math.PI);
    this.all.push({
      kind,
      x: king.x,
      y: king.y,
      px: king.x,
      py: king.y,
      vx: 0,
      vy: 0,
      mode: "flicked",
      t: 0,
      bends: shut,
      from: [...shut],
      tip: 0,
      spin: kind === "cube" && !left ? Math.PI : 0,
      roll: 0,
      pRoll: 0,
      way: left ? 1 : -1,
      path: [[x, track.y]],
      tell: 0,
      calm: 0,
      sq: 0,
      sqV: 0,
      flash: 0,
      trips: 0,
      steps: 0,
      wait: 0,
      fromX: king.x,
      fromY: king.y,
      slab: null,
      alive: true,
    });
    this.track = track;
    king.sv += 1.8;
    audio.paper.fold(king.x);
  }
  track: Track = { x0: 0, x1: 0, y: 0 };

  update(dt: number): void {
    for (const s of this.all) this.step(s, dt);
    this.all = this.all.filter((s) => s.alive);
    this.grand.update(dt);
  }

  private step(s: Solid, dt: number): void {
    s.px = s.x;
    s.py = s.y;
    s.pRoll = s.roll;
    s.t += dt;
    s.flash = Math.max(0, s.flash - dt);
    s.sqV += (-340 * s.sq - 15 * s.sqV) * dt;
    s.sq += s.sqV * dt;
    DOES[s.mode](this.g, s, dt, this.track);
    if (s.slab) this.carry(s);
  }

  private carry(s: Solid): void {
    s.slab!.y = s.slab!.ty = s.y;
  }

  /** Is any of it biting this box? From where, if so. Nobody is hurt by coming down on a clean top. */
  touch(b: Box): { x: number; y: number } | null {
    const { player: p } = this.g;
    for (const s of this.all) {
      if (!SHUT.has(s.mode)) continue;
      const { x, y, r } = body(s);
      if (s.kind !== "pyramid" && p.vy > 0 && p.y < y - r * 0.6) continue;
      if (meets(b, x, y, r * 0.72)) return { x, y };
    }
    return null;
  }

  anythingIn(b: Box): boolean {
    return this.all.some((s) => strikable(s, b));
  }

  /** The blade has met one of them: where, and how much of a bounce there was in it. */
  strike(b: Box, dir: Dir): { x: number; y: number; give: number } | null {
    const s = this.all.find((q) => strikable(q, b));
    if (!s) return null;
    const { x, y } = body(s);
    this.undo(s, dir);
    return { x, y, give: s.kind === "pyramid" && dir === "down" ? 1.3 : 1 };
  }

  private undo(s: Solid, dir: Dir): void {
    const { fx, player: p, theme } = this.g;
    const { x, y } = body(s);
    s.flash = 0.08;
    s.tell = 0;
    fx.burst(x, y, 7, RED, 400, dir === "down" ? Math.PI / 2 : p.face > 0 ? 0 : Math.PI, 1.2);
    fx.ring(x, y, 20, 90, theme.text, 5, 0.28);
    audio.solids.deflate(x);
    if (s.kind === "gem") {
      go(s, "undone");
      s.vx = dir === "side" ? p.face * 460 : (x < p.x ? -1 : 1) * 160;
      s.vy = dir === "down" ? 120 : -420;
      return;
    }
    // Already more than half way over? Then that is the side it comes down on.
    if (Math.abs(s.roll) > Math.PI / 4) {
      s.x += Math.sign(s.roll) * NETS.cube.side;
      s.roll -= (Math.sign(s.roll) * Math.PI) / 2;
    }
    // The long end of it goes where there is more room.
    if (s.kind === "cube") s.spin = s.x < 500 ? 0 : Math.PI;
    else s.spin = Math.round(s.spin / THIRD) * THIRD;
    go(s, "falling open");
  }

  /** Put them away, whatever they were doing. What has been knocked open can stay, for now. */
  dismiss(): void {
    for (const s of this.all) if (s.mode !== "open" && s.mode !== "falling open" && s.mode !== "undone") leave(this.g, s);
  }

  /** There is nobody left to have any use for them. */
  finish(): void {
    for (const s of this.all) if (s.mode !== "undone") leave(this.g, s);
    this.grand.clear();
  }

  /** And everything else, with nothing left behind. */
  clear(): void {
    for (const s of this.all) unstand(this.g, s);
    this.all = [];
    this.grand.clear();
  }
}

const THIRD = TAU / 3;
const meets = (b: Box, x: number, y: number, r: number): boolean =>
  Math.hypot(Math.max(b.x0, Math.min(b.x1, x)) - x, Math.max(b.y0, Math.min(b.y1, y)) - y) <= r;
const strikable = (s: Solid, b: Box): boolean => {
  if (!SHUT.has(s.mode) && !PAPER.has(s.mode)) return false;
  const { x, y, r } = body(s);
  return meets(b, x, y, r * 1.15);
};

function go(s: Solid, mode: Mode): void {
  s.mode = mode;
  s.t = 0;
  s.from = [...s.bends];
}

function leave(g: Game, s: Solid): void {
  if (s.mode === "leaving") return;
  unstand(g, s);
  s.vx = 0;
  s.vy = -90;
  s.tell = 0;
  go(s, "leaving");
  audio.paper.fold(s.x);
}

/** Turn every crease as far as `to`, one after another. True once they are all there. */
function bend(s: Solid, to: number, gap: number, lasts: number, clicks: boolean, late = 0): boolean {
  const was = s.t - 1 / 60;
  const u = (t: number, i: number) => clamp((t - late - i * gap) / lasts);
  s.bends.forEach((_, i) => {
    s.bends[i] = s.from[i] + (to - s.from[i]) * smooth(u(s.t, i));
    if (!clicks || u(s.t, i) < 1 || u(was, i) >= 1) return;
    audio.solids.crease(i, s.x);
    s.sqV += i % 2 ? 1.1 : -1.1;
  });
  return u(s.t, s.bends.length - 1) >= 1;
}

/** One thing at a time: nothing sets off while he is winding up to something himself. */
const quiet = (g: Game, s: Solid): boolean =>
  g.scene === "fight" &&
  !g.player.dead &&
  !g.king.pipes.length &&
  !g.king.warning &&
  !g.solids.all.some((o) => o !== s && (o.mode === "telling" || o.mode === "moving"));

/** Something to stand on, for as long as it lies there. */
function stand(g: Game, s: Solid): void {
  const { side } = NETS[s.kind];
  const [x0, w] = s.kind === "cube" ? [s.x - side * (s.spin ? 2.5 : 1.5), side * 4] : [s.x - side * 0.9, side * 1.8];
  s.slab = { ...slab("net", "road", false, x0, s.y, w, 10), t: 9 };
  g.arena.slabs.push(s.slab);
}

function unstand(g: Game, s: Solid): void {
  if (s.slab) g.arena.slabs = g.arena.slabs.filter((q) => q !== s.slab);
  s.slab = null;
}

const DOES: Record<Mode, (g: Game, s: Solid, dt: number, track: Track) => void> = {
  /** Folded up small, and over and over; and it has come undone by the time it is down. */
  flicked(_, s) {
    const u = clamp(s.t / LASTS.flick);
    const [x, y] = s.path[0];
    s.x = s.fromX + (x - s.fromX) * (1 - (1 - u) ** 1.6);
    s.y = s.fromY + (y - s.fromY) * u ** 1.4 - Math.sin(u * Math.PI) * 120;
    s.tip = (1 - u) ** 1.5 * Math.PI * -3;
    bend(s, 0, 0.05, 0.3, false, LASTS.flick * 0.42);
    if (u < 1) return;
    s.tip = 0;
    s.sqV = 5;
    go(s, "flat");
    audio.solids.tumble(s.x);
  },

  flat(_, s) {
    if (s.t > LASTS.flat) go(s, "folding");
  },

  folding(g, s) {
    if (!bend(s, NETS[s.kind].shut, 0.17, 0.26, true)) return;
    go(s, "resting");
    s.sqV = -6;
    const { x, y } = body(s);
    g.fx.ring(x, y, 24, 74, RED, 4, 0.25);
    audio.king.lock();
  },

  resting(g, s, dt, track) {
    settle(s, dt);
    if (s.t < LASTS.rest + (s.trips ? (s.kind === "cube" ? 0.7 : 1.3) : 0) || !quiet(g, s)) return;
    if (s.trips >= TRIPS[s.kind]) return leave(g, s);
    s.path = PLANS[s.kind](g, s, track);
    go(s, "telling");
    audio.minions.sight(s.x);
  },

  telling(_, s, dt) {
    settle(s, dt);
    const was = s.tell;
    s.tell = s.t / LASTS.tell;
    if (was < 0.62 && s.tell >= 0.62) audio.king.lock();
    if (s.tell < 1) return;
    s.tell = 0;
    s.trips++;
    go(s, "moving");
    s.steps = Math.round(Math.abs(s.path[1][0] - s.path[0][0]) / NETS.cube.side);
    s.wait = 0;
    if (s.kind === "pyramid") audio.king.spring();
    if (s.kind === "gem") audio.minions.whirl(s.x, LASTS.glide);
  },

  moving(g, s, dt) {
    MOVES[s.kind](g, s, dt);
  },

  /** The sides of it come down all together, and hard. */
  "falling open"(g, s) {
    s.calm = clamp(s.t / LASTS.fallOpen);
    s.roll *= 0.72;
    if (!bend(s, 0, 0.025, 0.2, false) || s.t < LASTS.fallOpen) return;
    s.roll = 0;
    s.calm = 1;
    s.sqV = 4;
    stand(g, s);
    go(s, "open");
    for (const d of [-1, 1]) g.fx.burst(s.x + d * NETS[s.kind].side, s.y, 3, BONE, 160, -Math.PI / 2 + d * 0.8, 0.6, 300);
  },

  /** Three sides held up by nothing in particular go down slowly. */
  open(g, s, dt) {
    if (s.kind === "pyramid") s.y += 14 * dt;
    const left = LASTS.open - s.t;
    if (left < LASTS.tremble && Math.floor(left * 12) !== Math.floor((left + dt) * 12)) s.sqV += 1.6;
    if (left <= 0) leave(g, s);
  },

  undone(_, s, dt) {
    s.calm = clamp(s.t / 0.4);
    bend(s, 0, 0.05, 0.2, false);
    s.vy = Math.min(620, s.vy + 1150 * dt);
    s.vx *= Math.exp(-1.2 * dt);
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.spin += 3 * dt;
    s.tip += 2.6 * dt;
    s.roll += Math.sign(s.vx || 1) * 3.4 * dt;
    if (s.y > 1120) s.alive = false;
  },

  /** Folded up small again, a side at a time, and dropped. */
  leaving(_, s, dt) {
    if (!bend(s, Math.PI, 0.05, 0.16, false)) return;
    s.vy += 1500 * dt;
    s.y += s.vy * dt;
    s.tip += 5 * dt;
    s.roll += s.way * 1.4 * dt;
    if (s.y > 1120) s.alive = false;
  },
};

/** Not going anywhere, but not quite still. */
function settle(s: Solid, dt: number): void {
  if (s.kind === "gem") s.spin += (4.5 + s.tell * 11) * dt;
  if (s.kind === "pyramid") s.spin += (0.5 + s.tell * s.tell * 9) * dt;
}

const PLANS: Record<SolidKind, (g: Game, s: Solid, track: Track) => At[]> = {
  /** To the other end, and next time back again. */
  cube(_, s, { x0, x1 }) {
    const { side } = NETS.cube;
    const room = s.way > 0 ? x1 - s.x - side / 2 : s.x - side / 2 - x0;
    return [
      [s.x, s.y],
      [s.x + s.way * Math.floor(room / side + 0.1) * side, s.y],
    ];
  },
  pyramid: (_, s) => [
    [s.x, s.y],
    [s.x, s.y - LEAP - NETS.pyramid.tall * 0.6],
  ],
  /** After you, more or less, and never only a step. The thread gives in the middle. */
  gem(g, s, { x0, x1 }) {
    const [lo, hi] = [x0 + 30, x1 - 30];
    s.way = g.player.x < s.x ? -1 : 1;
    if ((s.way < 0 ? s.x - lo : hi - s.x) < 90) s.way = s.way < 0 ? 1 : -1;
    const far = Math.max(130, Math.min(260, Math.abs(g.player.x - s.x)));
    const x = Math.max(lo, Math.min(hi, s.x + s.way * far));
    return Array.from({ length: 13 }, (_, i): At => [s.x + ((x - s.x) * i) / 12, s.y + Math.sin((i / 12) * Math.PI) * 24]);
  },
};

const MOVES: Record<SolidKind, (g: Game, s: Solid, dt: number) => void> = {
  /** Heaves itself up on to an edge, and falls over it, and comes down on the beat. */
  cube(g, s) {
    const u = clamp((s.t - s.wait) / LASTS.over);
    s.roll = (s.way * Math.PI * u * (0.35 + 0.65 * u * u)) / 2;
    if (u < 1) return;
    s.x += s.way * NETS.cube.side;
    s.roll = s.pRoll = 0;
    s.px = s.x;
    s.sqV = 5;
    g.fx.shake(1.5, 0, 1);
    g.wind.push(s.x + s.way * 40, s.y, s.way * 260, -60, 120);
    audio.solids.tumble(s.x);
    s.t = 0;
    s.wait = Math.max(0.2, Math.min(1, audio.band.untilBeat(LASTS.over + 0.3) - LASTS.over));
    if (--s.steps > 0) return;
    s.way = s.way > 0 ? -1 : 1;
    go(s, "resting");
  },

  /** Straight up, like a drill, and down again. */
  pyramid(g, s, dt) {
    const u = clamp(s.t / LASTS.leap);
    const [[, y]] = s.path;
    s.y = y - LEAP * (u < 0.3 ? 1 - (1 - u / 0.3) ** 2 : 1 - clamp((u - 0.38) / 0.62) ** 2);
    s.spin += (15 * (1 - u) + 1) * dt;
    if (u < 1) return;
    s.y = y;
    s.sqV = 7;
    g.fx.shake(3, 0, 1);
    audio.solids.tumble(s.x);
    go(s, "resting");
  },

  gem(_, s, dt) {
    const u = smooth(clamp(s.t / LASTS.glide)) * (s.path.length - 1);
    const i = Math.min(s.path.length - 2, Math.floor(u));
    const [[ax, ay], [bx, by]] = [s.path[i], s.path[i + 1]];
    s.x = ax + (bx - ax) * (u - i);
    s.y = ay + (by - ay) * (u - i);
    s.spin += 16 * dt;
    if (s.t >= LASTS.glide) go(s, "resting");
  },
};
