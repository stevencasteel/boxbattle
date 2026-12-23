import { audio } from "@/audio/audio";
import { clamp } from "@/engine/math";
import { DT } from "@/engine/time";
import { inBox, type Box } from "@/engine/shapes";
import type { Game } from "@/game/game";
import { BONE, RED } from "@/game/palette";
import type { Dir } from "@/game/player/blade";
import { LANES, laneMid } from "@/game/tuning";
import { slab } from "@/game/world/ground";
import { CUBE } from "./cube";
import { DODECAHEDRON } from "./dodecahedron";
import { Hypercube } from "./hypercube";
import { ICOSAHEDRON } from "./icosahedron";
import { turned, type Net } from "./nets";
import { OCTAHEDRON } from "./octahedron";
import { LOCK, bend, go, type Mode, type Shape, type Solid, type Track } from "./solid";
import { TETRAHEDRON } from "./tetrahedron";

/**
 * What he folds, late on, and whichever of them are about. He has got past animals: these have nobody in them. Each is
 * flicked out flat, on a thread of his, and lies there for a moment being creased, which is all the warning anybody
 * should need; then it shuts. What it stands on is drawn in amber before it goes anywhere.
 *
 * Every side of each is the same as every other, and there are only five things like that. He is after one with no corners to
 * it at all, and these are in the order he tries them. After the last there isn't another: see hypercube.ts.
 */
export const SOLIDS = {
  tetrahedron: TETRAHEDRON,
  cube: CUBE,
  octahedron: OCTAHEDRON,
  dodecahedron: DODECAHEDRON,
  icosahedron: ICOSAHEDRON,
} satisfies Record<string, Shape>;
export type SolidKind = keyof typeof SOLIDS;

const shapeOf = (s: Solid): Shape => SOLIDS[s.kind];

/** Seconds of each part of it. */
const LASTS = {
  flick: 0.95,
  flat: 0.45,
  rest: 0.8,
  tell: 1.2,
  fallOpen: 0.3,
  open: 4.8,
  tremble: 0.8,
} as const;
const SHUT: ReadonlySet<Mode> = new Set<Mode>(["resting", "telling", "moving"]);
const PAPER: ReadonlySet<Mode> = new Set<Mode>(["flat", "folding"]);

/** The middle of it, for hitting and being hit by. */
function body(s: Solid): { x: number; y: number; r: number } {
  const shape = shapeOf(s);
  const [x, y] = PAPER.has(s.mode) ? [s.x, s.y - 12] : shape.middle(s);
  return { x, y, r: shape.r };
}

export class Solids {
  all: Solid[] = [];
  /** Where the last of them was put. */
  track: Track = { x0: 0, x1: 0, y: 0 };
  readonly hypercube: Hypercube;

  constructor(private readonly g: Game) {
    this.hypercube = new Hypercube(g);
  }

  /** Is there anything of his about? */
  get busy(): boolean {
    return this.all.length > 0 || this.hypercube.on;
  }

  /** One of these, to land about here. */
  flick(kind: SolidKind, wanted: number, track: Track): void {
    const { king, player: p } = this.g;
    const lane = Math.abs(laneMid(wanted) - p.x) < 170 ? LANES - 1 - wanted : wanted;
    const left = laneMid(lane) < (track.x0 + track.x1) / 2;
    const shape: Shape = SOLIDS[kind];
    const half = shape.net.side / 2;
    const { x, spin } = shape.start?.(track, left) ?? {
      x: Math.max(track.x0 + half, Math.min(track.x1 - half, laneMid(lane))),
      spin: 0,
    };
    const shut = new Array<number>(shape.net.leaves.length - 1).fill(Math.PI);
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
      spin,
      roll: 0,
      pRoll: 0,
      heading: 0,
      z: 0,
      pz: 0,
      way: left ? 1 : -1,
      path: [[x, track.y]],
      tell: 0,
      calm: 0,
      sq: 0,
      sqV: 0,
      flash: 0,
      trips: 0,
      steps: 0,
      clumps: [],
      gone: 0,
      wait: 0,
      spent: 0,
      fromX: king.x,
      fromY: king.y,
      slab: null,
      alive: true,
    });
    this.track = track;
    king.body.sizeV += 1.8;
    audio.paper.fold(king.x);
  }

  update(dt: number): void {
    for (const s of this.all) this.step(s, dt);
    this.all = this.all.filter((s) => s.alive);
    this.hypercube.update(dt);
  }

  private step(s: Solid, dt: number): void {
    s.px = s.x;
    s.py = s.y;
    s.pRoll = s.roll;
    s.pz = s.z;
    s.t += dt;
    if (s.spent) s.spent += dt;
    s.flash = Math.max(0, s.flash - dt);
    s.sqV += (-340 * s.sq - 15 * s.sqV) * dt;
    s.sq += s.sqV * dt;
    DOES[s.mode](this.g, s, dt, this.track);
    if (s.slab) s.slab.y = s.slab.ty = s.y;
  }

  /** Is any of it biting this box? From where, if so. Nobody is hurt by coming down on a clean top. */
  touch(b: Box): { x: number; y: number } | null {
    const { player: p } = this.g;
    for (const s of this.all) {
      if (!SHUT.has(s.mode)) continue;
      const { x, y, r } = body(s);
      if (shapeOf(s).cleanTop && p.vy > 0 && p.y < y - r * 0.6) continue;
      if (inBox(x, y, r * 0.72, b)) return { x, y };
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
    return { x, y, give: dir === "down" ? shapeOf(s).give : 1 };
  }

  private undo(s: Solid, dir: Dir): void {
    const { fx, player: p } = this.g;
    const { theme } = this.g.backdrop;
    const { x, y } = body(s);
    s.flash = 0.08;
    s.tell = 0;
    s.spent = DT;
    fx.burst(x, y, 7, RED, 400, dir === "down" ? Math.PI / 2 : p.face > 0 ? 0 : Math.PI, 1.2);
    fx.ring(x, y, 20, 90, theme.text, 5, 0.28);
    audio.solids.deflate(x);
    [s.fromX, s.fromY] = [x, y];
    const how = shapeOf(s).struck(this.g, s, dir);
    if (how === "undone") lift(s);
    go(s, how);
  }

  /** Put them away, whatever they were doing. What has been knocked open can stay, for now. */
  dismiss(): void {
    for (const s of this.all) if (s.mode !== "open" && s.mode !== "falling open" && s.mode !== "undone") leave(this.g, s);
  }

  /** There is nobody left to have any use for them. */
  finish(): void {
    for (const s of this.all) if (s.mode !== "undone") leave(this.g, s);
    this.hypercube.clear();
  }

  /** And everything else, with nothing left behind. */
  clear(): void {
    for (const s of this.all) unstand(this.g, s);
    this.all = [];
    this.hypercube.clear();
  }
}

const strikable = (s: Solid, b: Box): boolean => {
  if (!SHUT.has(s.mode) && !PAPER.has(s.mode)) return false;
  const { x, y, r } = body(s);
  return inBox(x, y, r * 1.15, b);
};

/** Off what it was standing on: from here on it goes by its middle, and not its foot. */
function lift(s: Solid): void {
  [s.x, s.y] = [s.px, s.py] = shapeOf(s).middle(s);
}

function leave(g: Game, s: Solid): void {
  if (s.mode === "leaving") return;
  unstand(g, s);
  if (SHUT.has(s.mode)) lift(s);
  s.vx = 0;
  s.vy = -90;
  s.tell = 0;
  go(s, "leaving");
  audio.paper.fold(s.x);
}

/** One thing at a time: nothing sets off while he is winding up to something himself. */
const quiet = (g: Game, s: Solid): boolean =>
  g.scene === "fight" &&
  !g.player.dead &&
  !g.king.pipes.length &&
  !g.king.warning &&
  !g.solids.all.some((o) => o !== s && (o.mode === "telling" || o.mode === "moving"));

/** How far it reaches to either side when it is flat. */
function spanOf({ leaves }: Net, spin: number): [number, number] {
  const xs = leaves.flatMap(({ pts }) => pts.map((p) => turned(p, [0, 1, 0], spin)[0]));
  return [Math.min(...xs), Math.max(...xs)];
}

/** Something to stand on, for as long as it lies there. */
function stand(g: Game, s: Solid): void {
  const { net, inset = 0 } = shapeOf(s);
  const [from, to] = spanOf(net, s.spin).map((x) => s.x + x * (1 - inset));
  s.slab = { ...slab("net", "road", false, from, s.y, to - from, 10), t: 9 };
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
    bend(s, 0, 0.05, 0.3, { late: LASTS.flick * 0.36 });
    if (u < 1) return;
    s.tip = 0;
    s.sqV = 5;
    go(s, "flat");
    audio.solids.tumble(s.x, 0.8);
  },

  flat(_, s) {
    if (s.t > LASTS.flat) go(s, "folding");
  },

  folding(g, s) {
    if (!bend(s, shapeOf(s).net.shut, 0.17, 0.26, { clicks: true })) return;
    go(s, "resting");
    s.sqV = -6;
    const { x, y } = body(s);
    g.fx.ring(x, y, 24, 74, RED, 4, 0.25);
    audio.king.lock();
  },

  resting(g, s, dt, track) {
    shapeOf(s).idle?.(s, dt);
    if (s.t < LASTS.rest + (s.trips ? shapeOf(s).rest : 0) || !quiet(g, s)) return;
    if (s.trips >= shapeOf(s).trips) return leave(g, s);
    s.path = shapeOf(s).plan(g, s, track);
    go(s, "telling");
    audio.minions.sight(s.x);
  },

  telling(_, s, dt) {
    shapeOf(s).idle?.(s, dt);
    const was = s.tell;
    s.tell = s.t / LASTS.tell;
    if (was < LOCK && s.tell >= LOCK) audio.king.lock();
    if (s.tell < 1) return;
    s.tell = 0;
    s.trips++;
    go(s, "moving");
    shapeOf(s).setOff?.(s);
  },

  moving(g, s, dt) {
    shapeOf(s).move(g, s, dt);
  },

  /** The sides of it come down all together, and hard. */
  "falling open"(g, s) {
    s.calm = clamp(s.t / LASTS.fallOpen);
    s.roll *= 0.72;
    s.z *= 0.72;
    if (!bend(s, 0, 0.025, 0.2) || s.t < LASTS.fallOpen) return;
    s.roll = s.heading = s.z = 0;
    s.calm = 1;
    s.sqV = 4;
    stand(g, s);
    go(s, "open");
    for (const d of [-1, 1]) g.fx.burst(s.x + d * shapeOf(s).net.side, s.y, 3, BONE, 160, -Math.PI / 2 + d * 0.8, 0.6, 300);
  },

  open(g, s, dt) {
    s.y += (shapeOf(s).sinks ?? 0) * dt;
    const left = LASTS.open - s.t;
    if (left < LASTS.tremble && Math.floor(left * 12) !== Math.floor((left + dt) * 12)) s.sqV += 1.6;
    if (left <= 0) leave(g, s);
  },

  undone(_, s, dt) {
    s.calm = clamp(s.t / 0.4);
    bend(s, 0, 0.05, 0.2);
    s.vy = Math.min(620, s.vy + 1150 * dt);
    s.vx *= Math.exp(-1.2 * dt);
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.spin += 3 * dt;
    s.tip += 2.6 * dt;
    s.roll += Math.sign((s.vx || 1) * Math.cos(s.heading)) * 3.4 * dt;
    if (s.y > 1120) s.alive = false;
  },

  /** Folded up small again, a side at a time, and dropped. */
  leaving(_, s, dt) {
    if (!bend(s, Math.PI, 0.05, 0.16)) return;
    s.vy += 1500 * dt;
    s.y += s.vy * dt;
    s.tip += 5 * dt;
    s.roll += Math.sign(s.way * Math.cos(s.heading)) * 1.4 * dt;
    if (s.y > 1120) s.alive = false;
  },
};
