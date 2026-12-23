import { TAU } from "@/engine/math";
import type { Bell, Slab } from "@/game/world/arena";
import { audio } from "@/audio/audio";
import type { Minion } from "@/game/court/minions/minion";
import { BIRTH, MINIONS, bodies, type MinionKind } from "@/game/court/minions/minions";
import { chime } from "@/game/bells/bell";
import type { Game } from "@/game/game";
import { stepAt } from "@/game/court/minions/sheet";
import { FLOOR, L, R, SPIKE_Y, T } from "@/game/tuning";

/** What one of them is up to. */
type Doing = "opening" | "dazed" | "off" | "sitting" | "leaving" | "walking";

/** Somewhere out of the way to watch from: an end of a ledge, or round the edge of the window, like somebody in the wings. */
interface Seat {
  slab: Slab | null;
  side: number;
  y: number;
}

/** One leap, from there to here. */
interface Leap {
  x: number;
  y: number;
  tx: number;
  ty: number;
  up: number;
  t: number;
  long: number;
}

export interface Little {
  /** What he had made of it, and exactly how it was when it was struck. */
  kind: MinionKind;
  was: Minion | null;
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  doing: Doing;
  t: number;
  /** Squash (positive is flat and wide), on a spring. */
  sq: number;
  sqV: number;
  a: number;
  lookX: number;
  lookY: number;
  open: number;
  leap: Leap | null;
  bell: Bell | null;
  seat: Seat | null;
  /** Seconds until it jumps for joy, and how many more times it will. */
  wait: number;
  joy: number;
  /** Which of those walking home it is, and for the last of them how far it has dropped back. */
  place: number;
}

/** Seconds it takes to come undone, and half of how big it is after that. */
export const OPENING = 1.4;
export const HALF = 12.5;
/** As many as there is room for. */
const MOST = 4;
const HOME = 12;

const KINDS = Object.keys(MINIONS) as MinionKind[];
const little = (kind: MinionKind, was: Minion | null, x: number, y: number): Little => ({
  kind,
  was,
  x,
  y,
  px: x,
  py: y,
  vx: 0,
  vy: 0,
  doing: "opening",
  t: 0,
  sq: 0,
  sqV: 0,
  a: 0,
  lookX: 0,
  lookY: 0,
  open: 1,
  leap: null,
  bell: null,
  seat: null,
  wait: 0,
  joy: 0,
  place: 0,
});

/**
 * They were all squares once. He folded them into something with more points to it, and when you knock one of
 * them out of that it unfolds, and is a little square again, and helps: it rings a bell for you, and then finds
 * somewhere to watch from. It can't be hurt, and it is never in the way.
 */
export class Freed {
  all: Little[] = [];
  private duck = 0;
  private lit = 0;
  private edges = 4;
  private wasOpen = false;

  constructor(private readonly g: Game) {}

  /** This one has just been knocked back into shape. All of them, if there are several of it. */
  free(f: Minion): void {
    for (const [i, [x, y]] of bodies(f).entries()) {
      this.g.run.saved++;
      this.all.push({
        ...little(f.kind, { ...f, dolls: f.dolls.slice(i, i + 1) }, x, y),
        vx: Math.max(-200, Math.min(200, f.vx)) * 0.5,
        vy: -170,
        // Not finished being folded yet, some of them.
        t: f.age < BIRTH ? (1 - f.age / BIRTH) * OPENING : 0,
      });
    }
    const here = this.all.filter((k) => k.doing !== "leaving");
    for (const k of here.slice(0, Math.max(0, here.length - MOST))) this.leave(k);
  }

  /** The last side of the square, and everybody is walking home. Called once, as it is laid. */
  gather(): void {
    const n = Math.min(HOME, this.g.run.saved);
    // They come in from the wings, a good way behind.
    this.all = Array.from({ length: n }, (_, i) => ({
      ...little(KINDS[i % KINDS.length], null, R + 40 + i * 24, FLOOR - HALF),
      doing: "walking" as const,
      place: i,
    }));
  }

  /** Something loud. Down they go. */
  cower(s: number): void {
    this.duck = Math.max(this.duck, s);
  }

  update(dt: number): void {
    const { g } = this;
    if (g.king.warning?.locked) this.cower(0.35);
    this.duck = Math.max(0, this.duck - dt);
    // A bell is worth a jump, and the last of them is worth three. They feel it when you are hit, too.
    if (g.melody.lit.length > this.lit) this.cheer(1);
    if (g.shield.exposed && !this.wasOpen) this.cheer(3);
    const hurt = g.player.edgeCount < this.edges;
    [this.lit, this.wasOpen, this.edges] = [g.melody.lit.length, g.shield.exposed, g.player.edgeCount];
    if (hurt && this.all.length) audio.companions.wince(this.all[0].x - g.cam.x);
    for (const k of this.all) {
      if (hurt) k.sqV += 7;
      k.px = k.x;
      k.py = k.y;
      k.t += dt;
      k.sqV += (260 * ((this.duck > 0 && k.doing === "sitting" ? 0.42 : 0) - k.sq) - 15 * k.sqV) * dt;
      k.sq += k.sqV * dt;
      this[k.doing](k, dt);
      this.eyes(k, dt);
    }
    this.all = this.all.filter((k) => k.t < 60 || k.doing !== "leaving");
  }

  private cheer(n: number): void {
    this.all.forEach((k, i) => {
      if (k.doing === "sitting" && !k.joy) [k.joy, k.wait] = [n, 0.12 + i * 0.09];
    });
  }

  /** One crease at a time. */
  opening(k: Little, dt: number): void {
    const s = MINIONS[k.kind].sheet;
    for (let i = 0; i < s.steps; i++) {
      const at = stepAt(s, i) * OPENING;
      if (k.t - dt < at && k.t >= at) {
        k.vy -= 70;
        audio.paper.unfold(i, k.x - this.g.cam.x);
      }
    }
    this.float(k, dt);
    if (k.t < OPENING) return;
    this.go(k, "dazed");
    k.sqV = -6;
    k.open = 0.1;
  }

  /** Where am I? Oh. It's you. */
  dazed(k: Little, dt: number): void {
    this.float(k, dt);
    if (k.t < 0.85) k.a = Math.sin(k.t * 9) * 0.22 * (1 - k.t);
    else if (k.t - dt < 0.85) {
      k.vy = -190;
      k.sqV -= 5;
      audio.companions.hello(k.x - this.g.cam.x);
    }
    if (k.t < 1.25) return;
    k.a = 0;
    // Bells first, the one you are farthest from. If there is one left that is any use.
    const p = this.g.player;
    const far = (b: Bell) => Math.hypot(b.x - p.x, b.y - p.y);
    k.bell = this.g.shield.exposed ? null : (this.g.arena.bells.filter((b) => this.wanted(b)).sort((a, b) => far(b) - far(a))[0] ?? null);
    this.go(k, "off");
    if (k.bell) this.spring(k, k.bell.x, k.bell.y - 20 - HALF);
    else this.sit(k);
  }

  private wanted(b: Bell): boolean {
    return (
      !b.going &&
      !b.held &&
      !b.guard &&
      b.born >= 1 &&
      b.marks.some((i) => !this.g.melody.lit.includes(i)) &&
      !this.all.some((k) => k.bell === b)
    );
  }

  /** On its way to somewhere, a hop at a time. */
  off(k: Little, dt: number): void {
    if (!this.step(k, dt)) return;
    if (k.bell) {
      const b = k.bell;
      k.bell = null;
      // It may have been taken down while they were on their way.
      if (this.g.arena.bells.includes(b) && chime(this.g, b)) this.g.fx.ring(b.x, b.y, 18, 46, this.g.backdrop.theme.text, 3, 0.3);
      this.sit(k);
    } else if (k.seat) {
      const [x, y] = this.at(k.seat);
      if (Math.hypot(x - k.x, y - k.y) < 8) {
        this.go(k, "sitting");
        return;
      }
      // Along the top of whatever it is on, if it can; and only then across.
      const under = k.seat.slab;
      const same = under && Math.abs(y - k.y) < 14;
      if (same && Math.abs(x - k.x) > 70) this.spring(k, k.x + Math.sign(x - k.x) * 58, k.y, 24, 0.2);
      else this.spring(k, x, y);
    } else this.leave(k);
  }

  sitting(k: Little, dt: number): void {
    const { player: p, scene } = this.g;
    const { slab } = k.seat!;
    const gone = slab && (slab.leaving || !this.g.arena.slabs.includes(slab));
    if (scene === "road" && !slab) {
      this.leave(k);
      return;
    }
    const [x, y] = this.at(k.seat!);
    if (Math.hypot(x - this.g.cam.x - 500, y - this.g.cam.y - 500) > 1100) k.doing = "leaving";
    [k.x, k.y] = [x, y];
    k.a += ((slab ? Math.sin(k.t * 1.7 + x) * 0.05 : -k.seat!.side * (0.2 + Math.sin(k.t * 1.3 + y) * 0.08)) - k.a) * Math.min(1, 9 * dt);
    if (k.joy) {
      k.wait -= dt;
      if (k.wait <= 0 && k.wait + dt > 0) audio.companions.cheer(k.x - this.g.cam.x);
      const u = -k.wait / 0.34;
      if (u >= 0) k.y -= Math.sin(Math.min(1, u) * Math.PI) * 20;
      if (u >= 1) {
        k.joy--;
        k.wait = 0.03;
        k.sqV += 6;
      }
    }
    // Budge up.
    if (gone || (slab && Math.hypot(p.x - x, p.y - y) < 58 && k.t > 0.6)) {
      this.go(k, "off");
      this.sit(k);
    }
  }

  /** Out of the picture, back the way everybody comes on. */
  leaving(k: Little, dt: number): void {
    if (k.leap && !this.step(k, dt)) return;
    const side = k.x < 500 ? -1 : 1;
    k.x += side * 90 * dt;
    if (k.x < L - 40 || k.x > R + 40) k.t = 99;
  }

  /** Home, some way behind. They stop when you stop, and one of them is always late. */
  walking(k: Little, dt: number): void {
    const { g } = this;
    const n = this.all.length;
    const last = k.place === n - 1 && n > 1;
    // Two rows of them, more or less.
    const row = Math.min(24, 190 / n);
    let want =
      Math.max(g.player.x + 172, (g.core?.x ?? 0) + 96) +
      g.player.vx * 0.12 +
      k.place * row +
      Math.sin(k.place * 5.1) * 7 +
      (last ? 46 : 0);
    // He is going to sleep. They hang back.
    if (g.scene === "done" || g.core === null || g.core.to !== null) want = R - 170 + (k.place * 150) / n;
    if (k.leap) {
      if (this.step(k, dt)) k.sqV += 3;
      return;
    }
    const d = want - k.x;
    // Not all on the same foot.
    if (k.t < 0.03 + (Math.sin(k.place * 7.3) + 1) * 0.02) return;
    if (Math.abs(d) < (last && Math.abs(d) < 150 && !k.joy ? 90 : 16)) {
      k.joy = 0;
      return;
    }
    // Once the late one sees how far it has got left behind, it runs.
    if (last) k.joy = 1;
    const go = Math.sign(d) * Math.min(Math.abs(d), 22 + Math.abs(d) * 0.6, 124 + (k.place % 3) * 7);
    this.spring(k, k.x + go, FLOOR - HALF, 9 + Math.abs(go) * 0.13, 0.17 + Math.abs(go) * 0.0004);
    k.t = 0;
  }

  /** Paper, coming down. From side to side, and not in any hurry, until there is something under it. */
  private float(k: Little, dt: number): void {
    k.vy += (46 - k.vy) * Math.min(1, 3.4 * dt);
    k.vx += (Math.sin(k.t * 4.2) * 34 - k.vx) * Math.min(1, 3 * dt);
    k.x = Math.max(L + 20, Math.min(R - 20, k.x + k.vx * dt));
    k.y += k.vy * dt;
    const s = this.g.arena.slabs.find(
      (q) => q.of === "here" && k.x > q.x && k.x < q.x + q.w && k.y + HALF > q.y && k.py + HALF <= q.y + 12
    );
    if (s) {
      if (k.vy > 20) k.sqV += 4;
      k.y = s.y - HALF;
      k.vx = k.vy = 0;
    }
    k.y = Math.min(k.y, SPIKE_Y - 60);
  }

  private go(k: Little, doing: Doing): void {
    k.doing = doing;
    k.t = 0;
    k.joy = 0;
  }

  private leave(k: Little): void {
    this.go(k, "leaving");
    k.bell = null;
    const side = k.x < 500 ? L - 14 : R + 14;
    if (Math.abs(k.x - side) > 60) this.spring(k, side, Math.max(T + 60, k.y - 60));
  }

  /** Down a little, and away. */
  private spring(k: Little, tx: number, ty: number, up = 70, long = 0): void {
    const d = Math.hypot(tx - k.x, ty - k.y);
    k.leap = { x: k.x, y: k.y, tx, ty, up: up + Math.max(0, k.y - ty) * 0.1, t: 0, long: long || 0.3 + Math.min(0.55, d / 900) };
    k.sqV -= 5;
  }

  /** Whether it has come down. */
  private step(k: Little, dt: number): boolean {
    const l = k.leap;
    if (!l) return true;
    l.t = Math.min(1, l.t + dt / l.long);
    k.x = l.x + (l.tx - l.x) * l.t;
    k.y = l.y + (l.ty - l.y) * l.t - Math.sin(l.t * Math.PI) * l.up;
    const way = Math.sign(l.tx - l.x);
    // Far enough up for it, it can't resist.
    k.a = l.up > 60 ? way * TAU * l.t ** 1.4 : way * 0.16 * Math.sin(l.t * Math.PI);
    if (l.t < 1) return false;
    k.leap = null;
    k.a = 0;
    k.sqV = 7;
    return true;
  }

  /** The best of what is free: near, and nowhere that you are. */
  private sit(k: Little): void {
    const p = this.g.player;
    const free: Seat[] = [];
    // Not if it is the only one there is. You need that.
    const slabs = this.g.arena.slabs.filter((q) => q.of === "here" && !q.leaving && q.w > 90);
    if (slabs.length > 1) for (const slab of slabs) for (const side of [-1, 1]) free.push({ slab, side, y: 0 });
    for (const y of [330, 430, 530]) for (const side of [-1, 1]) free.push({ slab: null, side, y });
    const taken = (s: Seat) =>
      this.all.some(
        (o) => o !== k && o.seat && o.doing !== "leaving" && o.seat.slab === s.slab && o.seat.side === s.side && o.seat.y === s.y
      );
    // Those who were holding hands sit as near to each other as they can.
    const pals = k.kind === "dolls" ? this.all.filter((o) => o !== k && o.kind === "dolls" && o.seat) : [];
    const cost = (s: Seat) => {
      const [x, y] = this.at(s);
      return (
        Math.hypot(x - k.x, y - k.y) +
        (Math.hypot(x - p.x, y - p.y) < 190 ? 900 : 0) +
        (s.slab ? 0 : 160) +
        pals.reduce((sum, o) => sum + Math.hypot(x - this.at(o.seat!)[0], y - this.at(o.seat!)[1]), 0) * 1.5
      );
    };
    k.seat = free.filter((s) => !taken(s)).sort((a, b) => cost(a) - cost(b))[0] ?? null;
  }

  private at({ slab, side, y }: Seat): [number, number] {
    if (slab) return [side < 0 ? slab.x + 16 : slab.x + slab.w - 16, slab.y + slab.dip - HALF];
    return [side < 0 ? L + 2 : R - 2, y];
  }

  private eyes(k: Little, dt: number): void {
    const { g } = this;
    const { player: p, king } = g;
    let at: { x: number; y: number } = p;
    if (k.leap) at = { x: k.leap.tx, y: k.leap.ty };
    else if (k.doing === "walking") at = g.gaze ?? (k.place % 3 === 1 && g.core ? g.core : p);
    else if (k.doing === "sitting") at = this.duck > 0 || Math.sin(k.t * 0.6 + k.y) > 0.75 ? king : p;
    let [lx, ly] = [at.x - k.x, at.y - k.y];
    const d = Math.hypot(lx, ly) || 1;
    [lx, ly] = [lx / d, ly / d];
    // Still going round.
    if (k.doing === "dazed" && k.t < 0.8) [lx, ly] = [Math.cos(k.t * 13), Math.sin(k.t * 13)];
    k.lookX += (lx - k.lookX) * Math.min(1, 14 * dt);
    k.lookY += (ly - k.lookY) * Math.min(1, 14 * dt);
    const blink = (g.time + k.x * 0.01 + k.place) % 3.1 < 0.1;
    const open = blink || (this.duck > 0 && k.doing === "sitting") ? 0.12 : k.doing === "dazed" && k.t < 0.8 ? 0.6 : 1;
    k.open += (open - k.open) * Math.min(1, 24 * dt);
  }

  shift(dx: number, dy: number): void {
    for (const k of this.all) {
      k.x += dx;
      k.px += dx;
      k.y += dy;
      k.py += dy;
      if (!k.leap) continue;
      k.leap.x += dx;
      k.leap.tx += dx;
      k.leap.y += dy;
      k.leap.ty += dy;
    }
  }

  clear(): void {
    this.all.length = 0;
  }
}
