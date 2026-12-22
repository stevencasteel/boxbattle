import { BIRTH, NEST, ends, spitWarning, type Foe } from "../foes";
import type { Game } from "../game";
import { AMBER, BLOOD, BONE, INK, RED, css, mix, type RGB } from "../palette";
import { SPIKE_Y, T, laneMid } from "../tuning";
import { cast, face, folded } from "./fold";
import { halo, ink } from "./ink";
import { TAU, clamp, disc, easeOut, lerp, polygon, type Ctx } from "./pen";

/** His court. */

export function foe(ctx: Ctx, g: Game, f: Foe, alpha: number): void {
  if (f.age < BIRTH) {
    birth(ctx, f);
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
  if (f.kind !== "twins") {
    halo(ctx, x, y, f.r * 3, RED, 0.16);
    cast(ctx, () => silhouette(ctx, f), x, y, 6, 10);
  }
  ctx.translate(x, y);
  DRAW[f.kind](ctx, f, body, dark, look, alpha);
  ctx.restore();
}

/** Roughly the shape of it, for its shadow. */
function silhouette(ctx: Ctx, f: Foe): void {
  if (f.kind === "mote") polygon(ctx, f.r * 1.12, 3, f.a);
  else if (f.kind === "spitter") polygon(ctx, f.r, 6, f.a);
  else if (f.kind === "plumb") {
    ctx.beginPath();
    ctx.moveTo(-f.r * 0.95, -f.r * 0.95);
    ctx.lineTo(f.r * 0.95, -f.r * 0.95);
    ctx.lineTo(0, f.r * 1.75);
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, f.r * 1.05, f.a + Math.PI, f.a + TAU);
  }
}

/** The air lights, swells, coughs. */
function birth(ctx: Ctx, f: Foe): void {
  const t = clamp(f.age / BIRTH);
  const x = laneMid(f.lane);
  const y = NEST[f.lane];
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
    folded(ctx, f.r * 1.12, 3, body, f.a);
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
    ink(ctx, body, 0.4);
    // A plate over the top of it. This is the hard part.
    ctx.beginPath();
    ctx.arc(0, 8, r, Math.PI * 1.08, Math.PI * 1.92);
    ctx.arc(0, 16, r * 0.98, Math.PI * 1.86, Math.PI * 1.14, true);
    ink(ctx, dark, 0.4);
    // Scored, plate over plate.
    ctx.strokeStyle = css(mix(dark, INK, 0.5), 0.6);
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (const a of [1.3, 1.5, 1.7]) {
      ctx.moveTo(Math.cos(Math.PI * a) * r, 8 + Math.sin(Math.PI * a) * r);
      ctx.lineTo(Math.cos(Math.PI * a) * r * 0.86, 12 + Math.sin(Math.PI * a) * r * 0.86);
    }
    ctx.stroke();
    ctx.strokeStyle = css(mix(body, BONE, 0.4), 0.7);
    ctx.beginPath();
    ctx.arc(0, 8, r - 2, Math.PI * 1.12, Math.PI * 1.42);
    ctx.stroke();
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
    for (const [d, c] of [[-1, face(body, -2.6)], [1, face(body, 0.5)]] as const) {
      ctx.beginPath();
      ctx.moveTo(-d * 0.4, -r * 0.55);
      ctx.lineTo(d * r * 0.95, -r * 0.55);
      ctx.lineTo(-d * 0.4, r * 1.75);
      ink(ctx, c, 0.36);
    }
    ctx.beginPath();
    ctx.rect(-r * 0.95, -r * 0.95, r * 1.9, r * 0.42);
    ink(ctx, dark, 0.4);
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
    folded(ctx, f.r, 6, body, f.a);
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
      ink(ctx, dark, 0.4);
      folded(ctx, f.r * 1.05, 3, body, a + (i ? Math.PI : 0));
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
