import { audio } from "@/audio/audio";
import { chime } from "@/game/bells/bell";
import type { Minion } from "@/game/court/minions/minion";
import { BIRTH, MINIONS, bodies, type MinionKind } from "@/game/court/minions/minions";
import { stepAt } from "@/game/court/minions/sheet";
import type { Game } from "@/game/game";
import { FLOOR, L, R, T } from "@/game/tuning";
import type { Bell } from "@/game/world/bells/bell";
import { carry, habitOf } from "./habits";
import { HALF, float, little, spring, stepLeap, type Doing, type Little } from "./little";
import { seatAt, seatFor } from "./seats";

/** Seconds it takes to come undone. */
export const OPENING = 1.4;
/** As many as there is room for. */
const MOST = 4;
/** And as many as walk home with you. */
const HOME = 12;

const KINDS = Object.keys(MINIONS) as MinionKind[];

/**
 * They were all squares once. He folded them into something with more points to it, and when you knock one of
 * them out of that it unfolds, and is a little square again, and helps: it rings a bell for you, and then finds
 * somewhere to watch from. It can't be hurt, and it is never in the way.
 */
export class Freed {
  all: Little[] = [];
  /** Seconds left of keeping their heads down. */
  private duck = 0;
  /** How things stood last tick: pieces lit, whether he was open, and how many edges you had. */
  private lit = 0;
  private wasOpen = false;
  private edges = 4;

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
      const low = k.doing !== "sitting" ? 0 : this.duck > 0 ? habitOf(k).duck : habitOf(k).sit(this.g, k).low;
      k.sqV += (260 * (low - k.sq) - 15 * k.sqV) * dt;
      k.sq += k.sqV * dt;
      this[k.doing](k, dt);
      this.eyes(k, dt);
    }
    this.all = this.all.filter((k) => k.t < 60 || k.doing !== "leaving");
  }

  private cheer(n: number): void {
    this.all.forEach((k, i) => {
      // One after another; but those who were holding hands, together.
      if (k.doing === "sitting" && !k.joy) [k.joy, k.wait] = [n, 0.12 + (k.kind === "dolls" ? 0 : i * 0.09)];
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
    float(this.g, k, dt);
    if (k.t < OPENING) return;
    this.go(k, "dazed");
    k.sqV = -6;
    k.open = 0.1;
  }

  /** Where am I? Oh. It's you. */
  dazed(k: Little, dt: number): void {
    float(this.g, k, dt);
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
    if (k.bell) spring(k, k.bell.x, k.bell.y - 20 - HALF);
    else k.seat = seatFor(this.g, k, this.all);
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
    if (!stepLeap(k, dt)) return carry(k);
    if (k.bell) {
      const b = k.bell;
      k.bell = null;
      // It may have been taken down while they were on their way.
      if (this.g.arena.bells.includes(b) && chime(this.g, b)) this.g.fx.ring(b.x, b.y, 18, 46, this.g.backdrop.theme.text, 3, 0.3);
      k.seat = seatFor(this.g, k, this.all);
    } else if (k.seat) {
      const [x, y] = seatAt(k.seat);
      if (Math.hypot(x - k.x, y - k.y) < 8) {
        this.go(k, "sitting");
        return;
      }
      // Along the top of whatever it is on, if it can; and only then across.
      const under = k.seat.slab;
      const same = under && Math.abs(y - k.y) < 14;
      if (same && Math.abs(x - k.x) > 70) spring(k, k.x + Math.sign(x - k.x) * 58, k.y, 24, 0.2);
      else spring(k, x, y);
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
    const [x, y] = seatAt(k.seat!);
    if (Math.hypot(x - this.g.cam.x - 500, y - this.g.cam.y - 500) > 1100) k.doing = "leaving";
    [k.x, k.y] = [x, y];
    const habit = habitOf(k);
    // In the wings, leaning in from the side to see.
    const lean = habit.sit(this.g, k).lean + (slab ? 0 : -k.seat!.side * 0.22);
    k.a += (lean - k.a) * Math.min(1, 9 * dt);
    k.turn = 0;
    if (k.joy) {
      k.wait -= dt;
      if (k.wait <= 0 && k.wait + dt > 0) audio.companions.cheer(k.x - this.g.cam.x);
      const u = -k.wait / 0.34;
      if (u >= 0 && u < 1) {
        const [up, turn] = habit.joy(u);
        k.y -= up;
        k.turn = turn;
      }
      if (u >= 1) {
        k.joy--;
        k.wait = 0.03;
        k.sqV += 6;
      }
    }
    // Budge up.
    if (gone || (slab && Math.hypot(p.x - x, p.y - y) < 58 && k.t > 0.6)) {
      this.go(k, "off");
      k.seat = seatFor(this.g, k, this.all);
    }
  }

  /** Out of the picture, back the way everybody comes on. */
  leaving(k: Little, dt: number): void {
    if (k.leap && !stepLeap(k, dt)) return carry(k);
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
      if (stepLeap(k, dt)) k.sqV += 3;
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
    spring(k, k.x + go, FLOOR - HALF, 9 + Math.abs(go) * 0.13, 0.17 + Math.abs(go) * 0.0004);
    k.t = 0;
  }

  private go(k: Little, doing: Doing): void {
    k.doing = doing;
    k.t = 0;
    k.joy = 0;
    k.turn = 0;
  }

  private leave(k: Little): void {
    this.go(k, "leaving");
    k.bell = null;
    const side = k.x < 500 ? L - 14 : R + 14;
    if (Math.abs(k.x - side) > 60) spring(k, side, Math.max(T + 60, k.y - 60));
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
