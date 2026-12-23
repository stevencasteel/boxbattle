import { TAU, clamp, overshoot } from "@/engine/math";
import type { Instrument } from "@/game/bells/instruments";
import { BONE, INK, css, mix, type RGB, type Theme } from "@/game/palette";
import { FLOOR, L, R, SIZE, T } from "@/game/tuning";
import { HEART } from "@/game/world/wards";
import { wander } from "@/engine/noise";
import { blob, box, cut, gouge, halo, ink, over } from "@/art/paper/ink";
import { isDay } from "./scenery";
import { disc, type Ctx } from "@/art/paper/pen";

/**
 * The thing in the scene that fills up as you play. Ten of them, each with its own way of arriving, of
 * waiting, and of being lit. They hang between the scenery and the fight, and never get in front of it.
 */
interface Piece {
  i: number;
  n: number;
  x: number;
  y: number;
  /** 0 dark, 1 lit; and how recently it was struck. */
  on: number;
  hit: number;
  /** Knocked about. */
  jolt: number;
  /** 0 not here yet, 1 in place. */
  t: number;
}
interface Kit {
  ctx: Ctx;
  th: Theme;
  hue: RGB;
  time: number;
  /** Card nobody has lit, its light side and its dark side. */
  body: RGB;
  lit: RGB;
  dim: RGB;
  glow: number;
  /** How hard the hatching is cut. */
  hatch: number;
}

/** Seconds since it was struck: `hit` dies away at a known rate, so it is also a clock. */
const since = (p: Piece): number => (p.hit > 1e-12 ? -Math.log(Math.min(1, p.hit)) / 7 : 9);
/** To and fro since then, `beats` radians a second, dying away. Never starts with a jump. */
const ring = (p: Piece, beats: number, fade: number): number => {
  const t = since(p);
  return t > 6 / fade ? 0 : Math.sin(t * beats) * Math.exp(-t * fade);
};

const paint = (k: Kit, p: Piece, base = k.body): RGB => mix(mix(base, k.hue, p.on * 0.52), BONE, p.hit * 0.34);

/** Laid on what is behind it. */
function shadow(ctx: Ctx, trace: () => void, alpha: number, dx = 7, dy = 11): void {
  ctx.save();
  ctx.translate(dx, dy);
  ctx.beginPath();
  trace();
  ctx.fillStyle = `rgb(0 0 0 / ${alpha})`;
  ctx.fill();
  ctx.restore();
}

function part(k: Kit, trace: () => void, color: RGB, wear = 0.42): void {
  const { ctx } = k;
  shadow(ctx, trace, isDay(k.th) ? 0.09 : 0.26);
  ctx.beginPath();
  trace();
  ink(ctx, color, isDay(k.th) ? wear * 0.5 : wear);
}

/** What a pipe has to say for itself: three rings of paper steam, one after another. */
function puffs(k: Kit, p: Piece, top: number): void {
  const { ctx } = k;
  const t = since(p);
  if (t > 1.7) return;
  for (let i = 0; i < 3; i++) {
    const u = (t - i * 0.13) / 1.2;
    if (u <= 0 || u >= 1) continue;
    const y = top - 14 - (1 - (1 - u) ** 2) * (150 - i * 30);
    const r = 20 + u * 38 - i * 3;
    ctx.beginPath();
    ctx.ellipse(p.x + wander(i * 5 + u * 2 + p.i) * 16, y, r, r * 0.42, wander(p.i + i * 3 + u) * 0.3, 0, TAU);
    ctx.strokeStyle = css(mix(k.hue, BONE, 0.3), (1 - u) * 0.75);
    ctx.lineWidth = 11 * (1 - u) + 2;
    ctx.stroke();
  }
}

/** The light down one side of something round: a few long strokes, not a stripe. */
function shine(ctx: Ctx, x: number, y: number, h: number, w: number, color: RGB, seed: number): void {
  ctx.fillStyle = css(color, 0.62);
  ctx.beginPath();
  for (let i = 0, at = y; at < y + h; i++) {
    const len = Math.min(y + h - at, 90 + (wander(seed * 7 + i * 2.7) + 1) * 90);
    gouge(ctx, x + wander(seed * 3 + i) * w * 0.4, at, Math.PI / 2, len, w * (0.8 + wander(i * 5 + seed) * 0.3), 1);
    at += len + 12;
  }
  ctx.fill();
}

type Draw = (k: Kit, p: Piece[]) => void;

const SHAPES: Record<Instrument["ward"]["shape"], Draw> = {
  /** Organ pipes, as tall as they sound. */
  pipes(k, ps) {
    const { ctx } = k;
    for (const p of ps) {
      const w = Math.min(118, (R - L) / p.n - 12);
      const x = p.x - w / 2;
      const top = p.y - ring(p, 19, 4.5) * 40 + p.jolt + (1 - p.t) * (SIZE - p.y + 60);
      puffs(k, p, top);
      const c = paint(k, p);
      part(k, () => cut(ctx, box(x, top, w, SIZE - top + 40), 2, p.i * 5 + 3), c);
      // Round: light down one side, and shade down the other.
      shine(ctx, x + w * 0.15, top + 22, SIZE - top, w * 0.055, mix(c, BONE, 0.34), p.i);
      ctx.beginPath();
      ctx.rect(x + w * 0.58, top, w * 0.42, SIZE);
      over(ctx, "shade", 0.5 * k.hatch);
      // The lip, and the mouth it speaks out of.
      ctx.beginPath();
      cut(ctx, box(x - 5, top - 4, w + 10, 15), 1.4, p.i + 9);
      ink(ctx, mix(mix(k.lit, k.hue, p.on), BONE, p.hit * 0.6), 0.25);
      ctx.fillStyle = css(mix(k.dim, k.hue, p.on * 0.24 + p.hit * 0.4));
      ctx.beginPath();
      ctx.moveTo(x + w * 0.24, 812);
      ctx.quadraticCurveTo(p.x, 824, x + w * 0.76, 812);
      ctx.lineTo(x + w * 0.64, 770);
      ctx.quadraticCurveTo(p.x, 758, x + w * 0.36, 770);
      ctx.fill();
      halo(ctx, p.x, top + 10, 130 + p.hit * 60, k.hue, (p.on * 0.32 + p.hit * 0.4) * k.glow);
    }
  },

  /** They wax. */
  moons(k, ps) {
    const { ctx } = k;
    for (const p of ps) {
      const r = Math.min(62, 340 / p.n) * (0.4 + 0.6 * p.t) * (1 + p.hit * 0.12);
      const y = p.y + p.jolt * 0.6 + Math.sin(k.time * 0.7 + p.i * 1.3) * 4 + ring(p, 14, 3.4) * 16;
      // Struck, it goes round twice on its thread, and slows.
      const spin = Math.cos((1 - Math.exp(-since(p) * 2.6)) * TAU * 2) * 0.98 + 0.02;
      ctx.globalAlpha = clamp(p.t * 1.4);
      halo(ctx, p.x, y, r * 3.1, k.hue, (p.on * 0.42 + p.hit * 0.35) * k.glow);
      ctx.strokeStyle = css(k.lit, 0.55);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x, y - r);
      ctx.lineTo(p.x, y - r - 700);
      ctx.stroke();
      ctx.save();
      ctx.translate(p.x, 0);
      ctx.scale(spin, 1);
      ctx.translate(-p.x, 0);
      part(k, () => blob(ctx, p.x, y, r, 2, p.i + 4), k.body);
      ctx.beginPath();
      blob(ctx, p.x, y, r, 2, p.i + 4);
      ctx.clip();
      // The bright side, coming round.
      const bright = mix(mix(k.lit, k.hue, 0.2 + p.on * 0.5), BONE, p.on * 0.22 + p.hit * 0.4);
      const phase = 0.2 + 0.8 * p.on;
      ctx.beginPath();
      ctx.arc(p.x, y, r + 3, Math.PI / 2, -Math.PI / 2);
      ctx.ellipse(p.x, y, Math.abs(1 - phase * 2) * (r + 3), r + 3, 0, -Math.PI / 2, Math.PI / 2, phase < 0.5);
      ink(ctx, bright, 0.5);
      ctx.fillStyle = css(k.dim, 0.24);
      for (const [a, d, s] of [
        [2.6, 0.5, 0.2],
        [3.7, 0.36, 0.13],
        [0.6, 0.44, 0.24],
        [5.2, 0.62, 0.12],
      ] as const) {
        disc(ctx, p.x + Math.cos(a + p.i) * r * d, y + Math.sin(a + p.i) * r * d, r * s);
        ctx.fill();
      }
      ctx.restore();
      ctx.globalAlpha = 1;
    }
  },

  /** Paper, on strings. */
  lanterns(k, ps) {
    const { ctx } = k;
    for (const p of ps) {
      const s = Math.min(1, 6.4 / p.n);
      const len = p.y - T;
      const a = Math.sin(k.time * 0.9 + p.i * 1.7) * 0.025 + p.jolt * 0.006 + ring(p, 5.4, 1.1) * 0.24 * (p.i % 2 ? 1 : -1);
      ctx.save();
      ctx.translate(p.x, T - (1 - p.t) * (len + 120));
      ctx.rotate(a);
      ctx.strokeStyle = css(k.dim, 0.9);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, len - 40 * s);
      ctx.stroke();
      ctx.translate(0, len);
      ctx.scale(s * (1 + p.hit * 0.1), s * (1 - p.hit * 0.06));
      halo(ctx, 0, 0, 170, k.hue, (p.on * 0.44 + p.hit * 0.36) * k.glow);
      if (p.on > 0.02) {
        // What it throws on whatever is behind it, which swings when it does.
        ctx.fillStyle = css(k.hue, p.on * (0.09 + 0.02 * Math.sin(k.time * 7 + p.i * 3)) * k.glow);
        for (const w of [150, 105]) {
          ctx.beginPath();
          ctx.moveTo(-18, 40);
          ctx.lineTo(-w, 330);
          ctx.quadraticCurveTo(0, 370, w, 330);
          ctx.lineTo(18, 40);
          ctx.fill();
        }
      }
      const c = paint(k, p);
      part(k, () => blob(ctx, 0, 0, 50, 1.4, p.i + 2, 0.92), c, 0.36);
      ctx.save();
      ctx.beginPath();
      blob(ctx, 0, 0, 50, 1.4, p.i + 2, 0.92);
      ctx.clip();
      ctx.beginPath();
      ctx.rect(8, -60, 60, 120);
      over(ctx, "shade", 0.4 * k.hatch);
      ctx.strokeStyle = css(mix(c, k.dim, 0.6), 0.7);
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let r = -3; r <= 3; r++)
        ctx.ellipse(0, 0, Math.abs(r) * 16 + 1, 47, 0, r < 0 ? Math.PI / 2 : -Math.PI / 2, r < 0 ? Math.PI * 1.5 : Math.PI / 2);
      ctx.stroke();
      ctx.restore();
      for (const y of [-50, 42]) {
        ctx.beginPath();
        cut(ctx, box(-20, y, 40, 9), 1, y + p.i);
        ink(ctx, k.dim, 0.2);
      }
      ctx.fillStyle = css(k.dim);
      ctx.fillRect(-1.5, 50, 3, 26);
      ctx.restore();
    }
  },

  /** Somebody has come home. */
  windows(k, ps) {
    const { ctx } = k;
    for (const p of ps) {
      const w = Math.min(122, ((R - L) / p.n) * 0.86);
      const y = p.y + p.jolt * 0.5 + (1 - p.t) * (SIZE - p.y + 160);
      const top = y - w * 0.62;
      const wall = mix(k.body, k.dim, 0.35);
      part(
        k,
        () =>
          cut(
            ctx,
            [
              [p.x - w / 2, top],
              [p.x, top - w * 0.72],
              [p.x + w / 2, top],
              [p.x + w / 2, SIZE + 40],
              [p.x - w / 2, SIZE + 40],
            ],
            2,
            p.i * 3 + 1
          ),
        wall
      );
      ctx.beginPath();
      ctx.rect(p.x, top, w / 2, SIZE);
      over(ctx, "shade", 0.45 * k.hatch);
      // Tiles on the roof of it.
      ctx.beginPath();
      cut(
        ctx,
        [
          [p.x - w * 0.6, top + 4],
          [p.x, top - w * 0.8],
          [p.x + w * 0.6, top + 4],
        ],
        1.6,
        p.i + 20
      );
      ink(ctx, k.dim, 0.2);
      halo(ctx, p.x, y, w * 1.7, k.hue, (p.on * 0.4 + p.hit * 0.4) * k.glow);
      const a = w * 0.21;
      const h = w * 0.36;
      const arch = (q: number) => {
        ctx.moveTo(p.x - a - q, y + h + q);
        ctx.lineTo(p.x - a - q, y - h * 0.3);
        ctx.quadraticCurveTo(p.x - a - q, y - h - q, p.x, y - h - q * 1.6);
        ctx.quadraticCurveTo(p.x + a + q, y - h - q, p.x + a + q, y - h * 0.3);
        ctx.lineTo(p.x + a + q, y + h + q);
        ctx.closePath();
      };
      ctx.beginPath();
      arch(7);
      ink(ctx, mix(k.lit, k.hue, p.on * 0.3), 0.3);
      ctx.beginPath();
      arch(0);
      ink(ctx, mix(mix(k.dim, k.hue, p.on * 0.86), BONE, p.hit * 0.6 + p.on * 0.16), 0.3);
      if (p.on > 0.02) {
        // Whoever it is comes to look, and jumps when you ring.
        const s = a * (0.62 + (p.i % 3) * 0.16);
        const t = since(p);
        const hop = t < 1.6 ? Math.abs(Math.sin(t * 5.9)) * Math.exp(-t * 1.5) * h * 0.7 : 0;
        const x = p.x + Math.sin(k.time * 0.6 + p.i * 2.3) * a * 0.62;
        ctx.save();
        ctx.beginPath();
        arch(0);
        ctx.clip();
        ctx.translate(x, y + h - s / 2 - hop + (1 - p.on) * h);
        ctx.rotate(Math.sin(k.time * 1.2 + p.i * 2.3) * 0.05);
        ctx.fillStyle = css(k.dim, 0.7);
        ctx.fillRect(-s / 2, -s / 2, s, s * 1.2);
        ctx.restore();
      }
      ctx.fillStyle = css(k.dim, 0.85);
      ctx.fillRect(p.x - 2, y - h, 4, h * 2);
      ctx.fillRect(p.x - a, y - 4, a * 2, 4);
    }
  },

  /** A harp with one string to a note. */
  harp(k, ps) {
    const { ctx } = k;
    const t = ps[0].t;
    const neck = (x: number) => 196 + 74 * Math.sin((x - 90) * 0.0052) - (1 - t) * 420;
    const board = (x: number) => 640 + (x - 60) * 0.3 + (1 - t) * 520;
    ctx.save();
    const bow = (dy: number) => {
      for (let x = -240; x <= 1240; x += 40) ctx.lineTo(x, neck(x) - 22 + dy);
      for (let x = 1240; x >= -240; x -= 40) ctx.lineTo(x, neck(x) + 20 + dy + wander(x) * 2);
      ctx.closePath();
    };
    part(k, () => bow(0), k.body);
    const sound = () => {
      for (let x = -252; x <= 1252; x += 47) ctx.lineTo(x, board(x) + wander(x * 0.7) * 2);
      ctx.lineTo(1252, board(1252) + 80);
      ctx.lineTo(-252, board(-252) + 40);
      ctx.closePath();
    };
    part(k, sound, k.body);
    ctx.beginPath();
    sound();
    over(ctx, "shade", 0.45 * k.hatch);
    ctx.lineCap = "round";
    for (const p of ps) {
      const y0 = neck(p.x) + 6;
      const y1 = board(p.x) + 12;
      // Pulled to one side and let go: how wide it is swinging, and where it is just now.
      const wide = 30 * Math.exp(-since(p) * 1.9) + p.on * 1.6;
      const hum = wide * Math.sin(k.time * 74 + p.i);
      const swell = (q: number) => Math.sin(q * Math.PI) + 0.34 * Math.sin(q * TAU) * Math.sin(k.time * 31);
      halo(ctx, p.x, p.y, 120 + p.hit * 50, k.hue, (p.on * 0.4 + p.hit * 0.4) * k.glow * t);
      if (wide > 2.4) {
        // Too quick to see: only the shape it makes in the air.
        ctx.fillStyle = css(mix(k.hue, BONE, 0.2), 0.12 + 0.2 * clamp(wide / 30));
        ctx.beginPath();
        for (const way of [1, -1])
          for (let q = 0; q <= 12; q++) {
            const u = way > 0 ? q / 12 : 1 - q / 12;
            ctx.lineTo(p.x + way * wide * swell(u), y0 + (y1 - y0) * u);
          }
        ctx.fill();
      }
      for (const [w, c, a] of [
        [9, k.dim, 0.35],
        [2.5 + p.on * 4, mix(mix(k.lit, k.hue, p.on), BONE, p.hit * 0.6), 0.75 + p.on * 0.25],
      ] as const) {
        ctx.strokeStyle = css(c, a);
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(p.x, y0);
        for (let q = 1; q < 14; q++) ctx.lineTo(p.x + hum * swell(q / 14), y0 + ((y1 - y0) * q) / 14);
        ctx.lineTo(p.x, y1);
        ctx.stroke();
      }
      for (const y of [y0, y1]) {
        disc(ctx, p.x, y, 7);
        ctx.fillStyle = css(mix(k.lit, k.hue, p.on));
        ctx.fill();
      }
      const b = (9 + p.on * 9 + p.hit * 10) * t;
      ctx.beginPath();
      blob(ctx, p.x + hum * 0.6, p.y, b, 1.2, p.i);
      ink(ctx, mix(mix(k.lit, k.hue, p.on), BONE, p.on * 0.3 + p.hit * 0.4), 0.25);
    }
    ctx.restore();
  },

  /** Shut until they are sung to. */
  blooms(k, ps) {
    const { ctx } = k;
    for (const p of ps) {
      const s = Math.min(1.15, 7 / p.n);
      const y = p.y + (1 - p.t) * (SIZE - p.y + 120);
      const lean = Math.sin(k.time * 0.8 + p.i * 2.1) * 9 + p.jolt * 0.7;
      const x = p.x + lean;
      const root = p.x + wander(p.i * 3.3) * 40;
      const stem = mix(k.body, k.dim, 0.3);
      ctx.strokeStyle = css(stem);
      ctx.lineWidth = 9 * s;
      ctx.beginPath();
      ctx.moveTo(root, SIZE + 20);
      ctx.quadraticCurveTo(root + (root - p.x), (SIZE + y) / 2 + 60, x, y);
      ctx.stroke();
      ctx.fillStyle = css(mix(k.body, k.lit, 0.3));
      for (const [f, d] of [
        [0.35, 1],
        [0.6, -1],
      ] as const) {
        ctx.beginPath();
        gouge(ctx, p.x + (root - p.x) * f, y + (SIZE - y) * f, -Math.PI / 2 + d * 0.9, 96 * s, 17 * s, d * 12);
        ctx.fill();
      }
      halo(ctx, x, y, 170 * s, k.hue, (p.on * 0.42 + p.hit * 0.4) * k.glow);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(lean * 0.008);
      ctx.scale(s, s);
      // All at once, and then a little too far.
      const open = Math.max(0.1, 0.16 + 0.84 * p.on + ring(p, 13, 3) * 0.42);
      const c = paint(k, p);
      for (const [n, len, wide, tone] of [
        [7, 74, 25, mix(c, k.dim, 0.22)],
        [6, 52, 21, c],
        [5, 32, 15, mix(c, BONE, 0.16 + p.on * 0.2)],
      ] as const) {
        for (let q = 0; q < n; q++) {
          // Folded up to a bud, or all the way out.
          const u = (q / (n - 1) - 0.5) * 2;
          const a =
            -Math.PI / 2 +
            Math.sin(k.time * 1.6 + q * 1.3 + p.i) * 0.03 +
            u * (0.34 + open * (n === 7 ? 2.5 : n === 6 ? 2.25 : 1.9)) * 0.98;
          ctx.beginPath();
          gouge(ctx, 0, 0, a, len * (0.86 + open * 0.24), wide * (0.7 + open * 0.3), 0);
          ink(ctx, tone, 0.4);
          ctx.strokeStyle = css(k.dim, 0.35);
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
      }
      disc(ctx, 0, 0, 9 + p.on * 5);
      ctx.fillStyle = css(mix(k.dim, BONE, p.on * 0.7));
      ctx.fill();
      const t = since(p);
      if (t < 1.5) {
        ctx.fillStyle = css(mix(k.hue, BONE, 0.5), 1 - t / 1.5);
        for (let q = 0; q < 7; q++) {
          const [a, far] = [-Math.PI / 2 + (q - 3) * 0.36, (1 - Math.exp(-t * 3)) * (90 + wander(q * 3 + p.i) * 40)];
          disc(ctx, Math.cos(a) * far, Math.sin(a) * far + t * t * 26, 3.6 - t * 1.6);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  },

  /** A round window, a petal to a note. */
  rose(k, ps) {
    const { ctx } = k;
    const t = ps[0].t;
    ctx.save();
    ctx.globalAlpha = clamp(t * 1.3);
    ctx.translate(HEART.x, HEART.y);
    ctx.scale(0.8 + 0.2 * t, 0.8 + 0.2 * t);
    ctx.rotate((1 - t) * 0.5 + ps[0].jolt * 0.0016);
    part(k, () => blob(ctx, 0, 0, 330, 3, 6), mix(k.body, k.dim, 0.5));
    ctx.beginPath();
    blob(ctx, 0, 0, 330, 3, 6);
    over(ctx, "shade", 0.3 * k.hatch);
    const { n } = ps[0];
    for (const p of ps) {
      const a = ((p.i + 0.5) / n) * TAU;
      const half = Math.PI / n;
      const c = mix(mix(k.body, mix(k.hue, k.th.tint, p.i % 2 ? 0.34 : 0), p.on * 0.66), BONE, p.hit * 0.4 + p.on * 0.06);
      const out = ring(p, 15, 3.6) * 26;
      const petal = (g: number) => {
        const [r0, r1] = [92 + g, 262 - g + out];
        const w = half * 0.9 - g / 220;
        ctx.moveTo(Math.sin(a) * r0, -Math.cos(a) * r0);
        ctx.quadraticCurveTo(Math.sin(a - w * 0.9) * 170, -Math.cos(a - w * 0.9) * 170, Math.sin(a - w) * r1, -Math.cos(a - w) * r1);
        ctx.quadraticCurveTo(Math.sin(a) * (r1 + 56), -Math.cos(a) * (r1 + 56), Math.sin(a + w) * r1, -Math.cos(a + w) * r1);
        ctx.quadraticCurveTo(Math.sin(a + w * 0.9) * 170, -Math.cos(a + w * 0.9) * 170, Math.sin(a) * r0, -Math.cos(a) * r0);
        ctx.closePath();
      };
      halo(ctx, Math.sin(a) * 205, -Math.cos(a) * 205, 150, k.hue, (p.on * 0.3 + p.hit * 0.4) * k.glow);
      ctx.beginPath();
      petal(0);
      ink(ctx, k.lit, 0.3);
      ctx.beginPath();
      petal(9);
      ink(ctx, c, 0.45);
      // Leading.
      ctx.strokeStyle = css(k.dim, 0.7);
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (const q of [150, 206]) ctx.arc(0, 0, q, a - Math.PI / 2 - half * 0.7, a - Math.PI / 2 + half * 0.7);
      ctx.stroke();
      disc(ctx, Math.sin(a + half) * 292, -Math.cos(a + half) * 292, 13);
      ctx.fillStyle = css(mix(k.body, k.hue, p.on * 0.6));
      ctx.fill();
    }
    ctx.beginPath();
    blob(ctx, 0, 0, 74, 2, 3);
    ink(ctx, k.lit, 0.3);
    ctx.beginPath();
    blob(ctx, 0, 0, 60, 2, 5);
    ink(ctx, mix(k.dim, k.hue, 0.5 * (ps.reduce((s, p) => s + p.on, 0) / n)), 0.4);
    ctx.restore();
  },

  /** Tubes on a rail. */
  chimes(k, ps) {
    const { ctx } = k;
    const drop = (1 - ps[0].t) * 700;
    ctx.beginPath();
    part(k, () => cut(ctx, box(L - 20, 108 - drop, R - L + 40, 24), 2.4, 6), k.body);
    ctx.beginPath();
    ctx.rect(L, 120 - drop, R - L, 12);
    over(ctx, "shade", 0.6 * k.hatch);
    for (const p of ps) {
      const w = Math.min(58, ((R - L) / p.n) * 0.52);
      const len = p.y - 110;
      ctx.save();
      ctx.translate(p.x, 132 - (1 - p.t) * 760);
      ctx.rotate(Math.sin(k.time * 0.8 + p.i) * 0.008 + p.jolt * 0.004 + ring(p, 7.5, 1.2) * 0.075 * (p.i % 2 ? 1 : -1));
      ctx.strokeStyle = css(k.lit, 0.8);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-w * 0.3, 0);
      ctx.lineTo(-w * 0.3, 36);
      ctx.moveTo(w * 0.3, 0);
      ctx.lineTo(w * 0.3, 36);
      ctx.stroke();
      const c = paint(k, p);
      halo(ctx, 0, len, 130, k.hue, (p.on * 0.44 + p.hit * 0.4) * k.glow);
      const tube = () => {
        cut(
          ctx,
          [
            [-w / 2, 34],
            [w / 2, 34],
            [w / 2, len + 24],
            [w * 0.3, len + 42],
            [-w * 0.3, len + 42],
            [-w / 2, len + 24],
          ],
          1.6,
          p.i * 4 + 2
        );
      };
      part(k, tube, c);
      ctx.save();
      ctx.beginPath();
      tube();
      ctx.clip();
      shine(ctx, -w * 0.28, 66, len - 60, w * 0.075, mix(c, BONE, 0.42), p.i);
      ctx.beginPath();
      ctx.rect(w * 0.08, 30, w, len + 20);
      over(ctx, "shade", 0.5 * k.hatch);
      for (const y of [48, len - 4]) {
        ctx.fillStyle = css(mix(k.dim, k.hue, p.on * 0.7), 0.8);
        ctx.fillRect(-w, y, w * 2, 7);
      }
      ctx.restore();
      ctx.restore();
    }
  },

  /** You join them up. It turns out to be him. */
  stars(k, ps) {
    const { ctx } = k;
    const { n } = ps[0];
    ctx.lineCap = "round";
    ps.forEach((p, i) => {
      const q = ps[(i + 1) % n];
      ctx.globalAlpha = clamp(p.t * 1.3);
      // Where the line is going to be, in dashes, and then the line.
      ctx.strokeStyle = css(k.lit, 0.32);
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 13]);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(q.x, q.y);
      ctx.stroke();
      ctx.setLineDash([]);
      const u = Math.min(p.on, q.on);
      if (u < 0.02) return;
      for (const [w, a] of [
        [12, 0.14],
        [3.5, 0.8],
      ] as const) {
        ctx.strokeStyle = css(mix(k.hue, BONE, p.hit * 0.5), a * u);
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        const reach = i === n - 1 ? 1 : u;
        const [mx, my] = [(p.x + q.x) / 2 + wander(i * 3) * 9, (p.y + q.y) / 2 + wander(i * 5 + 2) * 9];
        ctx.quadraticCurveTo(mx, my, p.x + (q.x - p.x) * reach, p.y + (q.y - p.y) * reach);
        ctx.stroke();
      }
    });
    for (const p of ps) {
      const s = (13 + p.on * 15 + p.hit * 14) * (0.3 + 0.7 * p.t) * (1 + Math.sin(k.time * 3 + p.i * 2) * 0.07);
      const y = p.y + p.jolt * 0.5;
      const turn = (1 - Math.exp(-since(p) * 3)) * Math.PI;
      ctx.globalAlpha = clamp(p.t * 1.3);
      halo(ctx, p.x, y, s * 5, k.hue, (0.1 + p.on * 0.5 + p.hit * 0.3) * k.glow);
      ctx.beginPath();
      for (let j = 0; j < 8; j++) {
        const a = (j / 8) * TAU + 0.2 * p.i + turn;
        const d = j % 2 ? s * 0.34 : s * (j % 4 ? 0.8 : 1.15);
        ctx.lineTo(p.x + Math.cos(a) * d, y + Math.sin(a) * d);
      }
      ctx.closePath();
      ink(ctx, mix(mix(k.lit, k.hue, p.on), BONE, p.on * 0.3 + p.hit * 0.4), 0.2);
    }
    ctx.globalAlpha = 1;
  },

  /** Four sides. That is all it ever was. */
  square(k, ps) {
    const { ctx } = k;
    const w = 40;
    for (const p of ps) {
      ctx.save();
      ctx.globalAlpha = clamp(p.t);
      ctx.translate(500, 480);
      ctx.rotate((p.i * Math.PI) / 2);
      const s = 232 + p.hit * 10 - p.jolt * 0.4 + (1 - p.t) * 80;
      halo(ctx, 0, -s, 190, k.hue, p.on * 0.3 + p.hit * 0.3);
      part(
        k,
        () =>
          cut(
            ctx,
            [
              [-s, -s],
              [s, -s],
              [s - w, -s + w],
              [-s + w, -s + w],
            ],
            2.4,
            p.i * 9 + 4
          ),
        paint(k, p)
      );
      ctx.restore();
    }
  },
};

export function drawOrgan(
  ctx: Ctx,
  o: Instrument,
  th: Theme,
  time: number,
  pulse: readonly number[],
  jolt: readonly number[],
  x = 0,
  y = 0
): void {
  const { ward: w } = o;
  if (o.in <= 0.01) return;
  const day = isDay(th);
  const kit: Kit = {
    ctx,
    th,
    hue: day ? mix(w.hue, th.lit, w.shape === "pipes" ? 0.55 : 0.16) : w.hue,
    time,
    body: day ? mix(th.pipe, th.slab, 0.26) : th.pipe,
    lit: day ? mix(th.slab, BONE, 0.3) : mix(th.pipe, th.haze, 0.5),
    dim: day ? mix(th.slab, INK, 0.16) : mix(th.pipe, th.wall, 0.72),
    glow: day ? 0.5 : 1,
    hatch: day ? 0.34 : 0.8,
  };
  const pieces = o.spots.map(([x, y], i): Piece => {
    const t = clamp(o.in * 1.75 - (i / w.n) * 0.7);
    return { i, n: w.n, x, y, on: o.glow[i], hit: pulse[i], jolt: jolt[i], t: o.in > 0.985 ? 1 : overshoot(t) };
  });
  ctx.save();
  ctx.beginPath();
  ctx.rect(-x, -y, SIZE, FLOOR + 140);
  ctx.clip();
  SHAPES[w.shape](kit, pieces);
  ctx.restore();
}
