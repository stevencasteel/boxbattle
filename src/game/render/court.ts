import { BIRTH, LOCK, bodies, type Foe, type Kind } from "../foes";
import type { Game } from "../game";
import { AMBER, BONE, INK, RED, css, mix, type RGB } from "../palette";
import { paper, sheetOf, undone, type Sheet, type V3 } from "./fold";
import { eyes } from "./hero";
import { halo, wander } from "./ink";
import { TAU, clamp, disc, easeOut, lerp, type Ctx } from "./pen";
import { lane } from "./warnings";

/** His court: what each of them is folded from, how it holds itself, and what its eyes are doing. */

/** Both sides of something that is the same on both: given one half, corner for corner. */
type Corner = readonly [number, number, number, number, number, number];
type Face = [number, number, number];
const across = (half: readonly Corner[], y: boolean): Corner[] => half.map(([a, b, c, d, e, k]) => (y ? [a, -b, c, -d, e, k] : [-a, b, -c, d, e, k]));
/** And its faces: the first `mid` corners are on the fold and belong to both halves, which have `n` more each. */
const both = (faces: readonly Face[], mid: number, n: number): Face[] => [...faces, ...faces.map((f) => f.map((i) => (i < mid ? i : i + n)) as Face)];

/** An aeroplane. Its nose is the middle of one side, folded in to a point twice over, with the flaps underneath. */
const DART: Sheet = (() => {
  const half: Corner[] = [
    [0.517, 0.2, 0.6, 0.2, 0, 0],
    [-1, 0.2, -0.82, 0.2, 0, 0],
    [-1, 0.828, -1.12, 1.12, 0, 0],
    [-1, 1, -0.95, 0.8, -0.05, 1],
    [0, 1, -0.41, 0.02, -0.05, 1],
    [0.586, 1, 0, 0.41, -0.03, 2],
    [1, 1, 0, 0, -0.03, 2],
  ];
  const faces: Face[] = [[0, 1, 3], [0, 3, 2], [2, 3, 4], [2, 4, 5], [2, 5, 6], [0, 2, 6], [0, 6, 7], [0, 7, 8]];
  return sheetOf([[1, 0, 1, 0, 0, 0], [-1, 0, -0.72, 0, 0, 0], ...half, ...across(half, true)], both(faces, 2, 7));
})();

/** From in front: two bumps for its eyes, and back legs pleated like a squeezebox. */
const FROG: Sheet = (() => {
  const half: Corner[] = [
    [-1, -1, -0.56, -0.98, 0.1, 1],
    [-1, 0, -0.92, -0.18, 0.05, 2],
    [-1, 0.33, -1.42, 0.16, 0.12, 2],
    [-1, 0.66, -0.8, 0.44, 0.3, 2],
    [-1, 1, -1.38, 0.8, 0.2, 0],
    [-0.5, 1, -0.5, 0.8, 0.42, 0],
  ];
  const faces: Face[] = [[0, 1, 3], [0, 3, 4], [0, 4, 5], [0, 5, 6], [0, 6, 7], [0, 7, 8], [0, 8, 2]];
  return sheetOf([[0, 0, 0, 0.02, 0.75, 0], [0, -1, 0, -0.5, 0.35, 1], [0, 1, 0, 0.42, 0.4, 0], ...half, ...across(half, false)], both(faces, 3, 6));
})();

/** Four cuts in from the corners, and every other point brought to the middle and pinned there. */
const PINWHEEL: Sheet = (() => {
  const corners: Corner[] = [[0, 0, 0, 0, 0.1, 0]];
  const faces: Face[] = [];
  for (let q = 0; q < 4; q++) {
    const [c, s] = [[1, 0], [0, 1], [-1, 0], [0, -1]][q];
    const put = (x: number, y: number, bx: number, by: number, z: number, k: number) => corners.push([x * c - y * s, x * s + y * c, bx * c - by * s, bx * s + by * c, z, k]);
    const i = corners.length;
    put(-0.5, -0.5, -0.46, -0.46, 0.2, q);
    put(-1, -1, -0.04, -0.02, 0.34, q);
    put(0, -1, 0.04, -0.94, 0.3, q);
    put(1, -1, 1, -1, -0.12, q);
    faces.push([i, i + 1, i + 2], [0, i, i + 2], [0, i + 2, i + 3]);
  }
  return sheetOf(corners, faces);
})();

/** The four corners of it are its head, its tail and its wings, the way they always are. */
const CRANE: Sheet = sheetOf(
  [
    [0, 0, 0, 0.44, 0.24, 0],
    [-1, -1, 1.32, -0.62, 0, 1],
    [-0.5, -1, 0.98, -0.98, 0.04, 1],
    [0, -1, 0.44, -0.06, 0.12, 2],
    [1, -1, -0.2, -1.2, 0.5, 0],
    [1, 0, -0.5, 0.02, 0.12, 2],
    [1, 1, -1.22, -0.7, 0, 3],
    [0, 1, -0.46, 0.2, -0.1, 3],
    [-1, 1, 0.1, -1.2, -0.5, 0],
    [-1, 0, 0.46, 0.16, -0.1, 2],
    [-1, -0.5, 0.86, -0.7, -0.04, 1],
    [1, -0.5, -0.6, -0.62, 0.4, 0],
    [-1, 0.5, 0.42, -0.62, -0.4, 0],
  ],
  [[1, 2, 10], [2, 3, 10], [3, 9, 10], [3, 0, 9], [3, 4, 0], [4, 11, 0], [11, 5, 0], [5, 6, 0], [6, 7, 0], [7, 8, 0], [8, 12, 0], [12, 9, 0]],
);

/** A head, two hands to hold, and a skirt. */
const DOLL: Sheet = (() => {
  const half: Corner[] = [
    [-0.4, -1, -0.32, -0.92, 0.05, 2],
    [-0.6, -1, -0.24, -0.42, 0.05, 2],
    [-0.25, -0.55, -0.13, -0.5, 0.1, 2],
    [-1, -1, -1, -0.38, 0, 1],
    [-1, 0, -0.17, 0, 0.05, 1],
    [-1, 1, -0.68, 0.86, 0, 0],
  ];
  const faces: Face[] = [[0, 5, 3], [3, 5, 4], [6, 4, 7], [4, 5, 7], [5, 1, 7], [7, 1, 8], [1, 2, 8]];
  return sheetOf([[0, -1, 0, -1.22, 0.1, 2], [0, 0, 0, -0.02, 0.3, 1], [0, 1, 0, 0.74, 0.35, 0], ...half, ...across(half, false)], [[0, 5, 11], [5, 1, 11], ...both(faces, 3, 6)]);
})();

export const SHEETS: Record<Kind, Sheet> = { dart: DART, frog: FROG, pinwheel: PINWHEEL, crane: CRANE, dolls: DOLL };
/** Half a side of the square each was. */
export const SIZES: Record<Kind, number> = { dart: 34, frog: 30, pinwheel: 32, crane: 36, dolls: 28 };

/** How each holds itself, this instant. `i` is which, if there are several of it. */
export function pose(f: Foe, alpha: number, i = 0): V3[] {
  return POSES[f.kind](f, alpha, i);
}

const POSES: Record<Kind, (f: Foe, alpha: number, i: number) => V3[]> = {
  /** Wings up a little from the keel, and then the whole of it banked, tipped and turned round. */
  dart(f, alpha) {
    const flap = 0.22 + clamp(Math.abs(f.vy) / 900) * 0.25 + Math.sin(f.age * 9) * 0.05;
    const [cr, sr] = [Math.cos(f.roll), Math.sin(f.roll)];
    const nose = lerp(f.pa, f.a, alpha);
    const [cp, sp] = [Math.cos(nose), Math.sin(nose)];
    const yaw = Math.acos(clamp((f.yaw + 1) / 2) * 2 - 1);
    const [cy, sy] = [Math.cos(yaw), Math.sin(yaw)];
    const [ce, se] = [Math.cos(0.8), Math.sin(0.8)];
    return DART.bent.map(([x, y, low]): V3 => {
      const out = Math.max(0, Math.abs(y) - 0.2);
      // The wingtips are behind the rest of it, in everything it does.
      const z = (Math.min(0.2, Math.abs(y)) - 0.2) * 2.3 + out * flap + low * 0.6;
      const w = Math.sign(y) * (out + Math.min(0.2, Math.abs(y)) * 0.2);
      const [y1, z1] = [w * cr - z * sr, w * sr + z * cr];
      const [x2, z2] = [x * cp - z1 * sp, x * sp + z1 * cp];
      const [x3, y3] = [x2 * cy - y1 * sy, x2 * sy + y1 * cy];
      return [x3, y3 * se - z2 * ce, y3 * ce + z2 * se];
    });
  },

  /** Down on its feet, however tall it is being, and its back legs stay behind when it goes. */
  frog(f) {
    const flying = f.mode === 2;
    const k = 1 - f.sq;
    const wide = 1 + f.sq * 0.5;
    return FROG.bent.map(([x, y, z]): V3 => {
      const foot = clamp((y - 0.1) / 0.7);
      const lag = flying ? foot * clamp(Math.abs(f.vy) / 700) : 0;
      return [x * lerp(1, wide, 1) * (1 - lag * 0.45) - f.vx * 0.0009 * lag, 0.8 - (0.8 - y) * k + lag * Math.sign(-f.vy) * 0.5, z];
    });
  },

  /** Round and round, and turned towards wherever it is going to blow. */
  pinwheel(f, alpha) {
    const a = lerp(f.pa, f.a, alpha);
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const [cr, sr] = [Math.cos(f.roll), Math.sin(f.roll)];
    const thin = 0.74;
    return PINWHEEL.bent.map(([x, y, z]): V3 => {
      const [x1, y1] = [x * c - y * s, x * s + y * c];
      // Foreshortened along the way it is facing, and the middle of it stands out that way.
      const u = (x1 * cr + y1 * sr) * thin + z * 0.62;
      const v = -x1 * sr + y1 * cr;
      return [u * cr - v * sr, u * sr + v * cr, z * thin - (x1 * cr + y1 * sr) * 0.62];
    });
  },

  /** Wings up, wings down, or both of them round the front of whatever it is sitting on. */
  crane(f) {
    const held = f.mode === 1 ? clamp(-f.roll * 1.6 - 0.2) : 0;
    const nag = f.gag > 0 ? Math.sin(f.age * 30) * 0.08 : 0;
    const out = f.gag > 0 ? 0.2 : 0;
    const yaw = Math.abs(f.yaw) < 0.25 ? 0.25 * Math.sign(f.yaw || 1) : f.yaw;
    return CRANE.bent.map(([x, y, z], i): V3 => {
      const near = i === 4 || i === 11 ? 1 : i === 8 || i === 12 ? -1 : 0;
      if (near) {
        // The tip of a wing is always a little behind the middle of it.
        const tip = i < 10;
        const [w, long] = tip ? [f.a, 1.3] : [f.roll, 0.72];
        const flap: V3 = [x - 0.1, 0.05 - Math.sin(w * 1.1 + 0.15) * long, near * (0.2 + Math.cos(w) * long * 0.6)];
        const hug: V3 = tip ? [near * -0.26, 1.42, 0.75] : [near * -0.86, 0.72 + f.sq * 0.5, 0.5];
        [x, y, z] = [lerp(flap[0], hug[0], held), lerp(flap[1], hug[1], held), lerp(flap[2], hug[2], held)];
      }
      if (i === 1 || i === 2 || i === 10) {
        x += out + nag;
        y += Math.sin(f.age * 2.3) * 0.05 + out * 0.5 - nag * 0.6;
      }
      if (i === 6) y += Math.sin(f.age * 2.3 - 1) * 0.07 + nag * 1.6;
      return [x * yaw * (1 + f.sq * 0.3), 0.44 - (0.44 - y) * (1 - f.sq * 0.6), z];
    });
  },

  /** Arms out to whoever is on either side, skirt swinging out behind. */
  dolls(f, _, i) {
    const me = f.dolls[i];
    const [prev, next] = [f.dolls[i - 1], f.dolls[i + 1]];
    const u = SIZES.dolls;
    const tilt = lean(f, i);
    const [c, s] = [Math.cos(-tilt), Math.sin(-tilt)];
    /** Half way to them, as far as it will stretch; with nobody there it is a hand held out, feeling about. */
    const hand = (to: typeof me | undefined, d: number): [number, number] => {
      if (!to) return [d * 0.98, -0.42 + Math.sin(f.age * (f.hp === 1 ? 14 : 3) + d) * 0.24];
      const [hx, hy] = [(to.x - me.x) / 2 / u, (to.y - me.y) / 2 / u];
      const long = Math.min(1, 2.4 / (Math.hypot(hx, hy) || 1)) * 1.02;
      return [(hx * c - hy * s) * long, (hx * s + hy * c) * long - 0.1 * (1 - long)];
    };
    // Whichever of them is to its left has its left hand.
    const flip = next ? next.x < me.x : !!prev && prev.x > me.x;
    const [left, right] = flip ? [hand(next, -1), hand(prev, 1)] : [hand(prev, -1), hand(next, 1)];
    const swing = clamp(Math.abs(f.arm - 50) / 70) * 0.25;
    return DOLL.bent.map(([x, y, z], k): V3 => {
      if (k === 6) return [left[0], left[1], z];
      if (k === 12) return [right[0], right[1], z];
      const low = clamp(y / 0.8);
      return [x * (1 + f.sq * 0.4) + low * Math.sin(f.age * 5 + i) * 0.08, 0.86 - (0.86 - y) * (1 - f.sq * 0.6) + low * swing * 0.4, z];
    });
  },
};

/** Dolls hang outwards from the middle when they are going fast enough. */
function lean(f: Foe, i: number): number {
  const d = f.dolls[i];
  const fast = clamp((f.arm - 58) / 60);
  return clamp(Math.abs(d.x - f.x) / 60) * Math.sign(d.x - f.x) * -0.5 * fast + Math.sin(f.age * 2.6 + i * 2) * 0.09;
}

export function foe(ctx: Ctx, g: Game, f: Foe, alpha: number): void {
  // The first of them lays out what any of them is about to do, so that nobody is underneath it.
  if (f === g.foes[0]) for (const o of g.foes) if (o.tell > 0 && o.path.length) lane(ctx, g, { pts: straightUp(o) ? o.path.slice(0, 11) : o.path, w: o.wide }, o.tell, o.tell >= LOCK);
  const spots = bodies(f);
  const color = f.flash > 0 ? BONE : RED;
  const gap = mix(g.theme.field, g.theme.wall, 0.6);
  const lag: [number, number] = [(f.px - f.x) * (1 - alpha), (f.py - f.y) * (1 - alpha)];
  if (f.age < BIRTH) {
    const u = 1 - clamp((f.age - 0.12) / (BIRTH - 0.2));
    // Falling, and turning over as it goes, and it can see what is coming.
    unfolding(ctx, SHEETS[f.kind], pose(f, 1), f.x + lag[0], f.y + lag[1], { u, size: SIZES[f.kind] * lerp(1, 0.6, easeOut(u)), spin: u * 4 * f.way, gap, scared: true, look: [f.homeX > f.x ? 0.6 : -0.6, 0.5] });
    return;
  }
  spots.forEach(([x0, y0], i) => {
    const [x, y] = f.dolls[i] ? [lerp(f.dolls[i].px, x0, alpha), lerp(f.dolls[i].py, y0, alpha)] : [x0 + lag[0], y0 + lag[1]];
    halo(ctx, x, y, f.r * 3, RED, 0.16);
    if (f.kind === "pinwheel") stick(ctx, g, f, x, y);
    if (f.tail) streamer(ctx, f, color);
    ctx.save();
    ctx.translate(x, y);
    if (f.kind === "dolls") ctx.rotate(lean(f, i));
    const at = pose(f, alpha, i);
    if (f.tell > 0) shiver(ctx, f);
    paper(ctx, SHEETS[f.kind], at, SIZES[f.kind], color, gap);
    const [dx, dy] = [g.player.x - x, g.player.y - y];
    const d = Math.hypot(dx, dy) || 1;
    FACES[f.kind](ctx, f, at, [dx / d, dy / d], i);
    ctx.restore();
    if (f.kind === "pinwheel" && f.mode === 2) wind(ctx, f, x, y);
  });
}

/** Nowhere to go but where it is. It is the same way down again, so one of them will do. */
const straightUp = (f: Foe): boolean => f.kind === "frog" && f.path[0][0] === f.path[f.path.length - 1][0];

/** Something held as tight as it will go. */
function shiver(ctx: Ctx, f: Foe): void {
  if (f.tell > LOCK) ctx.translate(Math.sin(f.age * 90) * 1.6, 0);
}

interface Opening {
  u: number;
  size: number;
  spin: number;
  gap: RGB;
  scared: boolean;
  look: [number, number];
}

/** Part of the way between a square and whatever he made of it. The same picture for doing and undoing. */
export function unfolding(ctx: Ctx, s: Sheet, from: V3[], x: number, y: number, o: Opening): void {
  // Turned before it is lit, so that the light goes round it.
  const [c, q] = [Math.cos(o.spin), Math.sin(o.spin)];
  const at = undone(s, from, o.u).map(([px, py, pz]): V3 => [px * c - py * q, px * q + py * c, pz]);
  const clean = clamp((o.u - 0.25) / 0.65);
  ctx.save();
  ctx.translate(x, y);
  paper(ctx, s, at, o.size, RED, o.gap, clean);
  if (o.u > 0.8) {
    const wake = clamp((o.u - 0.8) / 0.2);
    ctx.rotate(o.spin);
    eyes(ctx, 0, 0, o.size / 20, o.look[0], o.look[1], wake * (o.scared ? 1.35 : 1), INK);
  }
  ctx.restore();
}

// --- faces -------------------------------------------------------------------------------------------------------

/** A round white with a dot that follows you. Closed, it is a line. `lid` is how far the top of it is down, and how that leans. */
function bead(ctx: Ctx, x: number, y: number, r: number, look: readonly [number, number], open: number, white: RGB, tilt = 0): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = css(INK, 0.55);
  ctx.beginPath();
  ctx.ellipse(0, 0, r + 1.6, Math.max(1.6, r * Math.min(1, open)) + 1.6, 0, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, 0, r, Math.max(1.5, r * Math.min(1, open)), 0, 0, TAU);
  ctx.fillStyle = css(white);
  ctx.fill();
  if (open > 0.35) {
    ctx.fillStyle = css(INK);
    disc(ctx, look[0] * r * 0.42, look[1] * r * 0.42 * Math.min(1, open), r * (open > 1 ? 0.36 : 0.5));
    ctx.fill();
  }
  if (tilt) {
    // A brow, and what it thinks of you.
    ctx.rotate(tilt);
    ctx.fillStyle = css(mix(RED, INK, 0.45));
    ctx.fillRect(-r * 1.25, -r * 1.35, r * 2.5, r * 0.75);
  }
  ctx.restore();
}

/** Everybody blinks, and never two together. */
const blinks = (f: Foe, i = 0): number => ((f.age + i * 0.9 + f.homeX * 0.013) % 2.7 < 0.1 ? 0.1 : 1);
const mood = (f: Foe): RGB => (f.tell > 0 ? mix(BONE, AMBER, clamp(f.tell * 3)) : BONE);

type Paint = (ctx: Ctx, f: Foe, at: V3[], look: [number, number], i: number) => void;
const FACES: Record<Kind, Paint> = {
  dart(ctx, f, at, look) {
    const [a, b] = [at[0], at[2]];
    const s = SIZES.dart;
    bead(ctx, lerp(a[0], b[0], 0.95) * s, (lerp(a[1], b[1], 0.95) - 0.06) * s, 5.2, look, f.mode === 1 ? 0.62 : f.mode === 2 ? 1.1 : blinks(f), mood(f), f.mode ? 0.28 * f.way : 0);
  },
  frog(ctx, f, at, look) {
    const s = SIZES.frog;
    const open = f.mode === 3 ? 0.1 : f.mode === 1 ? 0.75 : f.mode === 2 ? 1.2 : blinks(f);
    for (const [k, d] of [[3, 1], [9, -1]]) bead(ctx, (at[k][0] + d * 0.12) * s, (at[k][1] + 0.3 * (1 - f.sq)) * s, 7.5, look, open, mood(f), f.mode === 1 ? 0.35 * d : 0);
    // As wide as it is, and turned down at the ends.
    const y = (at[2][1] - 0.18 * (1 - f.sq)) * s;
    ctx.strokeStyle = css(mix(RED, INK, 0.7));
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-11, y);
    ctx.quadraticCurveTo(0, y + (f.mode === 2 ? 8 : -4), 11, y);
    ctx.stroke();
  },
  pinwheel(ctx, f, at, look) {
    const [x, y] = [at[0][0] * SIZES.pinwheel, at[0][1] * SIZES.pinwheel];
    // Giddy: it is still going round in there.
    const seen: [number, number] = f.mode === 3 ? [Math.cos(f.t * 11), Math.sin(f.t * 11)] : look;
    bead(ctx, x, y, 9, seen, f.mode === 1 ? 1 - f.tell * 0.5 : f.mode === 2 ? 0.3 : blinks(f), mood(f));
  },
  crane(ctx, f, at, look) {
    const s = SIZES.crane;
    const [h, b, n] = [at[1], at[2], at[10]];
    if (f.gag > 0 && f.mode === 1) {
      // The lower half of a beak, and what is in it.
      const wag = Math.sin(f.age * 38) * 3;
      ctx.fillStyle = css(mix(RED, INK, 0.45));
      ctx.beginPath();
      ctx.moveTo(n[0] * s, n[1] * s);
      ctx.lineTo(h[0] * s * 0.94, h[1] * s + 9);
      ctx.lineTo(lerp(n[0], h[0], 0.4) * s, lerp(n[1], h[1], 0.4) * s);
      ctx.fill();
      ctx.strokeStyle = css(mix(RED, BONE, 0.55));
      ctx.lineWidth = 3.4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(lerp(n[0], h[0], 0.4) * s, lerp(n[1], h[1], 0.4) * s + 3);
      ctx.lineTo(h[0] * s * 1.06, h[1] * s + 5 + wag);
      ctx.stroke();
    }
    bead(ctx, (h[0] * 0.24 + b[0] * 0.44 + n[0] * 0.32) * s, (h[1] * 0.24 + b[1] * 0.44 + n[1] * 0.32) * s, 5, look, f.mode === 2 ? 1.3 : f.gag > 0 ? 0.3 : blinks(f), BONE, f.mode === 1 && f.gag <= 0 ? 0.3 * f.way : 0);
  },
  dolls(ctx, f, at, look, i) {
    const s = SIZES.dolls;
    const [x, y] = [at[0][0] * s, (at[0][1] + 0.42) * s];
    const open = f.mode === 2 ? 0.15 : f.hp === 1 ? 1.3 : blinks(f, i);
    // With one of them gone the others look round for it.
    const seen: [number, number] = f.hp < 3 && f.mode === 3 ? [Math.sin(f.t * 5 + i * 2), -0.2] : look;
    for (const d of [-1, 1]) {
      ctx.fillStyle = css(mood(f));
      const h = Math.max(1.6, 6.5 * open);
      ctx.fillRect(x + d * 3.6 + seen[0] * 1.8 - 1.6, y + seen[1] * 1.6 - h / 2, 3.2, h);
    }
    ctx.strokeStyle = css(mood(f), 0.9);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    if (f.mode === 1 || f.mode === 2) ctx.arc(x + seen[0] * 1.8, y + 5, 2.6, 0, Math.PI);
    else ctx.arc(x + seen[0] * 1.8, y + 8.5, 2.6, Math.PI, TAU);
    ctx.stroke();
  },
};

// --- what they trail ---------------------------------------------------------------------------------------------

/** A strip of the same paper, tied on, and always a little behind. */
function streamer(ctx: Ctx, f: Foe, color: RGB): void {
  const { x, y } = f.tail!;
  ctx.lineCap = "round";
  for (const [w, c] of [[3.4, mix(color, INK, 0.35)], [2, mix(color, BONE, 0.3)]] as const) {
    ctx.strokeStyle = css(c);
    ctx.lineWidth = w;
    ctx.beginPath();
    f.tail!.trace(ctx);
    ctx.stroke();
  }
  if (f.kind !== "dart") return;
  // Bows, like a kite.
  ctx.fillStyle = css(color);
  for (const i of [2, 4]) {
    const a = Math.atan2(y[i] - y[i - 1], x[i] - x[i - 1]);
    const [c, s] = [Math.cos(a) * 3, Math.sin(a) * 3];
    ctx.beginPath();
    ctx.moveTo(x[i] - s * 2 - c, y[i] + c * 2 - s);
    ctx.lineTo(x[i] - s * 2 + c, y[i] + c * 2 + s);
    ctx.lineTo(x[i] + s * 2 - c, y[i] - c * 2 - s);
    ctx.lineTo(x[i] + s * 2 + c, y[i] - c * 2 + s);
    ctx.fill();
  }
}

/** Pushed into the ground, or whatever there is, and it bends when it blows. */
function stick(ctx: Ctx, g: Game, f: Foe, x: number, y: number): void {
  const foot = Math.max(y + 60, g.arena.groundAt(f.homeX) ?? 1000);
  for (const [w, c, d] of [[7, mix(INK, g.theme.wall, 0.4), 2], [4.4, mix(BONE, g.theme.slab, 0.45), 0]] as const) {
    ctx.strokeStyle = css(c);
    ctx.lineWidth = w;
    ctx.lineCap = "butt";
    ctx.beginPath();
    ctx.moveTo(x + d, y);
    ctx.quadraticCurveTo(f.homeX + d, y + 60, f.homeX + d, foot);
    ctx.stroke();
  }
}

/** You can see it go: long curls of it, and scraps in it. */
function wind(ctx: Ctx, f: Foe, x: number, y: number): void {
  const k = Math.min(1, f.t * 4, (1.6 - f.t) * 3);
  if (k <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(f.roll);
  ctx.lineCap = "round";
  for (let i = 0; i < 7; i++) {
    const run = (f.t * 1.5 + i * 0.37) % 1;
    const from = 50 + run * 470;
    const long = 130 * Math.sin(run * Math.PI);
    const o = (i - 3) * 19;
    ctx.strokeStyle = css(BONE, 0.42 * k * Math.sin(run * Math.PI));
    ctx.lineWidth = 2 + (i % 3);
    ctx.beginPath();
    for (let q = 0; q <= 6; q++) ctx.lineTo(from + (q / 6) * long, o + wander(i * 7 + f.t * 3 + q * 0.4) * 9);
    ctx.stroke();
  }
  ctx.restore();
}
