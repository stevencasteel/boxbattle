import { BIRTH, ends, spitWarning, type Foe } from "../foes";
import type { Game } from "../game";
import { AMBER, BLOOD, BONE, INK, RED, css, mix, type RGB } from "../palette";
import { SPIKE_Y, T, laneMid } from "../tuning";
import { TAU, clamp, disc, easeOut, lerp, overshoot, polygon, stretch, type Ctx } from "./pen";

// --- him ---------------------------------------------------------------------------------------------------

/** His outline: a valley either side of every point, and each point as long and as bent as its limb is. */
function crown(ctx: Ctx, g: Game, r: number, inner: number, grow: number): void {
  const { king: k } = g;
  const n = k.limbs.length;
  const step = Math.PI / n;
  ctx.beginPath();
  k.limbs.forEach((l, i) => {
    const b = k.angle(i);
    const root = r * inner;
    const tip = l.len <= 0.02 ? root * Math.cos(step) : root + (r - root) * l.len + grow * 1.5 * clamp(l.len * 2);
    ctx.lineTo(Math.cos(b - step) * (root + grow), Math.sin(b - step) * (root + grow));
    ctx.lineTo(Math.cos(b + l.bend) * (tip + grow), Math.sin(b + l.bend) * (tip + grow));
  });
  ctx.closePath();
}

export function king(ctx: Ctx, g: Game, alpha: number): void {
  const { king: k, theme: th } = g;
  const x = lerp(k.px, k.x, alpha);
  const y = lerp(k.py, k.y, alpha);
  const inner = [0.62, 0.67, 0.74][k.phase];
  const r = k.r * 1.2;
  const hot = k.flash > 0;

  ctx.save();
  ctx.translate(x, y);
  stretch(ctx, k.axis, k.st);
  ctx.scale(k.s, k.s);
  // A gap of darkness keeps him clear of anything behind him.
  crown(ctx, g, r, inner, 9);
  ctx.fillStyle = css(th.field);
  ctx.fill();
  crown(ctx, g, r, inner, 0);
  ctx.fillStyle = css(hot ? BONE : RED);
  ctx.fill();
  if (k.warning || k.pipes.some((p) => p.t < p.warn)) {
    ctx.strokeStyle = css(AMBER);
    ctx.lineWidth = 6;
    ctx.lineJoin = "miter";
    ctx.stroke();
  }
  // An inner ruff, turning the other way.
  const n = k.limbs.length;
  const ruff = 0.56 + 0.1 * clamp(k.limbs.reduce((s, l) => s + l.len, 0) / n);
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = -k.spin * 0.6 + (i / (n * 2)) * TAU;
    const q = r * (i % 2 ? inner * 0.66 : ruff + 0.04);
    ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q);
  }
  ctx.closePath();
  ctx.fillStyle = css(hot ? RED : BLOOD);
  ctx.fill();
  glare(ctx, g, k.r * 0.38, hot);
  ctx.restore();
}

/** One eye with a square in it. The lid does all the acting. */
function glare(ctx: Ctx, g: Game, r: number, hot: boolean): void {
  const { king: k } = g;
  if (k.lid > 0.86) {
    // Shut tight.
    ctx.save();
    ctx.rotate(k.tilt);
    ctx.fillStyle = css(hot ? BONE : INK);
    ctx.fillRect(-r * 0.95, -r * 0.02, r * 1.9, r * 0.2);
    ctx.restore();
    return;
  }
  ctx.save();
  disc(ctx, 0, 0, r);
  ctx.fillStyle = css(hot ? RED : BONE);
  ctx.fill();
  ctx.clip();
  const p = r * 0.92 * k.pupil;
  ctx.fillStyle = css(hot ? BONE : INK);
  ctx.fillRect(k.lookX * r * 0.36 - p / 2, k.lookY * r * 0.36 - p / 2, p, p);
  ctx.rotate(k.tilt);
  ctx.fillStyle = css(hot ? RED : BLOOD);
  const lid = clamp(k.lid);
  ctx.fillRect(-r * 1.5, -r * 1.6, r * 3, r * 0.6 + r * 1.75 * lid);
  if (lid > 0.4) ctx.fillRect(-r * 1.5, r * (1.05 - (lid - 0.4) * 0.5), r * 3, r);
  ctx.restore();
  // Trim the hairline of white the lid would leave round its edge.
  ctx.strokeStyle = css(hot ? RED : BLOOD);
  ctx.lineWidth = 2;
  disc(ctx, 0, 0, r);
  ctx.stroke();
}

/** The eye in the O, before there is anyone around it. */
export function sleeper(ctx: Ctx, size: number, open: number, lookX: number, lookY: number, met: boolean): void {
  if (open < 0.03) return;
  const d = Math.hypot(lookX, lookY) || 1;
  const p = size * 0.44;
  const w = p * (1 + (1 - open) * 0.5);
  const h = p * open;
  const x = (lookX / d) * size * 0.16;
  const y = (lookY / d) * size * 0.16;
  ctx.fillStyle = css(RED);
  ctx.fillRect(x - w / 2, y - h / 2, w, h);
  // Once you have met him, you know what this is.
  if (met) eyes(ctx, x, y, p / 40, lookX / d, lookY / d, open, BONE);
}

/** Two upright marks. You have them, and so did he. */
function eyes(ctx: Ctx, x: number, y: number, s: number, lookX: number, lookY: number, open: number, color: RGB): void {
  const h = Math.max(2.6, 12 * open) * s;
  const w = (open < 0.3 ? 7.5 : 5.2) * s;
  ctx.fillStyle = css(color);
  for (const d of [-1, 1]) {
    // The far eye tucks in as the head turns.
    const ex = x + (d * (6.6 - Math.abs(lookX) * 0.9) + lookX * 6) * s;
    ctx.fillRect(ex - w / 2, y + (lookY * 5.5 - 1.5) * s - h / 2, w, h);
  }
}

/** What is left of him: the same size as you, with the same eyes. */
export function core(ctx: Ctx, g: Game, alpha: number): void {
  const c = g.core!;
  const w = c.size * (1 + (1 - c.sq) * 0.8);
  const h = c.size * c.sq;
  ctx.save();
  ctx.translate(lerp(c.px, c.x, alpha), lerp(c.py, c.y, alpha) + 20);
  ctx.fillStyle = css(mix(RED, INK, c.calm * 0.12));
  ctx.fillRect(-w / 2, -h, w, h);
  eyes(ctx, 0, -h / 2, (c.sq * c.size) / 40, c.lookX, c.lookY, c.open, g.theme.field);
  ctx.restore();
}

// --- you ----------------------------------------------------------------------------------------------------

/**
 * One square, four edges. An edge that has been lost is a side that has been bitten.
 * This is the health bar.
 */
export function square(ctx: Ctx, edges: readonly boolean[], mend: readonly number[], fill: RGB, line: RGB, size: number): void {
  const h = size / 2;
  const bite = size * 0.13;
  ctx.fillStyle = css(fill);
  ctx.beginPath();
  ctx.moveTo(-h, -h);
  for (let e = 0; e < 4; e++) {
    // Walk the outline clockwise from the top left.
    const a = (e * Math.PI) / 2;
    const cos = Math.round(Math.cos(a));
    const sin = Math.round(Math.sin(a));
    const at = (u: number, v: number) => ctx.lineTo(cos * u - sin * v, sin * u + cos * v);
    if (!edges[e]) {
      at(-h * 0.62, -h + bite * 0.9);
      at(-h * 0.3, -h + bite * 0.25);
      at(h * 0.02, -h + bite * 1.35);
      at(h * 0.38, -h + bite * 0.35);
      at(h * 0.66, -h + bite);
    }
    at(h, -h);
  }
  ctx.closePath();
  ctx.fill();
  const w = size * 0.115;
  for (let e = 0; e < 4; e++) {
    if (!edges[e]) continue;
    const fresh = clamp(1 - mend[e] / 0.5);
    ctx.save();
    ctx.rotate((e * Math.PI) / 2);
    ctx.fillStyle = css(mix(line, BONE, fresh));
    const out = fresh * size * 0.15;
    ctx.fillRect(-h - out, -h - out, size + out * 2, w + out);
    ctx.restore();
  }
}

export function player(ctx: Ctx, g: Game, alpha: number): void {
  const { player: p, theme: th } = g;
  for (const s of g.fx.ghosts) {
    const w = 40 * s.sx * (0.5 + 0.5 * s.life);
    const h = 40 * s.sy * (0.5 + 0.5 * s.life);
    ctx.fillStyle = css(th.player, 0.34 * s.life);
    ctx.fillRect(s.x - w / 2, s.y - h / 2, w, h);
  }
  if (p.dead) return;
  // Hurt: blink, but never vanish.
  const biting = g.scene === "fight" || g.scene === "path";
  const dim = p.invuln > 0 && p.invuln < 90 && biting && Math.floor(p.invuln * 14) % 2 === 0;
  const feet = p.ground ? 20 : 0;
  // Down to the last edge, it cannot quite keep still.
  const shiver = p.edgeCount === 1 && biting ? Math.sin(g.time * 70) * 0.9 : 0;
  ctx.save();
  ctx.translate(lerp(p.px, p.x, alpha) + shiver, lerp(p.py, p.y, alpha) + feet - p.bob);
  ctx.rotate(p.lean);
  ctx.scale(p.sx, p.sy);
  ctx.translate(0, -feet);
  ctx.rotate(p.roll);
  ctx.globalAlpha = dim ? 0.45 : 1;
  ctx.fillStyle = css(th.field, 0.9);
  ctx.fillRect(-25, -25, 50, 50);
  square(ctx, p.edges, p.mend, p.dashing ? mix(th.player, BONE, 0.45) : th.player, th.playerEdge, 40);
  eyes(ctx, 0, 0, 1, p.lookX, p.lookY, p.open, INK);
  ctx.restore();
}

/** One bone crescent, sweeping. Alternate swings alternate direction, and it grows with the melody. */
export function slash(ctx: Ctx, g: Game, alpha: number): void {
  const { player: p } = g;
  const s = p.swing;
  if (!s) return;
  const t = clamp((s.t + alpha / 60) / 0.17);
  if (t >= 1) return;
  const base = s.dir === "up" ? -Math.PI / 2 : s.dir === "down" ? Math.PI / 2 : s.face > 0 ? 0 : Math.PI;
  const way = s.flip ? 1 : -1;
  const from = -1.35;
  const to = 1.25;
  const head = base + way * lerp(from, to, easeOut(t));
  const tail = base + way * lerp(from, to, clamp(t * 1.5 - 0.5) ** 1.5);
  const power = g.lit / 8;
  const r = 98 + power * 14;
  const blade = (color: RGB, thick: number, reach: number) => {
    ctx.fillStyle = css(color);
    ctx.beginPath();
    const steps = 16;
    for (let i = 0; i <= steps; i++) {
      const a = lerp(tail, head, i / steps);
      ctx.lineTo(Math.cos(a) * reach, Math.sin(a) * reach);
    }
    // Thin at the tail, full at the head.
    for (let i = steps; i >= 0; i--) {
      const u = i / steps;
      const a = lerp(tail, head, u);
      const w = thick * Math.sin(Math.min(1, u * 1.08) * Math.PI * 0.62) * (1 - t * 0.55) * u;
      ctx.lineTo(Math.cos(a) * (reach - w), Math.sin(a) * (reach - w));
    }
    ctx.closePath();
    ctx.fill();
  };
  ctx.save();
  ctx.translate(lerp(p.px, p.x, alpha), lerp(p.py, p.y, alpha));
  if (power > 0) blade(g.theme.lit, 44 + power * 16, r + 5);
  blade(g.theme.text, 34 + power * 8, r);
  ctx.restore();
}

// --- his court ------------------------------------------------------------------------------------------------

export function foe(ctx: Ctx, g: Game, f: Foe, alpha: number): void {
  if (f.age < BIRTH) {
    birth(ctx, g, f);
    return;
  }
  const x = lerp(f.px, f.x, alpha);
  const y = lerp(f.py, f.y, alpha);
  const body = f.flash > 0 ? BONE : RED;
  const dark = f.flash > 0 ? RED : BLOOD;
  const dx = g.player.x - x;
  const dy = g.player.y - y;
  const d = Math.hypot(dx, dy) || 1;
  const look: [number, number] = [dx / d, dy / d];
  ctx.save();
  if (f.kind === "plumb") plumbLine(ctx, g, f, x, y);
  ctx.translate(x, y);
  DRAW[f.kind](ctx, f, body, dark, look, alpha);
  ctx.restore();
}

/** The pipe lights, swells, coughs. */
function birth(ctx: Ctx, g: Game, f: Foe): void {
  const t = clamp(f.age / BIRTH);
  const x = laneMid(f.lane);
  const y = g.tops[f.lane];
  ctx.fillStyle = css(AMBER, 0.35 + 0.65 * t);
  ctx.fillRect(x - 52 * easeOut(t), y, 104 * easeOut(t), 6);
  const wob = Math.sin(t * 34) * 3 * t;
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0, 24 * easeOut(t) + wob), Math.max(0, 26 * t ** 2 - wob), 0, Math.PI, TAU);
  ctx.fill();
}

/** A round white with a dot that follows you. Closed, it is a line. */
function bead(ctx: Ctx, x: number, y: number, r: number, look: readonly [number, number], open: number, white: RGB): void {
  ctx.fillStyle = css(white);
  ctx.beginPath();
  ctx.ellipse(x, y, r, Math.max(1.6, r * open), 0, 0, TAU);
  ctx.fill();
  if (open < 0.4) return;
  ctx.fillStyle = css(INK);
  disc(ctx, x + look[0] * r * 0.4, y + look[1] * r * 0.4, r * 0.48);
  ctx.fill();
}

type Paint = (ctx: Ctx, f: Foe, body: RGB, dark: RGB, look: [number, number], alpha: number) => void;

const DRAW: Record<Foe["kind"], Paint> = {
  mote(ctx, f, body, dark, look) {
    const v = Math.hypot(f.vx, f.vy);
    ctx.save();
    ctx.rotate(f.a);
    // Two fins, streaming out behind when it shoves off and flaring when it gathers.
    const flare = clamp(f.sq * 2.4 + 0.25);
    const trail = Math.min(26, v * 0.07);
    ctx.fillStyle = css(dark);
    for (const d of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(-4, d * 4);
      ctx.lineTo(-8, d * 17);
      ctx.lineTo(-22 - trail + flare * 10, d * (11 + flare * 14));
      ctx.fill();
    }
    ctx.scale(1 - f.sq * 0.8, 1 + f.sq * 0.7);
    polygon(ctx, f.r * 1.12, 3);
    ctx.fillStyle = css(body);
    ctx.fill();
    ctx.restore();
    bead(ctx, Math.cos(f.a) * 2, Math.sin(f.a) * 2, 7.5, look, f.sq > 0.12 ? 0.5 : 1, BONE);
  },

  shell(ctx, f, body, dark, look) {
    ctx.rotate(f.a + f.flip * Math.PI);
    ctx.scale(1 + f.sq * 0.6, 1 - f.sq * 0.8);
    const r = f.r * 1.12;
    // Feet, paddling; faster when there is nothing under them.
    ctx.fillStyle = css(dark);
    for (let i = -1; i <= 1; i++) {
      const k = Math.sin(f.age * (f.mode ? 26 : 11) + i * 2) * 5;
      ctx.beginPath();
      ctx.moveTo(i * 15 - 7, 7);
      ctx.lineTo(i * 15 + 7, 7);
      ctx.lineTo(i * 15 + k, 22);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, 8, r, Math.PI, TAU);
    ctx.fillStyle = css(body);
    ctx.fill();
    // A plate over the top of it. This is the hard part.
    ctx.beginPath();
    ctx.arc(0, 8, r, Math.PI * 1.08, Math.PI * 1.92);
    ctx.arc(0, 16, r * 0.98, Math.PI * 1.86, Math.PI * 1.14, true);
    ctx.fillStyle = css(dark);
    ctx.fill();
    // Its underneath is soft, and harmless.
    ctx.fillStyle = css(mix(body, BONE, f.flip));
    ctx.fillRect(-r, 4, r * 2, 5 + f.flip * 5);
    const up = f.flip > 0.5 ? -1 : 1;
    bead(ctx, f.way * 11, -3, 6.5, [look[0] * up, look[1] * up], f.mode ? 1 : 0.62, BONE);
  },

  plumb(ctx, f, body, dark, look) {
    ctx.scale(1 + f.sq * 0.7, 1 - f.sq * 0.7);
    if (f.mode === 1) ctx.translate(Math.sin(f.t * 70) * 2.4, 0);
    const r = f.r;
    ctx.fillStyle = css(body);
    ctx.beginPath();
    ctx.moveTo(-r * 0.95, -r * 0.55);
    ctx.lineTo(r * 0.95, -r * 0.55);
    ctx.lineTo(0, r * 1.75);
    ctx.fill();
    ctx.fillStyle = css(dark);
    ctx.fillRect(-r * 0.95, -r * 0.95, r * 1.9, r * 0.42);
    const awake = f.mode === 1 || f.mode === 2 ? 1.1 : f.mode === 3 ? 0.6 : 0.1;
    bead(ctx, 0, 0, 7, look, awake, f.mode === 1 ? AMBER : BONE);
  },

  spitter(ctx, f, body, dark, look) {
    const w = spitWarning(f);
    const c = Math.cos(f.a);
    const s = Math.sin(f.a);
    // Fills like a cheek, then empties.
    ctx.save();
    ctx.rotate(f.a);
    const fat = 1 + w * 0.24;
    ctx.scale((1 - f.sq * 0.9) * fat, (1 + f.sq * 0.7) * fat);
    ctx.fillStyle = css(dark);
    ctx.fillRect(f.r * 0.6, -8 - w * 3, f.r * 0.72 - w * 7, 16 + w * 6);
    polygon(ctx, f.r, 6);
    ctx.fillStyle = css(body);
    ctx.fill();
    ctx.restore();
    if (w > 0) {
      ctx.strokeStyle = css(AMBER, 0.25 + w * 0.6);
      ctx.lineWidth = 1 + 2 * w;
      ctx.beginPath();
      ctx.moveTo(c * f.r * 1.5, s * f.r * 1.5);
      ctx.lineTo(c * 1300, s * 1300);
      ctx.stroke();
    }
    bead(ctx, -c * 3, -s * 3, 9, look, 1 - w * 0.55, w > 0 ? AMBER : BONE);
  },

  twins(ctx, f, body, dark, look, alpha) {
    ctx.translate(-f.x, -f.y);
    const a = lerp(f.pa, f.a, alpha);
    const [p, q] = ends(f, a);
    // The wire hums.
    ctx.strokeStyle = css(body);
    ctx.lineWidth = 3;
    ctx.beginPath();
    const nx = -Math.sin(a);
    const ny = Math.cos(a);
    const steps = 14;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const h = Math.sin(f.age * 46 + i * 2.1) * 4.5 * Math.sin(t * Math.PI);
      ctx.lineTo(lerp(p[0], q[0], t) + nx * h, lerp(p[1], q[1], t) + ny * h);
    }
    ctx.stroke();
    [p, q].forEach(([x, y], i) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a + (i ? Math.PI : 0));
      ctx.scale(1 + f.sq * 0.5, 1 - f.sq * 0.5);
      polygon(ctx, f.r * 1.45, 3);
      ctx.fillStyle = css(dark);
      ctx.fill();
      polygon(ctx, f.r * 1.05, 3);
      ctx.fillStyle = css(body);
      ctx.fill();
      ctx.restore();
      // They blink in turn, never together.
      bead(ctx, x, y, 6.5, look, (f.age + i * 1.1) % 2.2 < 0.1 ? 0.1 : 1, BONE);
    });
  },
};

function plumbLine(ctx: Ctx, g: Game, f: Foe, x: number, y: number): void {
  if (f.mode === 1) {
    const floor = g.arena.groundAt(x) ?? SPIKE_Y;
    ctx.fillStyle = css(AMBER, 0.13 + f.t * 0.3);
    ctx.fillRect(x - f.r, y, f.r * 2, floor - y);
    ctx.fillStyle = css(AMBER);
    ctx.fillRect(x - f.r, y, 2.5, floor - y);
    ctx.fillRect(x + f.r - 2.5, y, 2.5, floor - y);
  }
  ctx.strokeStyle = css(g.theme.text, 0.34);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, T);
  // Slack while it falls, taut while it climbs.
  if (f.mode === 2) ctx.quadraticCurveTo(x + 16, (T + y) / 2, x, y - f.r);
  else ctx.lineTo(x, y - f.r);
  ctx.stroke();
}

// --- what he throws ---------------------------------------------------------------------------------------------

export function points(ctx: Ctx, g: Game, alpha: number): void {
  for (const s of g.shots) {
    if (s.kind !== "point") continue;
    const x = lerp(s.px, s.x, alpha);
    const y = lerp(s.py, s.y, alpha);
    const yours = s.mode === "struck";
    const v = Math.hypot(s.vx, s.vy);
    ctx.save();
    ctx.translate(x, y);
    if (s.mode !== "orbit" && v > 200) {
      ctx.save();
      ctx.rotate(Math.atan2(s.vy, s.vx));
      ctx.fillStyle = css(yours ? g.theme.player : RED, 0.4);
      ctx.beginPath();
      ctx.moveTo(0, -s.r * 0.7);
      ctx.lineTo(-Math.min(120, v * 0.1), 0);
      ctx.lineTo(0, s.r * 0.7);
      ctx.fill();
      ctx.restore();
    }
    const size = overshoot(clamp(s.age / 0.16)) * s.r;
    ctx.rotate(s.a);
    polygon(ctx, size * 1.42 + 5, 3);
    ctx.fillStyle = css(g.theme.field);
    ctx.fill();
    polygon(ctx, size * 1.42, 3);
    ctx.fillStyle = css(yours ? g.theme.player : RED);
    ctx.fill();
    polygon(ctx, size * 0.72, 3, Math.PI);
    ctx.fillStyle = css(yours ? BONE : BLOOD);
    ctx.fill();
    ctx.restore();
  }
}
