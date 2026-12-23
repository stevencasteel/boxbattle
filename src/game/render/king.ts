import type { Game } from "../game";
import { AMBER, BLOOD, BONE, INK, RED, css, mix } from "../palette";
import { LIGHT, face } from "./fold";
import { eyes } from "./hero";
import { boil, halo, ink, over, wander } from "./ink";
import { TAU, clamp, disc, easeOut, lerp, stretch, type Ctx } from "./pen";
import { plate } from "./plate";

/** Him: with his points, behind his shield, asleep in the O, and with everything taken off. */

/** The ends and the valleys of him: a valley either side of every point, each point as long and as bent as its limb is. */
function corners(g: Game, r: number, inner: number, grow: number): [number, number][] {
  const { king: k } = g;
  const step = Math.PI / k.limbs.length;
  const b0 = boil(g.time);
  return k.limbs.flatMap((l, i): [number, number][] => {
    const b = k.angle(i);
    const root = r * inner;
    const tip = l.len <= 0.02 ? root * Math.cos(step) : root + (r - root) * l.len + grow * 1.5 * clamp(l.len * 2);
    // Cut out again every few frames, and never quite the same.
    const e = wander(i * 3.1 + b0) * 1.6;
    return [
      [Math.cos(b - step) * (root + grow + e), Math.sin(b - step) * (root + grow + e)],
      [Math.cos(b + l.bend) * (tip + grow - e), Math.sin(b + l.bend) * (tip + grow - e)],
    ];
  });
}
function crown(ctx: Ctx, pts: readonly [number, number][]): void {
  ctx.beginPath();
  for (const [x, y] of pts) ctx.lineTo(x, y);
  ctx.closePath();
}

export function king(ctx: Ctx, g: Game, alpha: number): void {
  const { king: k, theme: th } = g;
  const x = lerp(k.px, k.x, alpha);
  const y = lerp(k.py, k.y, alpha);
  const inner = [0.62, 0.67, 0.74][k.phase];
  const r = k.r * 1.2;
  const hot = k.flash > 0;

  const pts = corners(g, r, inner, 0);
  const color = hot ? BONE : RED;
  halo(ctx, x, y, r * 2.4, RED, hot ? 0.5 : 0.2);
  dangling(ctx, g);
  ctx.save();
  ctx.translate(x + 12, y + 18);
  stretch(ctx, k.axis, k.st);
  ctx.scale(k.s, k.s);
  crown(ctx, pts);
  ctx.fillStyle = "rgb(0 0 0 / 0.3)";
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.translate(x, y);
  stretch(ctx, k.axis, k.st);
  ctx.scale(k.s, k.s);
  // A gap of darkness keeps him clear of anything behind him.
  crown(ctx, corners(g, r, inner, 8));
  ctx.fillStyle = css(mix(th.field, th.wall, 0.6));
  ctx.fill();
  // One sheet of red paper, folded along every line from the middle to an edge.
  pts.forEach(([ax, ay], i) => {
    const [bx, by] = pts[(i + 1) % pts.length];
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.closePath();
    // Which way this face leans: up out of the valley, on one side of a point or the other.
    const lean = Math.atan2(ax + bx, -(ay + by)) - Math.PI / 2 + (i % 2 ? 1 : -1) * 0.95;
    const c = hot ? color : face(color, lean);
    ctx.fillStyle = css(c);
    ctx.fill();
    ctx.strokeStyle = css(c);
    ctx.lineWidth = 0.8;
    ctx.stroke();
  });
  crown(ctx, pts);
  over(ctx, "worn", 0.42);
  if (k.warning || k.pipes.some((p) => p.t < p.warn)) {
    ctx.strokeStyle = css(AMBER);
    ctx.lineWidth = 6;
    ctx.lineJoin = "miter";
    ctx.stroke();
  }
  // It tears, the more of this he has had.
  const hurt = g.scene === "fight" ? 1 - g.hp / g.hpMax : 0;
  if (hurt > 0.04 && !hot) {
    ctx.strokeStyle = css(mix(BLOOD, INK, 0.65));
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    const n = Math.ceil(hurt * 8);
    for (let i = 0; i < n; i++) {
      const [vx, vy] = pts[((i * 5) % k.limbs.length) * 2];
      ctx.lineWidth = 2.2 + hurt * 2.4;
      ctx.beginPath();
      ctx.moveTo(vx * 1.01, vy * 1.01);
      for (let q = 1; q <= 4; q++) {
        const u = 1 - q * 0.115;
        const o = (q % 2 ? 1 : -1) * r * 0.05;
        ctx.lineTo(vx * u - (vy / r) * o, vy * u + (vx / r) * o);
      }
      ctx.stroke();
    }
  }
  quilt(ctx, g, r, hot);
  // What he looks at you with is painted on, and it has slipped.
  const slip = k.gape * (g.faces.missing > 2 ? 0.62 : 0.2) * r;
  ctx.translate(-slip * 0.55, -slip);
  ctx.rotate(-k.gape * 0.5);
  glare(ctx, g, k.r * 0.38, hot);
  ctx.restore();
}

/** Which of them went first, and next. */
const GONE = [1, 4, 2, 5, 0, 3];

/**
 * What he is made of: squares, taped on one over another, and turning. Every fight one of them comes off, and he
 * mends the place himself, a little worse each time. There is something behind them, and it isn't turning.
 */
function quilt(ctx: Ctx, g: Game, r: number, hot: boolean): void {
  const { king: k, theme: th } = g;
  const n = g.faces.missing;
  const grown = clamp(k.limbs.reduce((s, l) => s + l.len, 0) / k.limbs.length);
  const at = (i: number): [number, number] => [-k.spin * 0.6 + (i / 6) * TAU, r * (0.36 + 0.08 * grown + 0.14 * k.gape)];
  const h = r * 0.245;
  const lost = (i: number) => GONE.indexOf(i) < n;

  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 6; i++) if (lost(i)) {
    // Torn, not cut.
    const [a, d] = at(i);
    for (let q = 0; q < 9; q++) {
      const b = (q / 9) * TAU;
      const o = h * (1.02 + wander(i * 7 + q * 1.9) * 0.24);
      const [x, y] = [Math.cos(a) * d + Math.cos(b + a) * o, Math.sin(a) * d + Math.sin(b + a) * o];
      if (q) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.closePath();
  }
  ctx.fillStyle = css(hot ? RED : mix(BLOOD, INK, 0.72));
  ctx.fill();
  ctx.clip();
  within(ctx, g, r, 0);
  ctx.restore();

  for (let j = 5; j >= 0; j--) {
    const i = GONE[j];
    const [a, d] = at(i);
    ctx.save();
    ctx.rotate(a);
    ctx.translate(d, 0);
    if (lost(i)) mending(ctx, h, j, hot);
    else patch(ctx, h, i, a, clamp(0.35 + 0.35 * Math.sin(g.time * 2.1 + i * 2) + Math.abs(k.spinV) * 0.06 + k.gape), hot);
    ctx.restore();
  }
  if (k.gape < 0.04) {
    disc(ctx, 0, 0, r * 0.35);
    ctx.fillStyle = css(hot ? RED : mix(BLOOD, INK, 0.3));
    ctx.fill();
    return;
  }
  ctx.save();
  disc(ctx, 0, 0, r * (0.35 + 0.1 * k.gape));
  ctx.fillStyle = css(mix(th.wall, INK, 0.5));
  ctx.fill();
  ctx.clip();
  within(ctx, g, r, n > 2 ? 1 : 0);
  ctx.restore();
}

/** One square of red paper, one of its corners never quite stuck down. */
function patch(ctx: Ctx, h: number, i: number, a: number, lift: number, hot: boolean): void {
  ctx.rotate(wander(i * 4.3) * 0.3);
  const e = h * (0.34 + 0.3 * lift);
  const c = hot ? RED : face(mix(RED, BLOOD, [0.5, 0.95, 0.72][i % 3]), a + 0.6);
  ctx.beginPath();
  ctx.rect(-h + 2, -h + 4, h * 2 + 2, h * 2 + 2);
  ctx.fillStyle = css(INK, 0.3);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-h, -h);
  ctx.lineTo(h - e, -h);
  ctx.lineTo(h, -h + e);
  ctx.lineTo(h, h);
  ctx.lineTo(-h, h);
  ctx.closePath();
  ink(ctx, c, 0.4);
  ctx.strokeStyle = css(hot ? BONE : mix(c, RED, 0.6), 0.9);
  ctx.lineWidth = 1.2;
  ctx.stroke();
  // The back of it is paler.
  ctx.beginPath();
  ctx.moveTo(h - e, -h);
  ctx.lineTo(h, -h + e);
  ctx.lineTo(h - e * 0.94, -h + e * 0.86);
  ctx.closePath();
  ctx.fillStyle = css(mix(RED, BONE, 0.3));
  ctx.fill();
  if (i % 2) tape(ctx, h * 0.55, h * 0.86, 0.8, h * 1.05, hot);
  else {
    disc(ctx, h * 0.55, h * 0.5, 2.6);
    ctx.fillStyle = css(hot ? RED : BONE, 0.9);
    ctx.fill();
  }
}

function tape(ctx: Ctx, x: number, y: number, a: number, len: number, hot: boolean): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.beginPath();
  const w = 4.2;
  ctx.moveTo(-len / 2, -w);
  ctx.lineTo(len / 2, -w);
  ctx.lineTo(len / 2 - 2.5, 0);
  ctx.lineTo(len / 2, w);
  ctx.lineTo(-len / 2, w);
  ctx.lineTo(-len / 2 + 2.5, 0);
  ctx.closePath();
  ctx.fillStyle = css(hot ? RED : mix(BONE, RED, 0.2), 0.78);
  ctx.fill();
  ctx.restore();
}

/** Where one was. The first is nearly neat. By the last he has run out of tape. */
function mending(ctx: Ctx, h: number, j: number, hot: boolean): void {
  ctx.strokeStyle = css(hot ? RED : mix(BONE, RED, 0.12), 0.9);
  ctx.lineWidth = 1.8;
  ctx.lineCap = "round";
  ctx.beginPath();
  const n = Math.max(3, 6 - j);
  const mess = j * 0.09;
  for (let i = 0; i <= n; i++) {
    const v = (i / n - 0.5) * 1.7 * h;
    const [p, q] = [wander(j * 9 + i * 2.7) * h * mess * 2, wander(j * 5 + i * 3.1 + 8) * h * mess * 2];
    ctx.moveTo(v + p, -h * 0.82 + q);
    ctx.lineTo(v - p + h * mess, h * 0.82 - q);
  }
  ctx.stroke();
  if (j < 4) tape(ctx, 0, j % 2 ? h * 0.7 : -h * 0.6, 0.12 + j * 0.3, h * 2.2, hot);
  if (j === 1 || j === 3) tape(ctx, h * 0.1, 0, -0.8 + j * 0.2, h * 2, hot);
}

/** Him. The right way up, whatever the rest of it is doing, and keeping very still. */
function within(ctx: Ctx, g: Game, r: number, awake: number): void {
  const h = r * 0.42;
  ctx.beginPath();
  ctx.rect(-h, -h, h * 2, h * 2);
  ink(ctx, mix(RED, BONE, 0.1), 0.25);
  ctx.beginPath();
  ctx.moveTo(h, -h);
  ctx.lineTo(h, h);
  ctx.lineTo(-h, h);
  ctx.closePath();
  ctx.fillStyle = css(BLOOD, 0.3);
  ctx.fill();
  if (awake) eyes(ctx, 0, 0, h / 20, g.king.lookX * 0.8, g.king.lookY * 0.8, 1.35, BONE);
}

/** The bits of thread and tape that he trails about. Behind him, so that they only show where they stick out. */
function dangling(ctx: Ctx, g: Game): void {
  const { king: k, theme: th } = g;
  ctx.lineCap = "round";
  for (const [j, { strand: q }] of k.scraps.entries()) {
    ctx.strokeStyle = css(th.field);
    ctx.lineWidth = 5;
    ctx.beginPath();
    q.trace(ctx);
    ctx.stroke();
    ctx.strokeStyle = css(mix(RED, BONE, 0.55));
    ctx.lineWidth = 1.8;
    ctx.stroke();
    const e = q.x.length - 1;
    ctx.save();
    ctx.translate(q.x[e], q.y[e]);
    ctx.rotate(q.lean);
    ctx.beginPath();
    if (j % 2) ctx.rect(-3, -5, 15, 9);
    else {
      ctx.moveTo(-2, -5);
      ctx.lineTo(14, -7);
      ctx.lineTo(9, 6);
      ctx.lineTo(-1, 5);
    }
    ctx.closePath();
    ctx.fillStyle = css(j % 2 ? mix(BONE, RED, 0.25) : mix(RED, BLOOD, 0.3));
    ctx.fill();
    ctx.restore();
  }
}

/**
 * What is between you and him: a plate to a bell, in the shape of the thing that is lighting up behind
 * you. When there are none left there is only him.
 */
export function shield(ctx: Ctx, g: Game, alpha: number): void {
  const { king: k, ward: w, theme: th } = g;
  const x = lerp(k.px, k.x, alpha);
  const y = lerp(k.py, k.y, alpha);
  const step = TAU / w.n;
  const turn = k.spin * 0.4 - Math.PI / 2;
  if (g.exposed) {
    // It is coming back. What you can see of it is how long you have left.
    ctx.lineWidth = 3;
    ctx.strokeStyle = css(w.hue, 0.5);
    ctx.setLineDash([3, 9]);
    for (let i = g.shown; i < w.n; i++) {
      ctx.beginPath();
      ctx.arc(x, y, k.r * 1.6, turn + (i + 0.12) * step, turn + (i + 0.88) * step);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    return;
  }
  const s = g.shield;
  if (s < 0.02) return;
  /** One after another, very quickly, when he has just been made to. */
  const slam = (i: number) => clamp((g.snapped - 0.1 - (i / w.n) * 0.2) / 0.07);
  const near = k.r * lerp(3.4, 1.6, easeOut(s)) * (1 + Math.sin(g.time * 2.2) * 0.012);
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = clamp(s * 1.5);
  halo(ctx, 0, 0, near * 1.5, w.hue, 0.26);
  ctx.lineCap = "butt";
  const size = Math.min(40, (near * step) * 0.62);
  for (let i = 0; i < w.n; i++) {
    const a = turn + (i + 0.5) * step;
    if (g.alight(i)) {
      // Off. The place where it was.
      ctx.strokeStyle = css(w.hue, 0.24);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, near, a - step * 0.3, a + step * 0.3);
      ctx.stroke();
      continue;
    }
    // The last one standing knows it.
    const home = slam(i);
    if (home <= 0) continue;
    const last = g.lit === w.n - 1 ? 0.5 + 0.5 * Math.sin(g.time * 9) : 0;
    const fresh = clamp(1 - (g.snapped - 0.17 - (i / w.n) * 0.2) / 0.16);
    const c = mix(face(w.hue, a), BONE, Math.max(last * 0.4, fresh));
    const R = near * lerp(2.3, 1, home * home) * (1 + fresh * home * 0.05);
    const arc = (from: number, wide: number, color: string) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = wide;
      ctx.beginPath();
      ctx.arc(0, 0, from, a - step * 0.41, a + step * 0.41);
      ctx.stroke();
    };
    arc(R, 15, css(mix(th.field, th.wall, 0.6)));
    arc(R, 8, css(mix(c, mix(th.wall, w.hue, 0.4), Math.cos(a - LIGHT) > 0 ? 0 : 0.28)));
    arc(R - 2.4, 2, css(BONE, 0.5));
    ctx.save();
    ctx.rotate(a + Math.PI / 2);
    ctx.translate(0, -R);
    plate(ctx, w.shape, size + 9);
    ctx.fillStyle = css(mix(th.field, th.wall, 0.6));
    ctx.fill();
    plate(ctx, w.shape, size);
    ink(ctx, c, 0.34);
    ctx.restore();
  }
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

/** What is left of him: the same size as you, with the same eyes. */
export function core(ctx: Ctx, g: Game, alpha: number): void {
  const c = g.core!;
  const w = c.size * (1 + (1 - c.sq) * 0.8);
  const h = c.size * c.sq;
  ctx.save();
  ctx.translate(lerp(c.px, c.x, alpha), lerp(c.py, c.y, alpha) + 20);
  ctx.fillStyle = "rgb(0 0 0 / 0.16)";
  ctx.fillRect(-w / 2 + 6, -h + 9, w, h);
  ctx.beginPath();
  ctx.rect(-w / 2, -h, w, h);
  ink(ctx, mix(RED, INK, c.calm * 0.12), 0.34);
  // Folded the way you are.
  ctx.beginPath();
  ctx.moveTo(w / 2, -h);
  ctx.lineTo(w / 2, 0);
  ctx.lineTo(-w / 2, 0);
  ctx.closePath();
  ctx.fillStyle = css(BLOOD, 0.3);
  ctx.fill();
  eyes(ctx, 0, -h / 2, (c.sq * c.size) / 40, c.lookX, c.lookY, c.open, g.theme.field);
  ctx.restore();
}
