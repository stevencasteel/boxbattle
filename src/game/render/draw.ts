import type { Game } from "../game";
import { AMBER, BONE, INK, RED, css, mix, type RGB, type Theme } from "../palette";
import { save } from "../save";
import { FLOOR, L, LANES, LANE_W, PHASES, R, SIZE, SPIKE_Y, SUN, T, laneX, pipeTop } from "../tuning";
import { core, foe, king, player, points, slash, sleeper, square } from "./actors";
import { TAU, clamp, disc, easeOut, lerp, type Ctx } from "./pen";
import { traceLetter } from "./wordmark";

const PIPE_W = LANE_W - 10;
const pipeX = (i: number): number => laneX(i) + 5;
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
  for (const f of g.foes) foe(ctx, g, f, alpha);
  // His shots come out from under him.
  shots(ctx, g, alpha);
  if (g.king.here) king(ctx, g, alpha);
  if (g.core) core(ctx, g, alpha);
  points(ctx, g, alpha);
  streaks(ctx, g);
  player(ctx, g, alpha);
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
  sun(ctx, g, th);
  for (let i = 0; i < LANES; i++) {
    const glow = g.glow[i];
    const hit = g.pulse[i];
    const top = pipeTop(i) - hit * 26 + g.jolt[i];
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

/** What he has been getting farther away from. */
function sun(ctx: Ctx, g: Game, th: Theme): void {
  const r = g.sun * (1 + Math.sin(g.time * 0.8) * 0.012);
  // By day it is paper; by night it is only a paler piece of the dark.
  const day = clamp((th.field[1] - 60) / 150);
  const glow = mix(mix(th.slab, BONE, 0.06), SUNLIT, day);
  ctx.save();
  ctx.beginPath();
  ctx.rect(L, T, R - L, SIZE - T);
  ctx.clip();
  ctx.fillStyle = css(mix(th.field, glow, 0.35));
  disc(ctx, SUN.x, SUN.y, r * 1.32 + 6);
  ctx.fill();
  ctx.fillStyle = css(glow);
  disc(ctx, SUN.x, SUN.y, r);
  ctx.fill();
  ctx.restore();
}
const SUNLIT: RGB = [255, 251, 242];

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
  } else if (w.kind === "toss") {
    // How far each one will go before it turns round.
    for (const a of w.angles) {
      const reach = k.r + 410 * easeOut(w.t);
      const c = Math.cos(a);
      const s = Math.sin(a);
      ctx.lineWidth = 2 + 3 * w.t;
      ctx.beginPath();
      ctx.moveTo(k.x + c * k.r, k.y + s * k.r);
      ctx.lineTo(k.x + c * reach, k.y + s * reach);
      ctx.moveTo(k.x + c * (reach - 18) - s * 16, k.y + s * (reach - 18) + c * 16);
      ctx.lineTo(k.x + c * reach, k.y + s * reach);
      ctx.lineTo(k.x + c * (reach - 18) + s * 16, k.y + s * (reach - 18) - c * 16);
      ctx.stroke();
    }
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
    if (s.glide && !s.leaving) {
      // The rail it runs on.
      const home = s.tx + s.tw / 2;
      const reach = Math.abs(s.glide) + s.tw / 2;
      ctx.fillStyle = css(th.text, 0.13);
      ctx.fillRect(home - reach, y + 6, reach * 2, 2);
      ctx.fillRect(home - reach - 1, y, 2, 14);
      ctx.fillRect(home + reach - 1, y, 2, 14);
    }
    if (s.sinks && !s.leaving) {
      // A piston: anything on a post like this is going down.
      ctx.fillStyle = css(th.slab, 0.55);
      ctx.fillRect(s.x + s.w / 2 - 7, y + s.h, 14, SIZE);
      ctx.fillStyle = css(th.edge, 0.4 + 0.5 * clamp(s.sunk / 60));
      ctx.beginPath();
      ctx.moveTo(s.x + s.w / 2 - 9, y + s.h + 9);
      ctx.lineTo(s.x + s.w / 2 + 9, y + s.h + 9);
      ctx.lineTo(s.x + s.w / 2, y + s.h + 19);
      ctx.fill();
    }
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
    if (b.letter) {
      ctx.save();
      ctx.translate(b.x, b.y - b.lift + b.h / 2);
      ctx.rotate(b.a);
      // Falling letters stretch; landed ones squash from the foot up.
      const fall = b.lift > 0 ? Math.min(0.22, -b.liftV / 9000) : 0;
      ctx.scale(1 + b.sq * 0.8 - fall * 0.6, 1 - b.sq + fall);
      ctx.translate(0, -b.h / 2);
      ctx.fillStyle = css(mix(INK, th.lit, b.falling ? 0 : b.ring));
      ctx.beginPath();
      traceLetter(ctx, b.letter, -b.w / 2, -b.h / 2, b.w);
      ctx.fill("evenodd");
      if (b.letter === "O" && b.w > 100 && !b.falling && g.scene === "title") {
        const c = b.w * 0.34;
        ctx.fillStyle = css(th.field);
        ctx.fillRect(-c / 2, -c / 2, c, c);
        sleeper(ctx, c, g.eye * (Math.sin(g.time * 0.9) > 0.985 ? 0.1 : 1), g.player.x - b.x, g.player.y - b.y, save.wins > 0);
      }
      ctx.restore();
      continue;
    }
    // Hung on a thread from the ceiling; a circle, because circles are safe.
    const y = lerp(T, b.y, easeOut(b.born));
    ctx.save();
    ctx.translate(b.x, T);
    ctx.rotate(b.a);
    ctx.strokeStyle = css(th.text, 0.2);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, y - T - 20);
    ctx.stroke();
    ctx.translate(0, y - T);
    ctx.scale(1 + b.sq, 1 - b.sq);
    const r = 20 + b.ring * 5;
    if (b.rest > 0) {
      // Spent. It fills again from the bottom.
      const full = 1 - b.rest / 1.1;
      disc(ctx, 0, 0, r);
      ctx.fillStyle = css(th.field);
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = css(th.text, 0.45);
      ctx.fillRect(-30, r - full * r * 2, 60, 80);
      ctx.restore();
      ctx.strokeStyle = css(th.text, 0.6);
      ctx.lineWidth = 3;
      ctx.stroke();
    } else {
      disc(ctx, 0, 0, r);
      ctx.fillStyle = css(th.text);
      ctx.fill();
    }
    ctx.restore();
  }
}

function shots(ctx: Ctx, g: Game, alpha: number): void {
  if (!g.shots.length) return;
  const { theme: th } = g;
  const pass = (grow: number, color: RGB, waves: boolean) => {
    ctx.fillStyle = css(color);
    ctx.beginPath();
    for (const s of g.shots) {
      if (s.kind === "point") continue;
      const x = lerp(s.px, s.x, alpha);
      const y = lerp(s.py, s.y, alpha);
      if (s.kind === "wave") {
        if (!waves) continue;
        // Three crests, the first the tallest, the others hurrying after it.
        const d = Math.sign(s.vx);
        for (let i = 0; i < 3; i++) {
          const born = clamp(s.age / 0.1 - i * 0.7);
          const h = (50 - i * 15 + Math.sin(s.age * 30 + i * 2) * 5) * born;
          const cx = x - d * i * 23;
          if (h <= 0 || g.arena.groundAt(cx) === null) continue;
          ctx.moveTo(cx + d * 17, FLOOR);
          ctx.lineTo(cx + d * 9, FLOOR - h);
          ctx.lineTo(cx - d * 21, FLOOR);
          ctx.closePath();
        }
      } else {
        const born = Math.min(1, s.age / 0.08 + 0.3);
        const r = Math.max(0, s.r * born + grow);
        const a = Math.atan2(s.vy, s.vx);
        const k = 1.06 + Math.min(0.2, Math.hypot(s.vx, s.vy) / 2600) + (1 - born) * 0.5;
        ctx.moveTo(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k);
        ctx.ellipse(x, y, r * k, r / k, a, 0, TAU);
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
    ctx.fillStyle = css(f.lane === null ? mix(th.lit, BONE, 0.4) : th.lit);
    disc(ctx, f.x, f.y, f.lane === null ? 10 - f.t * 3 : 6);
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
    const now = phase === k.phase;
    if (now) {
      ctx.fillStyle = css(BONE);
      ctx.fillRect(x, 16, (w * k.ghost) / PHASES[phase].hp, 8);
    }
    ctx.fillStyle = css(now && k.since < 0.07 ? BONE : RED);
    ctx.fillRect(x, 16, w * full, 8);
  }
}
