import { SPAWN_TIME, spitWarning, type Foe } from "../foes";
import { PIPE_W, pipeTop, pipeX, type Game } from "../game";
import { AMBER, BLOOD, BONE, INK, RED, css, mix, type RGB, type Theme } from "../palette";
import type { Player } from "../player";
import { FLOOR, L, LANES, LANE_W, PHASES, R, SIZE, SPIKE_Y, T, laneX } from "../tuning";
import { traceLetter } from "./wordmark";

const TAU = Math.PI * 2;
type Ctx = CanvasRenderingContext2D;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const FONT = '"Jost Variable", Futura, "Century Gothic", sans-serif';

export function draw(ctx: Ctx, g: Game, scale: number, alpha: number): void {
  const { fx, theme } = g;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.globalAlpha = 1;
  ctx.fillStyle = css(g.wall);
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.translate(fx.shakeX, fx.shakeY);

  if (g.wipe) {
    room(ctx, g, g.wipe.from);
    ctx.save();
    ctx.beginPath();
    ctx.arc(g.wipe.x, g.wipe.y, g.wipe.r, 0, TAU);
    ctx.clip();
    room(ctx, g, theme);
    ctx.restore();
  } else room(ctx, g, theme);

  ctx.save();
  ctx.beginPath();
  ctx.rect(L, T, R - L, SIZE - T);
  ctx.clip();
  // The flash is behind everyone: the world whites out and the figures stay sharp against it.
  if (fx.flash > 0) {
    ctx.fillStyle = css(theme.text, Math.min(1, fx.flash * 1.4));
    ctx.fillRect(L, T, R - L, SIZE);
  }
  if (g.word) word(ctx, g);
  pipesOfWar(ctx, g);
  warnings(ctx, g);
  spikes(ctx, g);
  slabs(ctx, g);
  bells(ctx, g);
  for (const f of g.foes) foe(ctx, f, alpha);
  // His shots come out from under him.
  shots(ctx, g, alpha);
  if (g.king.here) king(ctx, g, alpha);
  if (g.core) core(ctx, g, alpha);
  streaks(ctx, g);
  player(ctx, g, g.player, alpha);
  slash(ctx, g, alpha);
  effects(ctx, g);
  if (g.shutter > 0) shutters(ctx, g);
  ctx.restore();

  if (g.scene !== "title") hud(ctx, g);
}

/** The field and its eight pipes. The pipes are the score: lit ones are the notes you are holding. */
function room(ctx: Ctx, g: Game, th: Theme): void {
  ctx.fillStyle = css(th.field);
  ctx.fillRect(L, T, R - L, SIZE - T);
  for (let i = 0; i < LANES; i++) {
    const glow = g.glow[i];
    const hit = g.pulse[i];
    const top = pipeTop(i) - hit * 26;
    const x = pipeX(i);
    ctx.fillStyle = css(mix(th.pipe, th.lit, glow * 0.2 + hit * 0.42));
    ctx.fillRect(x, top, PIPE_W, SIZE - top);
    // The mouth of an organ pipe.
    ctx.fillStyle = css(mix(th.field, th.lit, glow * 0.12 + hit * 0.25));
    ctx.beginPath();
    ctx.moveTo(x + PIPE_W * 0.3, 800);
    ctx.lineTo(x + PIPE_W * 0.7, 800);
    ctx.lineTo(x + PIPE_W * 0.62, 778);
    ctx.lineTo(x + PIPE_W * 0.38, 778);
    ctx.fill();
    if (glow > 0.02) {
      ctx.fillStyle = css(mix(th.lit, BONE, hit * 0.7), glow);
      ctx.fillRect(x, top, PIPE_W, 5 + hit * 5);
    }
  }
}

function word(ctx: Ctx, g: Game): void {
  const w = g.word!;
  const a = Math.min(1, w.t / 0.18) * Math.min(1, (w.life - w.t) / 0.35);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = css(g.theme.text, a);
  ctx.font = `${w.title ? 600 : 400} ${w.size}px ${FONT}`;
  // Capitals set wide for a name; plain sentence case for speech.
  if ("letterSpacing" in ctx) ctx.letterSpacing = w.title ? `${lerp(26, 14, easeOut(clamp(w.t / 0.6)))}px` : "0px";
  ctx.fillText(w.text, 500 + (w.title ? 7 : 0), w.y);
  if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
}

/** His chords: a lane fills with amber from the floor, and when it is full it speaks. */
function pipesOfWar(ctx: Ctx, g: Game): void {
  for (const p of g.king.pipes) {
    const x = laneX(p.lane) + 5;
    const w = LANE_W - 10;
    if (p.t < p.warn) {
      const t = p.t / p.warn;
      const h = (SIZE - T) * easeOut(t);
      ctx.fillStyle = css(AMBER, t > 0.86 ? 0.5 : 0.13);
      ctx.fillRect(x, SIZE - h, w, h);
      ctx.fillStyle = css(AMBER);
      ctx.fillRect(x, T, 3, SIZE);
      ctx.fillRect(x + w - 3, T, 3, SIZE);
      ctx.fillRect(x, SIZE - h, w, 8);
    } else {
      const t = (p.t - p.warn) / (p.fire + 0.16);
      const k = t < 0.62 ? 1 : 1 - (t - 0.62) / 0.38;
      const ww = w * k;
      ctx.fillStyle = css(RED);
      ctx.fillRect(x + (w - ww) / 2, T, ww, SIZE - T);
      const c = ww * 0.42 * (1 - t * 0.6);
      ctx.fillStyle = css(BONE);
      ctx.fillRect(x + (w - c) / 2, T, c, SIZE - T);
    }
  }
}

function warnings(ctx: Ctx, g: Game): void {
  const { king: k } = g;
  const w = k.warning;
  if (!w) return;
  ctx.strokeStyle = css(AMBER);
  ctx.fillStyle = css(AMBER, w.t > 0.86 ? 0.42 : 0.13);
  ctx.lineCap = "butt";
  if (w.kind === "gather") {
    ctx.lineWidth = 3 + 5 * w.t;
    ctx.beginPath();
    ctx.arc(k.x, k.y, lerp(250, k.r * 0.95, easeOut(w.t)), 0, TAU);
    ctx.stroke();
  } else if (w.kind === "drop") {
    const floor = g.arena.groundAt(w.x) ?? SPIKE_Y;
    ctx.fillRect(w.x - w.w / 2, k.y, w.w, floor - k.y);
    ctx.fillStyle = css(AMBER);
    ctx.fillRect(w.x - w.w / 2, k.y, 3, floor - k.y);
    ctx.fillRect(w.x + w.w / 2 - 3, k.y, 3, floor - k.y);
    ctx.fillRect(w.x - (w.w / 2) * w.t, floor - 8, w.w * w.t, 8);
  } else if (w.kind === "aim") {
    ctx.save();
    ctx.translate(k.x, k.y);
    ctx.rotate(w.a);
    const wide = k.r * 1.5;
    ctx.fillRect(0, -wide / 2, 1500, wide);
    ctx.fillStyle = css(AMBER);
    const line = w.locked ? 7 : 3;
    ctx.fillRect(0, -wide / 2, 1500, line);
    ctx.fillRect(0, wide / 2 - line, 1500, line);
    ctx.restore();
  } else {
    ctx.beginPath();
    ctx.moveTo(k.x, k.y);
    ctx.arc(k.x, k.y, 1500, w.a - w.spread / 2 - 0.05, w.a + w.spread / 2 + 0.05);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

function spikes(ctx: Ctx, g: Game): void {
  const { theme: th } = g;
  const n = 40;
  const w = (R - L) / n;
  ctx.fillStyle = css(th.spike);
  ctx.fillRect(L, SPIKE_Y + 22, R - L, SIZE);
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const x = L + i * w;
    ctx.moveTo(x, SIZE);
    ctx.lineTo(x + w / 2, SPIKE_Y - 10);
    ctx.lineTo(x + w, SIZE);
  }
  ctx.fill();
  if (th.spike === th.spikeTip || g.scene === "ending" || g.scene === "done") return;
  ctx.fillStyle = css(th.spikeTip);
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const x = L + (i + 0.5) * w;
    ctx.moveTo(x, SPIKE_Y - 10);
    ctx.lineTo(x + w * 0.16, SPIKE_Y + 9);
    ctx.lineTo(x - w * 0.16, SPIKE_Y + 9);
  }
  ctx.fill();
}

function slabs(ctx: Ctx, g: Game): void {
  const { theme: th } = g;
  for (const s of g.arena.slabs) {
    const y = s.y + s.dip;
    ctx.fillStyle = css(th.slab);
    ctx.fillRect(s.x, y, s.w, s.h);
    ctx.fillStyle = css(th.edge);
    ctx.fillRect(s.x, y, s.w, 4);
  }
}

function bells(ctx: Ctx, g: Game): void {
  const { theme: th } = g;
  for (const b of g.arena.bells) {
    if (b.born <= 0) continue;
    const wob = Math.sin(b.swing * 22) * b.ring * 0.16;
    if (b.letter) {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.falling ? b.falling.a : wob * 0.45);
      const s = 1 + b.ring * 0.05;
      ctx.scale(s, s);
      ctx.fillStyle = css(mix(INK, th.lit, b.falling ? 0 : b.ring));
      ctx.beginPath();
      traceLetter(ctx, b.letter, -b.w / 2, -b.h / 2, b.w);
      ctx.fill("evenodd");
      if (b.letter === "O" && b.w > 100 && !b.falling && g.scene === "title") {
        const c = b.w * 0.34;
        ctx.fillStyle = css(th.field);
        ctx.fillRect(-c / 2, -c / 2, c, c);
        eye(ctx, 0, 0, c / 2, g.eye, g.player.x - b.x, g.player.y - b.y, RED, th.field);
      }
      ctx.restore();
      continue;
    }
    // Hung on a thread from the ceiling; a circle, because circles are safe.
    const y = lerp(T, b.y, easeOut(b.born));
    const live = b.rest <= 0;
    ctx.save();
    ctx.translate(b.x, T);
    ctx.rotate(wob * 0.35);
    ctx.strokeStyle = css(th.text, 0.2);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, y - T - 20);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, y - T, 20 + b.ring * 5, 0, TAU);
    if (live || b.ring > 0.5) {
      ctx.fillStyle = css(th.text);
      ctx.fill();
    } else {
      ctx.strokeStyle = css(th.text, 0.5);
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.restore();
  }
}

function polygon(ctx: Ctx, x: number, y: number, r: number, n: number, a: number): void {
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const b = a + (i / n) * TAU;
    ctx.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r);
  }
  ctx.closePath();
}

function foe(ctx: Ctx, f: Foe, alpha: number): void {
  const x = lerp(f.px, f.x, alpha);
  const y = lerp(f.py, f.y, alpha);
  const sides = f.kind === "mote" ? 3 : 6;
  if (f.age < SPAWN_TIME) {
    const t = f.age / SPAWN_TIME;
    ctx.strokeStyle = css(AMBER, t);
    ctx.lineWidth = 3;
    polygon(ctx, x, y, lerp(f.r * 2.4, f.r, easeOut(t)), sides, f.a + (1 - t) * 3);
    ctx.stroke();
    return;
  }
  const warn = spitWarning(f);
  polygon(ctx, x, y, f.r * (1 + warn * 0.16), sides, f.a);
  ctx.fillStyle = css(f.flash > 0 ? BONE : RED);
  ctx.fill();
  ctx.fillStyle = css(warn > 0 ? AMBER : BONE);
  ctx.beginPath();
  ctx.arc(x + Math.cos(f.a) * 4, y + Math.sin(f.a) * 4, f.r * (0.24 + warn * 0.2), 0, TAU);
  ctx.fill();
  if (warn > 0) {
    ctx.strokeStyle = css(AMBER, warn * 0.6);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(f.a) * f.r * 1.4, y + Math.sin(f.a) * f.r * 1.4);
    ctx.lineTo(x + Math.cos(f.a) * 900, y + Math.sin(f.a) * 900);
    ctx.stroke();
  }
}

/** An eye with a square in it. It is in every form he takes, and it is all that is left at the end. */
function eye(ctx: Ctx, x: number, y: number, r: number, open: number, lookX: number, lookY: number, pupil: RGB, white: RGB): void {
  if (open < 0.04) return;
  const d = Math.hypot(lookX, lookY) || 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = css(white);
  ctx.beginPath();
  ctx.ellipse(0, 0, r, r * open, 0, 0, TAU);
  ctx.fill();
  ctx.clip();
  const p = r * 0.86;
  ctx.fillStyle = css(pupil);
  ctx.fillRect((lookX / d) * r * 0.3 - p / 2, (lookY / d) * r * 0.3 - p / 2, p, p);
  ctx.restore();
}

function star(ctx: Ctx, r: number, inner: number, n: number, a: number, shed: ReadonlySet<number>): void {
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const b = a + (i / n) * TAU - Math.PI / 2;
    const step = Math.PI / n;
    const tip = shed.has(i) ? inner : r;
    ctx.lineTo(Math.cos(b - step) * inner, Math.sin(b - step) * inner);
    ctx.lineTo(Math.cos(b) * tip, Math.sin(b) * tip);
  }
  ctx.closePath();
}

function king(ctx: Ctx, g: Game, alpha: number): void {
  const { king: k, theme: th } = g;
  const x = lerp(k.px, k.x, alpha);
  const y = lerp(k.py, k.y, alpha);
  const v = Math.hypot(k.vx, k.vy);
  const stretch = Math.min(0.32, v / 4200);
  const dir = Math.atan2(k.vy, k.vx);
  const inner = [0.64, 0.68, 0.74][k.phase] ?? 0.7;
  const R0 = k.r * 1.16;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(dir);
  ctx.scale(k.s * (1 + stretch), k.s * (1 - stretch * 0.7));
  ctx.rotate(-dir);
  // A gap of darkness keeps him clear of anything behind him.
  star(ctx, R0 + 13, inner * R0 + 11, k.points, k.spin, g.shed);
  ctx.fillStyle = css(th.field);
  ctx.fill();
  star(ctx, R0, inner * R0, k.points, k.spin, g.shed);
  ctx.fillStyle = css(k.flash > 0 ? BONE : RED);
  ctx.fill();
  if (k.warning || k.pipes.some((p) => p.t < p.warn)) {
    ctx.strokeStyle = css(AMBER);
    ctx.lineWidth = 6;
    ctx.lineJoin = "miter";
    ctx.stroke();
  }
  if (g.shed.size < k.points) {
    star(ctx, R0 * 0.7, inner * R0 * 0.66, k.points, -k.spin * 0.6, new Set());
    ctx.fillStyle = css(k.flash > 0 ? RED : BLOOD);
    ctx.fill();
  }
  eye(ctx, 0, 0, k.r * 0.36, k.lid, g.player.x - x, g.player.y - y, k.flash > 0 ? BONE : INK, k.flash > 0 ? RED : BONE);
  ctx.restore();
}

/** The same size as you. */
function core(ctx: Ctx, g: Game, alpha: number): void {
  const c = g.core!;
  const x = lerp(c.px, c.x, alpha);
  const y = lerp(c.py, c.y, alpha);
  const w = 40 * (2 - c.sq);
  const h = 40 * c.sq;
  ctx.fillStyle = css(mix(RED, INK, c.calm));
  ctx.fillRect(x - w / 2, y + 20 - h, w, h);
}

function shots(ctx: Ctx, g: Game, alpha: number): void {
  if (!g.shots.length) return;
  const { theme: th } = g;
  const pass = (grow: number, color: RGB, waves: boolean) => {
    ctx.fillStyle = css(color);
    ctx.beginPath();
    for (const s of g.shots) {
      const x = lerp(s.px, s.x, alpha);
      const y = lerp(s.py, s.y, alpha);
      const born = Math.min(1, s.age / 0.08 + 0.3);
      if (s.wave) {
        if (!waves) continue;
        const d = Math.sign(s.vx);
        const h = (46 + Math.sin(s.age * 30) * 5) * born + grow;
        ctx.moveTo(x + d * (18 + grow), FLOOR);
        ctx.lineTo(x + d * 8, FLOOR - h);
        ctx.lineTo(x - d * (34 + grow), FLOOR);
        ctx.closePath();
      } else {
        const r = Math.max(0, s.r * born + grow);
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, TAU);
      }
    }
    ctx.fill();
  };
  pass(4, th.field, false);
  pass(0, RED, true);
  pass(-5.5, BONE, false);
}

function streaks(ctx: Ctx, g: Game): void {
  for (const s of g.fx.streaks) {
    const len = Math.hypot(s.x1 - s.x0, s.y1 - s.y0);
    if (len < 4) continue;
    ctx.save();
    ctx.translate(s.x1, s.y1);
    ctx.rotate(Math.atan2(s.y1 - s.y0, s.x1 - s.x0));
    const h = 28 * s.life;
    ctx.fillStyle = css(s.color, 0.45 * s.life);
    ctx.beginPath();
    ctx.moveTo(0, -h / 2);
    ctx.lineTo(-len * (0.4 + 0.6 * s.life), 0);
    ctx.lineTo(0, h / 2);
    ctx.fill();
    ctx.restore();
  }
}

/**
 * The player: one square, four edges. An edge that has been lost is a side that has been bitten.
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

function player(ctx: Ctx, g: Game, p: Player, alpha: number): void {
  if (p.dead) return;
  const { theme: th } = g;
  // Hurt: blink, but never vanish.
  const dim = p.invuln > 0 && p.invuln < 90 && g.scene === "fight" && Math.floor(p.invuln * 14) % 2 === 0;
  const feet = p.ground ? 20 : 0;
  ctx.save();
  ctx.translate(lerp(p.px, p.x, alpha), lerp(p.py, p.y, alpha) + feet);
  ctx.rotate(p.lean);
  ctx.scale(p.sx, p.sy);
  ctx.translate(0, -feet);
  ctx.globalAlpha = dim ? 0.45 : 1;
  ctx.fillStyle = css(th.field, 0.9);
  ctx.fillRect(-25, -25, 50, 50);
  square(ctx, p.edges, p.mend, p.dashing ? mix(th.player, BONE, 0.45) : th.player, th.playerEdge, 40);
  ctx.restore();
}

/** One bone crescent, sweeping. Alternate swings alternate direction. */
function slash(ctx: Ctx, g: Game, alpha: number): void {
  const s = g.player.swing;
  if (!s) return;
  const p = g.player;
  const t = clamp((s.t + alpha / 60) / 0.17);
  if (t >= 1) return;
  const base = s.dir === "up" ? -Math.PI / 2 : s.dir === "down" ? Math.PI / 2 : s.face > 0 ? 0 : Math.PI;
  const way = s.flip ? 1 : -1;
  const head = base + way * lerp(-1.25, 1.15, easeOut(t));
  const tail = base + way * lerp(-1.25, 1.15, clamp(t * 1.5 - 0.5) ** 1.5);
  const r = 98;
  ctx.save();
  ctx.translate(lerp(p.px, p.x, alpha), lerp(p.py, p.y, alpha));
  ctx.fillStyle = css(g.theme.text);
  ctx.beginPath();
  const steps = 14;
  for (let i = 0; i <= steps; i++) {
    const a = lerp(tail, head, i / steps);
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  // Thin at the tail, full at the head.
  for (let i = steps; i >= 0; i--) {
    const u = i / steps;
    const a = lerp(tail, head, u);
    const w = 36 * Math.sin(Math.min(1, u * 1.08) * Math.PI * 0.62) * (1 - t * 0.55) * u;
    ctx.lineTo(Math.cos(a) * (r - w), Math.sin(a) * (r - w));
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function effects(ctx: Ctx, g: Game): void {
  const { fx, theme: th } = g;
  for (const r of fx.rings) {
    const t = r.life / r.max;
    ctx.strokeStyle = css(r.color, Math.min(1, t * 1.6));
    ctx.lineWidth = Math.max(0.5, r.width * t);
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.r, 0, TAU);
    ctx.stroke();
  }
  for (const s of fx.shards) {
    const t = Math.min(1, (s.life / s.max) * 1.8);
    const c = Math.cos(s.a);
    const n = Math.sin(s.a);
    const l = (s.len / 2) * t;
    const w = (s.wide / 2) * t;
    ctx.fillStyle = css(s.color);
    ctx.beginPath();
    ctx.moveTo(s.x + c * l, s.y + n * l);
    ctx.lineTo(s.x - c * l - n * w, s.y - n * l + c * w);
    ctx.lineTo(s.x - c * l + n * w, s.y - n * l - c * w);
    ctx.fill();
  }
  for (const f of fx.flyers) {
    if (f.delay > 0) continue;
    ctx.fillStyle = css(mix(th.lit, BONE, 0.4));
    ctx.beginPath();
    ctx.arc(f.x, f.y, 9 - f.t * 3, 0, TAU);
    ctx.fill();
  }
}

function shutters(ctx: Ctx, g: Game): void {
  ctx.fillStyle = css(g.wall);
  const h = SIZE - T;
  for (let i = 0; i < LANES; i++) {
    const t = clamp(g.shutter * 1.8 - (i / LANES) * 0.8);
    if (t > 0) ctx.fillRect(laneX(i) - 1, T, LANE_W + 2, h * easeOut(t));
  }
}

/** In the wall above the arena: your four edges, and his three lives. No words. */
function hud(ctx: Ctx, g: Game): void {
  if (g.scene === "ending" || g.scene === "done" || (g.scene === "intro" && g.wipe)) return;
  const { king: k, theme: th, player: p } = g;
  ctx.save();
  ctx.translate(L + 13, 20);
  square(ctx, p.edges, p.mend, th.player, th.playerEdge, 24);
  ctx.restore();
  const total = 560;
  const gap = 10;
  const w = (total - gap * 2) / 3;
  for (let i = 0; i < 3; i++) {
    // The last of him is on the left, so the bar drains toward the player's side.
    const x = R - total + i * (w + gap);
    const phase = 2 - i;
    const full = phase > k.phase ? 1 : phase < k.phase ? 0 : k.hp / PHASES[phase].hp;
    ctx.fillStyle = css(mix(g.wall, BONE, 0.14));
    ctx.fillRect(x, 16, w, 8);
    ctx.fillStyle = css(phase === k.phase && k.since < 0.08 ? BONE : RED);
    ctx.fillRect(x, 16, w * full, 8);
  }
}
