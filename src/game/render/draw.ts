import { ACTS } from "../acts";
import type { Game } from "../game";
import { AMBER, BONE, INK, RED, THEMES, css, mix, type RGB, type Theme } from "../palette";
import type { Way } from "../king";
import { PATHS } from "../path";
import { FAR, FLOOR, L, LANES, LANE_W, R, SIZE, SPIKE_Y, SUN, T, laneX } from "../tuning";
import { core, foe, king, player, points, shield, slash, square } from "./actors";
import { blob, halo, ink, over, print, sheet, wander } from "./ink";
import { drawOrgan } from "./instruments";
import { TAU, clamp, disc, easeOut, lerp, type Ctx } from "./pen";
import { drawSheet, drawSky, fit, isDay, prepare, printNext, reprint, snap, type Look } from "./scenery";
import { bells, slabs, spikes, thorns, trail, wheels, type View } from "./stage";

const FONT = '"Jost Variable", Futura, "Century Gothic", sans-serif';

export function draw(ctx: Ctx, g: Game, scale: number, alpha: number): void {
  const { fx, theme } = g;
  fit(scale, theme);
  ready(g);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.globalAlpha = 1;
  ctx.fillStyle = css(g.wall);
  ctx.fillRect(0, 0, SIZE, SIZE);
  const [sx, sy] = [fx.shakeX, fx.shakeY].map((v) => Math.round(v * scale) / scale);
  ctx.translate(sx, sy);

  const cx = lerp(g.cam.px, g.cam.x, alpha);
  const cy = lerp(g.cam.py, g.cam.y, alpha);
  const look: Look = { cx, cy, time: g.time, sx, sy };
  // Nothing is clipped to the window. The wall goes on last, over whatever sticks out.
  through(ctx, g, (th) => room(ctx, g, th, look));
  // The flash is behind everyone: the world whites out and the figures stay sharp against it.
  if (fx.flash > 0) {
    ctx.fillStyle = css(theme.text, Math.min(1, fx.flash * 1.4));
    ctx.fillRect(0, 0, SIZE, SIZE);
  }
  // The window stays where it is. The world goes past behind it.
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
  if (g.king.here && !away) {
    thread(ctx, g, alpha);
    king(ctx, g, alpha);
    if (g.scene === "fight") shield(ctx, g, alpha);
  }
  if (g.core) core(ctx, g, alpha);
  points(ctx, g, alpha);
  streaks(ctx, g);
  player(ctx, g, alpha);
  slash(ctx, g, alpha);
  effects(ctx, g);
  ctx.restore();
  flyers(ctx, g);
  through(ctx, g, (th) => drawSheet(ctx, th, "front", look));
  motes(ctx, g, cx, cy, true);
  if (g.word && g.road) word(ctx, g);
  if (g.shutter > 0) shutters(ctx, g);
  surround(ctx, g, scale);

  if (g.scene !== "title") hud(ctx, g);
}

/** Once for the place we are in; twice, one inside a spreading circle, when it is turning into another. */
function through(ctx: Ctx, g: Game, paint: (th: Theme) => void): void {
  if (!g.wipe) {
    paint(g.theme);
    return;
  }
  const { x, y, r, from } = g.wipe;
  paint(from);
  ctx.save();
  ctx.beginPath();
  if (r > 0) blob(ctx, x, y, r, 9, 3);
  ctx.clip();
  paint(g.theme);
  ctx.restore();
}

/** Scenery is printed before anyone needs it, one sheet a frame, while there is something else to look at. */
let printed: Theme | null = null;
function ready(g: Game): void {
  if (g.theme !== printed) {
    printed = g.theme;
    prepare(g.theme, ...next(g.theme));
  }
  beat++;
  if (beat % 3 === 0 && reprint()) {
    printed = null;
    return;
  }
  // In the middle of anything, only while the world is holding its breath.
  const busy = g.scene === "fight" || g.scene === "path";
  if (busy ? g.held : beat % 4 === 0) printNext();
}
let beat = 0;
const ORDER: readonly Theme[] = [THEMES.light, ...ACTS.flatMap((a, i) => [a.theme, ...(ACTS[i + 1]?.corner === a.corner ? [] : PATHS[a.corner].themes)])];
const next = (th: Theme): Theme[] => {
  const i = ORDER.indexOf(th);
  return i < 0 ? [] : [...new Set(ORDER.slice(i + 1, i + 3))].filter((t) => t !== th);
};

/** Everything behind the fight, from the sky forward. */
function room(ctx: Ctx, g: Game, th: Theme, look: Look): void {
  ctx.save();
  // The sky is too far away to be shaken.
  ctx.translate(-look.sx, -look.sy);
  drawSky(ctx, th, g.sun);
  ctx.restore();
  drawSheet(ctx, th, "far", look);
  organs(ctx, g, th, look, true);
  shafts(ctx, g, th);
  drawSheet(ctx, th, "mid", look);
  motes(ctx, g, look.cx, look.cy, false);
  organs(ctx, g, th, look, false);
  drawSheet(ctx, th, "near", look);
}

/** What fills up as you play. On the road it is a part of the distance, and goes by as slowly as that does. */
function organs(ctx: Ctx, g: Game, th: Theme, look: Look, far: boolean): void {
  for (const o of [g.organWas, g.organ]) {
    if (!o || o.far !== far) continue;
    const [x, y] = [snap((o.home.x - look.cx) * FAR), snap((o.home.y - look.cy) * FAR)];
    ctx.save();
    ctx.translate(x - look.sx * 0.45, y - look.sy * 0.45);
    if (o === g.organ) drawOrgan(ctx, o, th, g.time, g.pulse, g.jolt, x, y);
    else drawOrgan(ctx, o, th, g.time, NONE, NONE, x, y);
    ctx.restore();
  }
}
const NONE = new Array<number>(16).fill(0);

const SUNLIT: RGB = [255, 251, 242];

/** Light from it, falling across everything that isn't close. */
function shafts(ctx: Ctx, g: Game, th: Theme): void {
  const day = isDay(th);
  const strength = (day ? 0.2 : 0.085) * clamp(g.sun / 120 + 0.25);
  ctx.save();
  ctx.translate(SUN.x, SUN.y);
  for (let i = 0; i < 5; i++) {
    const a = 0.34 + i * 0.27 + Math.sin(g.time * 0.11 + i * 2.2) * 0.04;
    const w = 0.035 + 0.03 * ((i * 7) % 3);
    ctx.fillStyle = css(day ? SUNLIT : mix(th.haze, BONE, 0.3), strength * (0.7 + 0.3 * Math.sin(g.time * 0.5 + i * 1.9)));
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a - w) * 1500, Math.sin(a - w) * 1500);
    ctx.lineTo(Math.cos(a + w) * 1500, Math.sin(a + w) * 1500);
    ctx.fill();
  }
  ctx.restore();
}

/** Dust, near and far. The near ones are out of focus and go by faster. */
function motes(ctx: Ctx, g: Game, cx: number, cy: number, front: boolean): void {
  const { theme: th } = g;
  const wrap = (v: number) => ((v % 1080) + 1080) % 1080 - 40;
  const color = isDay(th) ? mix(th.slab, BONE, 0.3) : mix(th.haze, BONE, 0.5);
  const n = front ? 9 : 30;
  for (let i = 0; i < n; i++) {
    const a = Math.abs(Math.sin(i * 12.9 + (front ? 4 : 1)) * 9973) % 1;
    const b = Math.abs(Math.sin(i * 78.2 + (front ? 9 : 2)) * 6151) % 1;
    const p = front ? 1.2 + a * 0.35 : 0.35 + b * 0.5;
    const x = wrap(a * 1080 + g.time * (6 + b * 12) + wander(g.time * 0.23 + i * 7) * 34 - cx * p);
    const y = wrap(b * 1080 - g.time * (5 + a * 9) + wander(g.time * 0.19 + i * 5) * 26 - cy * p);
    const s = front ? 15 + a * 17 : 1.3 + a * 2.1;
    const alpha = front ? 0.13 : 0.24 + 0.24 * Math.sin(g.time * 1.3 + i);
    if (front) halo(ctx, x, y, s, color, alpha);
    else {
      ctx.fillStyle = css(color, Math.max(0.03, alpha));
      disc(ctx, x, y, s);
      ctx.fill();
    }
  }
}

/** The window: a hole cut in a thick board, so everything in it is inside something. */
let depth: HTMLCanvasElement | null = null;
let hole: Path2D | null = null;
function surround(ctx: Ctx, g: Game, scale: number): void {
  if (!hole || depth?.width !== Math.round(SIZE * scale)) {
    hole = new Path2D();
    hole.rect(-60, -60, SIZE + 120, SIZE + 120);
    const e = (q: number, k: number) => wander(q / 27 + k * 31) * 2.3;
    hole.moveTo(L + e(1100, 0), SIZE + 60);
    for (let y = SIZE + 40; y > T; y -= 24) hole.lineTo(L + e(y, 0), y);
    for (let x = L; x < R; x += 24) hole.lineTo(x, T + e(x, 1));
    for (let y = T; y < SIZE + 60; y += 24) hole.lineTo(R + e(y, 2), y);
    hole.lineTo(R, SIZE + 60);
    hole.closePath();
    const [c, q] = sheet(SIZE * scale, SIZE * scale);
    q.scale(scale, scale);
    // Its shadow, thickest under the edges the light comes over.
    for (const [blur, dx, dy, a] of [[26, 10, 16, 0.7], [90, 0, 0, 0.5]] as const) {
      q.save();
      q.clip(hole, "nonzero");
      q.shadowColor = `rgb(0 0 0 / ${a})`;
      q.shadowBlur = blur * scale;
      // Drawn from off to one side, so that only the shadow of it lands here.
      q.shadowOffsetX = (3000 + dx) * scale;
      q.shadowOffsetY = dy * scale;
      q.translate(-3000, 0);
      q.fill(hole, "evenodd");
      q.restore();
    }
    q.globalCompositeOperation = "destination-out";
    q.fill(hole, "evenodd");
    depth = c;
  }
  ctx.globalAlpha = isDay(g.theme) ? 0.3 : 0.8;
  // There is none of it in the middle.
  const [e, k] = [Math.round(150 * scale), 1 / scale];
  const [w, h] = [depth.width, depth.height];
  for (const [x, y, dw, dh] of [[0, 0, e, h], [w - e, 0, e, h], [e, 0, w - e * 2, e]]) ctx.drawImage(depth, x, y, dw, dh, x * k, y * k, dw * k, dh * k);
  ctx.globalAlpha = 1;
  ctx.fillStyle = css(g.wall);
  ctx.fill(hole, "evenodd");
  ctx.strokeStyle = css(mix(g.wall, g.theme.text, 0.2), 0.8);
  ctx.lineWidth = 2;
  ctx.stroke(hole);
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
  const x = 500 + (w.title ? 7 : 0);
  if (g.road) {
    // Out here things go by behind the words, some of them the same colour.
    ctx.lineJoin = "round";
    ctx.lineWidth = 14;
    ctx.strokeStyle = css(g.theme.field, a);
    ctx.strokeText(w.text, x, w.y);
  }
  ctx.fillText(w.text, x, w.y);
  // Set in wood, inked once too few times.
  ctx.globalAlpha = a * 0.34;
  ctx.fillStyle = print(ctx, isDay(g.theme) ? "bare" : "worn");
  ctx.fillText(w.text, x, w.y);
  ctx.globalAlpha = 1;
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
      // Laid on so hard and fast that it has barely stayed inside the lines.
      const bar = (wide: number, rough: number, k0: number) => {
        const m = x + w / 2;
        const s = Math.floor(p.t * 24) * 3.7 + p.lane * 11 + k0;
        ctx.beginPath();
        for (let y = T - 10; y <= SIZE + 10; y += 30) ctx.lineTo(m - wide / 2 + wander(y / 34 + s) * rough, y);
        for (let y = SIZE + 10; y >= T - 10; y -= 30) ctx.lineTo(m + wide / 2 + wander(y / 34 + s + 50) * rough, y);
        ctx.closePath();
      };
      halo(ctx, x + w / 2, SIZE / 2, SIZE * 0.62, RED, 0.3 * k);
      bar(ww, 3 * k, 0);
      ink(ctx, RED, 0.4);
      over(ctx, "shine", 0.1);
      bar(ww * 0.42 * (1 - t * 0.6), 5 * k, 7);
      ink(ctx, BONE, 0.3);
    }
  }
}

/** What he is swinging on. It is only thread, and he is not light. */
function thread(ctx: Ctx, g: Game, alpha: number): void {
  const { king: k } = g;
  if (!k.thread) return;
  const [x, y] = [lerp(k.px, k.x, alpha), lerp(k.py, k.y, alpha)];
  const give = clamp(Math.abs(k.vx) / 900) * 26 * -Math.sign(k.vx);
  for (const [w, c, a] of [[8, INK, 0.3], [3.5, g.theme.text, 0.85]] as const) {
    ctx.strokeStyle = css(c, a);
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(k.thread.x, k.thread.y);
    ctx.quadraticCurveTo((k.thread.x + x) / 2 + give, (k.thread.y + y) / 2, x, y);
    ctx.stroke();
  }
  ctx.fillStyle = css(g.theme.text);
  disc(ctx, k.thread.x, k.thread.y + 5, 9);
  ctx.fill();
}

/**
 * Where he is about to go: all of it, as wide as he is. It fills from his end, with arrows running along the
 * part that is full. When it clicks it has stopped moving, and when it is full he goes.
 */
function warnings(ctx: Ctx, g: Game): void {
  const w = g.king.warning;
  if (w) for (const way of w.ways) lane(ctx, g, way, w.t, w.locked);
  for (const s of g.shots) {
    if (s.mode !== "hang") continue;
    const t = clamp(s.age / s.wait);
    lane(ctx, g, { pts: [[s.x, T], [s.x, g.arena.groundAt(s.x) ?? SPIKE_Y]], w: 58 }, t, t > 0.7);
  }
}

function lane(ctx: Ctx, g: Game, { pts, w }: Way, t: number, locked: boolean): void {
  const n = pts.length;
  const at: number[] = [0];
  for (let i = 1; i < n; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const long = at[n - 1];
  if (long < 2) return;
  const loop = Math.hypot(pts[0][0] - pts[n - 1][0], pts[0][1] - pts[n - 1][1]) < 2;
  /** So far along it, and which way it is going there. */
  const point = (d: number): [number, number, number] => {
    let i = 1;
    while (i < n - 1 && at[i] < d) i++;
    const u = (d - at[i - 1]) / (at[i] - at[i - 1] || 1);
    const [a, b] = [pts[i - 1], pts[i]];
    return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), Math.atan2(b[1] - a[1], b[0] - a[0])];
  };
  const trace = (to: number) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => at[i] <= to && ctx.lineTo(x, y));
    const [x, y] = point(to);
    ctx.lineTo(x, y);
  };
  const kick = locked ? Math.exp(-Math.max(0, t - 0.62) * 9) : 0;
  const flash = t > 0.88 ? 0.5 + 0.5 * Math.sin(g.time * 70) : 0;
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = loop ? "butt" : "round";
  trace(long);
  ctx.strokeStyle = css(AMBER, locked ? 0.2 : 0.11);
  ctx.lineWidth = w;
  ctx.stroke();
  trace(long * easeOut(clamp(t / 0.94)));
  ctx.strokeStyle = css(mix(AMBER, BONE, flash * 0.7), (locked ? 0.34 : 0.2) + flash * 0.25);
  ctx.lineWidth = w - 8;
  ctx.stroke();
  // Both sides of it, drawn by hand.
  ctx.strokeStyle = css(mix(AMBER, BONE, kick * 0.6));
  ctx.lineWidth = (locked ? 6 : 3) + kick * 7;
  ctx.lineCap = "round";
  const steps = Math.max(2, Math.ceil(long / 26));
  for (const side of [-1, 1]) {
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const [x, y, a] = point((i / steps) * long);
      const o = side * (w / 2 + wander(i * 1.7 + side) * 1.6 + kick * 9);
      ctx.lineTo(x - Math.sin(a) * o, y + Math.cos(a) * o);
    }
    ctx.stroke();
  }
  if (!loop) {
    // This is where he stops.
    const [x, y, a] = point(long);
    ctx.beginPath();
    ctx.arc(x, y, w / 2 + kick * 9, a - Math.PI / 2, a + Math.PI / 2);
    ctx.stroke();
  }
  // Arrows, hurrying.
  const size = Math.min(17, w * 0.24);
  ctx.lineWidth = Math.max(4, size * 0.42);
  ctx.lineJoin = "miter";
  const gap = Math.max(58, size * 5);
  for (let d = (g.time * (locked ? 420 : 150)) % gap; d < long * easeOut(clamp(t / 0.94)) - size; d += gap) {
    const [x, y, a] = point(d);
    const [c, q] = [Math.cos(a), Math.sin(a)];
    ctx.strokeStyle = css(mix(AMBER, BONE, 0.35), locked ? 0.95 : 0.7);
    ctx.beginPath();
    ctx.moveTo(x - c * size - q * size, y - q * size + c * size);
    ctx.lineTo(x + c * size * 0.4, y + q * size * 0.4);
    ctx.lineTo(x - c * size + q * size, y - q * size - c * size);
    ctx.stroke();
  }
  ctx.restore();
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
    const c = f.lane === null ? mix(g.ward.hue, BONE, 0.5) : mix(g.ward.hue, th.lit, 0.25);
    halo(ctx, f.x, f.y, 44, c, 0.5);
    ctx.fillStyle = css(c);
    disc(ctx, f.x, f.y, f.lane === null ? 10 - f.t * 3 : 7);
    ctx.fill();
  }
}

function shutters(ctx: Ctx, g: Game): void {
  ctx.fillStyle = css(g.wall);
  const h = SIZE - T;
  for (let i = 0; i < LANES; i++) {
    const t = clamp(g.shutter * 1.8 - (i / LANES) * 0.8);
    if (t > 0) ctx.fillRect(laneX(i) - 1, T - 8, LANE_W + 2, (h + 8) * easeOut(t));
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

  if (g.scene === "fight" && !g.road) health(ctx, g);
}

/** What he has left, in as many pieces as he has shields. Under glass until you break it. */
function health(ctx: Ctx, g: Game): void {
  const { theme: th } = g;
  const { bars } = ACTS[g.act];
  const { hue } = g.ward;
  const gap = 10;
  const w = (400 - gap * (bars - 1)) / bars;
  const h = 13;
  const y = 20 - h / 2;
  const per = g.hpMax / bars;
  const solid = g.exposed ? 0 : g.shield;
  const shape = (x: number, a: number, b: number) => {
    // Cut on the slant, like the ends of a ribbon.
    ctx.beginPath();
    ctx.moveTo(x + a * w + 3, y);
    ctx.lineTo(x + b * w + 3, y);
    ctx.lineTo(x + b * w - 3, y + h);
    ctx.lineTo(x + a * w - 3, y + h);
    ctx.closePath();
  };
  for (let i = 0; i < bars; i++) {
    const x = 300 + i * (w + gap);
    const full = (v: number) => clamp((v - i * per) / per);
    shape(x, 0, 1);
    ink(ctx, mix(g.wall, th.text, 0.16), 0.3);
    const [now, was] = [full(g.hp), full(g.hpWas)];
    if (was > now + 0.002) {
      shape(x, now, was);
      ctx.fillStyle = css(BONE);
      ctx.fill();
    }
    if (now > 0) {
      shape(x, 0, now);
      ink(ctx, mix(RED, mix(g.wall, hue, 0.22), solid * 0.5), 0.45);
    }
    shape(x, 0, 1);
    ctx.strokeStyle = css(mix(mix(g.wall, th.text, 0.4), hue, solid), 0.5 + solid * 0.5);
    ctx.lineWidth = 1.5 + solid * 1.2;
    ctx.stroke();
  }
}
