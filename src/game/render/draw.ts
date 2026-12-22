import { ACTS } from "../acts";
import type { Game } from "../game";
import { THORN, way } from "../path";
import { AMBER, BLOOD, BONE, INK, RED, css, mix, type RGB, type Theme } from "../palette";
import { save } from "../save";
import { FLOOR, L, LANES, LANE_W, PHRASE, R, SIDE, SIZE, SPIKE_Y, SUN, T, laneX } from "../tuning";
import { core, foe, king, player, points, slash, sleeper, square } from "./actors";
import { TAU, clamp, disc, easeOut, lerp, overshoot, type Ctx } from "./pen";
import { traceLetter } from "./wordmark";

const PIPE_W = LANE_W - 10;
const pipeX = (i: number): number => laneX(i) + 5;
const FONT = '"Jost Variable", Futura, "Century Gothic", sans-serif';

interface View {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
const seen = (v: View, x: number, y: number, w: number, h: number): boolean => x < v.x1 && x + w > v.x0 && y < v.y1 && y + h > v.y0;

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
  // The window stays where it is. The world goes past behind it.
  const cx = lerp(g.cam.px, g.cam.x, alpha);
  const cy = lerp(g.cam.py, g.cam.y, alpha);
  distance(ctx, g, cx, cy);
  if (g.word && !g.road) word(ctx, g);
  pipesOfWar(ctx, g);
  ctx.save();
  ctx.translate(-cx, -cy);
  const view: View = { x0: cx, y0: cy, x1: cx + SIZE, y1: cy + SIZE };
  warnings(ctx, g);
  // On the road he is a long way off, and running.
  const away = g.king.here && g.scene !== "turn" && !!g.road;
  if (away) king(ctx, g, alpha);
  spikes(ctx, g, view);
  slabs(ctx, g, view);
  thorns(ctx, g, view);
  wheels(ctx, g, view, alpha);
  bells(ctx, g, view);
  if (g.road && g.slips > 1) trail(ctx, g, view);
  for (const f of g.foes) foe(ctx, g, f, alpha);
  // His shots come out from under him.
  shots(ctx, g, alpha);
  if (g.king.here && !away) king(ctx, g, alpha);
  if (g.core) core(ctx, g, alpha);
  if (g.mark > 0.02) mark(ctx, g, alpha);
  points(ctx, g, alpha);
  streaks(ctx, g);
  player(ctx, g, alpha);
  slash(ctx, g, alpha);
  effects(ctx, g);
  ctx.restore();
  flyers(ctx, g);
  if (g.word && g.road) word(ctx, g);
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
    const top = g.tops[i] - hit * 26 + g.jolt[i];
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
    if (i === PHRASE - 1 && g.mark > 0.02) {
      // One pipe left to fill.
      ctx.strokeStyle = css(th.lit, g.mark * (0.45 + 0.35 * Math.sin(g.time * 9)));
      ctx.lineWidth = 5;
      ctx.strokeRect(x + 2.5, top + 2.5, PIPE_W - 5, SIZE);
    }
  }
}

/** Far off, hollow squares: somebody else's corners. They only go by when you do. */
function distance(ctx: Ctx, g: Game, cx: number, cy: number): void {
  const along = Math.abs(cx) + Math.abs(cy);
  const a = 0.075 * clamp(Math.min(along, SIDE - along) / 260);
  if (a <= 0.002) return;
  const cell = 330;
  const ox = cx * 0.42;
  const oy = cy * 0.42;
  ctx.strokeStyle = css(g.theme.text, a);
  ctx.lineWidth = 5;
  for (let i = Math.floor(ox / cell) - 1; i <= (ox + SIZE) / cell; i++) {
    for (let j = Math.floor(oy / cell) - 1; j <= (oy + SIZE) / cell; j++) {
      const h = Math.abs(Math.sin(i * 127.1 + j * 311.7) * 43758.5) % 1;
      const s = 60 + h * 150;
      ctx.strokeRect(i * cell - ox + h * 160, j * cell - oy + ((h * 7) % 1) * 160, s, s);
    }
  }
}

/** Seven down. A square closes round him, and it is yours. */
function mark(ctx: Ctx, g: Game, alpha: number): void {
  const { king: k } = g;
  const t = clamp(g.mark);
  const h = lerp(300, k.r * 1.62, overshoot(t)) + Math.sin(g.time * 9) * 4;
  ctx.save();
  ctx.translate(lerp(k.px, k.x, alpha), lerp(k.py, k.y, alpha));
  ctx.strokeStyle = css(g.theme.lit, t * 0.4);
  ctx.lineWidth = 3;
  ctx.strokeRect(-h, -h, h * 2, h * 2);
  ctx.strokeStyle = css(g.theme.lit, t);
  ctx.lineWidth = 9;
  ctx.beginPath();
  for (const x of [-1, 1]) {
    for (const y of [-1, 1]) {
      ctx.moveTo(x * h, y * h * 0.62);
      ctx.lineTo(x * h, y * h);
      ctx.lineTo(x * h * 0.62, y * h);
    }
  }
  ctx.stroke();
  ctx.restore();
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
  const x = 500 + (w.title ? 7 : 0);
  if (g.road) {
    // Out here things go by behind the words, some of them the same colour.
    ctx.lineJoin = "round";
    ctx.lineWidth = 14;
    ctx.strokeStyle = css(g.theme.field, a);
    ctx.strokeText(w.text, x, w.y);
  }
  ctx.fillText(w.text, x, w.y);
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

/** One row of thorns, from (0, 0) along x, pointing up. */
function row(ctx: Ctx, th: Theme, len: number, tall: number, body: RGB = th.spike): void {
  const n = Math.max(2, Math.round(len / 23));
  const w = len / n;
  ctx.fillStyle = css(body);
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    ctx.moveTo(i * w, 1);
    ctx.lineTo((i + 0.5) * w, -tall);
    ctx.lineTo((i + 1) * w, 1);
  }
  ctx.fill();
  ctx.fillStyle = css(th.spikeTip);
  ctx.beginPath();
  const k = Math.min(0.62, 19 / tall);
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * w;
    ctx.moveTo(x, -tall);
    ctx.lineTo(x + (w / 2) * k, -tall * (1 - k));
    ctx.lineTo(x - (w / 2) * k, -tall * (1 - k));
  }
  ctx.fill();
}

/** The thorns along the bottom of everything. */
function spikes(ctx: Ctx, g: Game, v: View): void {
  if (g.rise < 0.01) return;
  const { theme: th } = g;
  const y = g.thorny + (1 - g.rise) * 90;
  if (y - 20 > v.y1) return;
  const x = Math.floor((v.x0 + L) / 23) * 23;
  ctx.fillStyle = css(th.spike);
  ctx.fillRect(v.x0, y + 40, SIZE, 62);
  // Thorns grow on something. Red all the way down would be a wall of danger where there is only a roof.
  ctx.fillStyle = css(th.slab);
  ctx.fillRect(v.x0, y + 102, SIZE, SIZE + 200);
  ctx.save();
  ctx.translate(x, y + 41);
  row(ctx, th, 23 * 42, 51);
  ctx.restore();
}

const TURN = { u: 0, r: Math.PI / 2, d: Math.PI, l: -Math.PI / 2 } as const;

function thorns(ctx: Ctx, g: Game, v: View): void {
  for (const t of g.arena.thorns) {
    if (!seen(v, t.x - 10, t.y - 10, t.w + 20, t.h + 20)) continue;
    ctx.save();
    // Rooted in the face behind them.
    if (t.way === "u") ctx.translate(t.x, t.y + t.h);
    else if (t.way === "d") ctx.translate(t.x + t.w, t.y);
    else if (t.way === "r") ctx.translate(t.x, t.y);
    else ctx.translate(t.x + t.w, t.y + t.h);
    ctx.rotate(TURN[t.way]);
    row(ctx, g.theme, t.way === "u" || t.way === "d" ? t.w : t.h, THORN + 4);
    ctx.restore();
  }
}

/** Stuck? This is the way: your own arc from one thing to the next, in your colour. */
function trail(ctx: Ctx, g: Game, v: View): void {
  const { path, leg } = g.road!;
  if (path.dy > 0) return;
  const stops = way(path, leg);
  ctx.fillStyle = css(g.theme.lit, 0.5);
  for (let i = 1; i < stops.length; i++) {
    const [a, b] = [stops[i - 1], stops[i]];
    if (Math.hypot(b.x - a.x, b.y - a.y) > 330 || !seen(v, Math.min(a.x, b.x), b.y - 200, Math.abs(b.x - a.x), 400)) continue;
    const rise = Math.max(40, 120 - Math.max(0, a.y - b.y) / 2);
    for (let k = 1; k < 9; k++) {
      const t = k / 9;
      // They run along it, so you can see which way.
      const near = 1 - Math.abs((((g.time * 1.1 - i - t) % 3) + 3) % 3 - 0.5);
      disc(ctx, lerp(a.x, b.x, t), lerp(a.y, b.y, t) - 58 - 4 * rise * t * (1 - t), 3 + 2.5 * Math.max(0, near));
      ctx.fill();
    }
  }
}

/** Saws. Round, because they turn; toothed, because they bite. */
function wheels(ctx: Ctx, g: Game, v: View, alpha: number): void {
  const { theme: th } = g;
  for (const w of g.arena.wheels) {
    const x = lerp(w.px, w.x, alpha);
    const y = lerp(w.py, w.y, alpha);
    const { ax = 0, ay = 0, orbit = 0 } = w.def;
    const span = Math.max(ax, ay, orbit * 2) + w.r + 20;
    const hx = w.def.x + w.ox;
    const hy = w.def.y + w.oy;
    if (!seen(v, hx - span, hy - span, span * 2, span * 2)) continue;
    ctx.strokeStyle = css(th.text, 0.16);
    ctx.lineWidth = 3;
    ctx.beginPath();
    if (orbit) ctx.arc(hx, hy, orbit, 0, TAU);
    else {
      ctx.moveTo(hx - ax, hy - ay);
      ctx.lineTo(hx + ax, hy + ay);
      for (const d of [-1, 1]) {
        ctx.moveTo(hx + d * ax - (ay ? 9 : 0), hy + d * ay - (ax ? 9 : 0));
        ctx.lineTo(hx + d * ax + (ay ? 9 : 0), hy + d * ay + (ax ? 9 : 0));
      }
    }
    ctx.stroke();
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(w.a);
    const teeth = 9;
    const saw = (r: number, deep: number) => {
      ctx.beginPath();
      for (let i = 0; i < teeth; i++) {
        const a = (i / teeth) * TAU;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.lineTo(Math.cos(a + 0.16) * (r - deep), Math.sin(a + 0.16) * (r - deep));
      }
      ctx.closePath();
    };
    const r = w.r * (1.18 + w.kick * 0.12);
    saw(r + 7, 9);
    ctx.fillStyle = css(th.field);
    ctx.fill();
    saw(r, 11);
    ctx.fillStyle = css(mix(RED, BONE, clamp(w.kick * 3 - 2.2)));
    ctx.fill();
    disc(ctx, 0, 0, w.r * 0.52);
    ctx.fillStyle = css(BLOOD);
    ctx.fill();
    disc(ctx, 0, 0, w.r * 0.17);
    ctx.fillStyle = css(BONE);
    ctx.fill();
    ctx.restore();
  }
}

function slabs(ctx: Ctx, g: Game, v: View): void {
  const { theme: th } = g;
  for (const s of g.arena.slabs) {
    const y = s.y + s.dip;
    if (!seen(v, s.x - 80, y - 10, s.w + 160, s.h + (s.sinks ? SIZE : 10))) continue;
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
    if (s.id === "block") {
      // The case of the organ: grooves, so you can see how fast it goes by.
      ctx.fillStyle = css(mix(th.slab, th.field, 0.3));
      const n = Math.max(1, Math.round(s.w / 48));
      const m = Math.max(1, Math.round(s.h / 160));
      if (s.w > 100 && s.w < 900 && s.h > 100) for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) ctx.fillRect(s.x + ((i + 0.5) * s.w) / n - 7, y + (j * s.h) / m + 16, 14, s.h / m - 32);
      if (s.bare) continue;
    }
    ctx.fillStyle = css(th.edge);
    ctx.fillRect(s.x, y, s.w, 4);
  }
}

function bells(ctx: Ctx, g: Game, v: View): void {
  const { theme: th } = g;
  for (const b of g.arena.bells) {
    if (b.born <= 0 || !seen(v, b.x - 120, b.y - 800, 240, 1600)) continue;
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
      if (b.letter === "O" && b.w > 100 && !b.falling) {
        const c = b.w * 0.34;
        ctx.fillStyle = css(th.field);
        ctx.fillRect(-c / 2, -c / 2, c, c);
        sleeper(ctx, c, g.eye * (Math.sin(g.time * 0.9) > 0.985 ? 0.1 : 1), g.player.x - b.x, g.player.y - b.y, save.wins > 0);
      }
      ctx.restore();
      continue;
    }
    // Hung on a thread from the ceiling; a circle, because circles are safe.
    const y = lerp(b.hook, b.y, easeOut(b.born));
    ctx.save();
    ctx.translate(b.x, b.hook);
    ctx.rotate(b.a);
    ctx.strokeStyle = css(th.text, 0.2);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, y - b.hook - 20);
    if (b.hook !== T) {
      ctx.moveTo(-11, 0);
      ctx.lineTo(11, 0);
    }
    ctx.stroke();
    ctx.translate(0, y - b.hook);
    ctx.scale(1 + b.sq, 1 - b.sq);
    const r = 20 + b.ring * 5;
    if (b.rest > 0) {
      // Spent. It fills again from the bottom.
      const full = 1 - b.rest / b.spent;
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
  const { fx } = g;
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
}

function flyers(ctx: Ctx, g: Game): void {
  const { theme: th } = g;
  for (const f of g.fx.flyers) {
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

/** In the wall above the window: your four edges, and the four sides of the world. No words. */
function hud(ctx: Ctx, g: Game): void {
  if (g.scene === "ending" || g.scene === "home" || g.scene === "done" || (g.scene === "intro" && g.wipe)) return;
  const { theme: th, player: p } = g;
  ctx.save();
  ctx.translate(L + 13, 20);
  square(ctx, p.edges, p.mend, th.player, th.playerEdge, 24);
  ctx.restore();

  // The map is a square: up, right, down and home. You start at the bottom left of it.
  const h = 11;
  const at = (lap: number): [number, number] => {
    const side = Math.min(3, Math.floor(lap));
    const t = lap - side;
    return ([[-h, h - 2 * h * t], [-h + 2 * h * t, -h], [h, -h + 2 * h * t], [h - 2 * h * t, h]] as [number, number][])[side];
  };
  ctx.save();
  ctx.translate(R - 13, 20);
  ctx.lineWidth = 3;
  ctx.lineCap = "square";
  ctx.strokeStyle = css(mix(g.wall, th.text, 0.22));
  ctx.strokeRect(-h, -h, h * 2, h * 2);
  ctx.strokeStyle = css(th.text);
  ctx.beginPath();
  ctx.moveTo(-h, h);
  for (let i = 1; i <= g.lap; i++) ctx.lineTo(...at(i));
  const [x, y] = at(g.lap);
  ctx.lineTo(x, y);
  ctx.stroke();
  ctx.fillStyle = css(th.player);
  ctx.fillRect(x - 5, y - 5, 10, 10);
  ctx.restore();

  // How many more times he needs to hear it before he runs.
  if (g.road) return;
  const here = ACTS.flatMap((a, i) => (a.corner === g.stop ? [i] : []));
  here.forEach((n, i) => {
    disc(ctx, R - 46 - (here.length - 1 - i) * 19, 20, 5.5);
    ctx.strokeStyle = css(mix(g.wall, th.text, 0.6));
    ctx.lineWidth = 2.5;
    ctx.stroke();
    if (n >= g.act) return;
    ctx.fillStyle = css(th.lit);
    ctx.fill();
  });
}
