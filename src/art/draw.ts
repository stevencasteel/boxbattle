import { TAU, clamp, easeOut, lerp } from "@/engine/math";
import { FIGHTS } from "@/game/world/fights";
import type { Game } from "@/game/game";
import { BONE, INK, RED, THEMES, css, mix, type RGB, type Theme } from "@/game/palette";
import { ROADS } from "@/game/world/roads";
import { FAR, L, LANES, LANE_W, R, SIZE, SUN, T, laneX } from "@/game/tuning";
import { bells } from "@/art/world/bells";
import { foe } from "@/art/characters/minions";
import { changes, dimmed } from "@/art/king/transformation";
import { faces } from "@/art/characters/companions";
import { hanging } from "@/art/scenery/hanging";
import { hazards, spikes, thorns, wheels } from "@/art/world/hazards";
import { player, slash } from "@/art/characters/player";
import { hud } from "@/art/overlay/hud";
import { hypercube } from "@/art/characters/hypercube";
import { wander } from "@/engine/noise";
import { blob, halo, sheet } from "@/art/paper/ink";
import { drawOrgan } from "@/art/scenery/instruments";
import { kin } from "@/art/characters/freed";
import { core, king } from "@/art/king/king";
import { disc, type Ctx } from "@/art/paper/pen";
import type { View } from "@/art/paper/emblems";
import { drawSheet, drawSky, fit, isDay, prepare, printNext, reprint, snap, type Look } from "@/art/scenery/scenery";
import { points, shots } from "@/art/characters/shots";
import { solids, soon } from "@/art/characters/solids";
import { shield } from "@/art/king/shield";
import { slabs, trail } from "@/art/world/ledges";
import { pipesOfWar, thread, warnings, whirl, wound } from "@/art/world/warnings";
import { word } from "@/art/overlay/speech";
import { sparklight, workshop } from "@/art/king/workshop";

export function draw(ctx: Ctx, g: Game, scale: number, alpha: number): void {
  const { fx } = g;
  const { theme } = g.backdrop;
  fit(scale, theme);
  ready(g);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.globalAlpha = 1;
  ctx.fillStyle = css(g.backdrop.wall);
  ctx.fillRect(0, 0, SIZE, SIZE);
  const [sx, sy] = [fx.shakeX, fx.shakeY].map((v) => Math.round(v * scale) / scale);
  ctx.translate(sx, sy);

  const cx = lerp(g.cam.px, g.cam.x, alpha);
  const cy = lerp(g.cam.py, g.cam.y, alpha);
  const look = looking(g, cx, cy, sx, sy);
  // Nothing is clipped to the window. The wall goes on last, over whatever sticks out.
  through(ctx, g, (th) => room(ctx, g, th, from(g, th, look)));
  // The flash is behind everyone: the world whites out and the figures stay sharp against it.
  if (fx.flash > 0) {
    ctx.fillStyle = css(theme.text, Math.min(1, fx.flash * 1.4));
    ctx.fillRect(0, 0, SIZE, SIZE);
  }
  // With his shield off he is the only thing there is to look at.
  if (g.backdrop.dusk > 0.01) {
    ctx.fillStyle = css(mix(theme.wall, INK, 0.6), 0.42 * g.backdrop.dusk);
    ctx.fillRect(0, 0, SIZE, SIZE);
    if (g.king.here && !g.road) halo(ctx, g.king.x - cx, g.king.y - cy, 330, RED, 0.34 * g.backdrop.dusk);
  }
  dimmed(ctx, g);
  // The window stays where it is. The world goes past behind it.
  const above = g.scene === "fight" || !!g.road || g.scene === "turn";
  const behind = g.speech.word && (!above || g.speech.word.title);
  if (behind) word(ctx, g);
  pipesOfWar(ctx, g);
  ctx.save();
  ctx.translate(-cx, -cy);
  const view: View = { x0: cx, y0: cy, x1: cx + SIZE, y1: cy + SIZE };
  warnings(ctx, g);
  soon(ctx, g);
  // On the road he is a long way off, and running.
  const away = g.king.here && g.scene !== "turn" && !!g.road;
  if (away) {
    workshop(ctx, g, view, alpha);
    changes(ctx, g, alpha);
  }
  spikes(ctx, g, view);
  slabs(ctx, g, view);
  thorns(ctx, g, view);
  wheels(ctx, g, view, alpha);
  hazards(ctx, g, view, alpha);
  bells(ctx, g, view);
  if (g.road && g.road.slips > 1) trail(ctx, g, view);
  solids(ctx, g, alpha);
  for (const f of g.court.minions) foe(ctx, g, f, alpha);
  // His shots come out from under him.
  shots(ctx, g, alpha);
  if (g.king.here && !away) {
    thread(ctx, g, alpha);
    king(ctx, g, alpha);
    whirl(ctx, g, alpha);
    wound(ctx, g, alpha);
    if (g.scene === "fight") shield(ctx, g, alpha);
    hypercube(ctx, g, alpha);
  }
  if (!away) changes(ctx, g, alpha);
  kin(ctx, g, alpha);
  faces(ctx, g, alpha);
  if (g.core) core(ctx, g, alpha);
  points(ctx, g, alpha);
  streaks(ctx, g);
  player(ctx, g, alpha);
  slash(ctx, g, alpha);
  if (away) sparklight(ctx, g);
  effects(ctx, g);
  ctx.restore();
  lights(ctx, g);
  through(ctx, g, (th) => {
    const v = from(g, th, look);
    drawSheet(ctx, th, "front", v);
    hanging(ctx, g, th, "front", v);
    drawSheet(ctx, th, "close", v);
  });
  motes(ctx, g, cx + look.ox, cy + look.oy, true);
  if (g.speech.word && !behind) word(ctx, g);
  if (g.falls.shutter > 0) shutters(ctx, g);
  surround(ctx, g, scale);

  if (g.scene !== "title") hud(ctx, g);
}

/** Where you are in the room, a little behind where you really are. */
let leanX = 0;
let leanY = 0;
let since = 0;
/** What the scenery needs to know. */
function looking(g: Game, cx: number, cy: number, sx: number, sy: number): Look {
  const { player: p, road, time } = g;
  const k = 1 - Math.exp(-4 * clamp(time - since));
  since = time;
  leanX += ((road ? 0 : (p.x - 500) / 460) - leanX) * k;
  leanY += ((road ? 0 : (p.y - 600) / 460) - leanY) * k;
  const long = road ? road.plan.long * (road.plan.dx + road.plan.dy) : 0;
  return { cx, cy, ox: g.cam.gone.x, oy: g.cam.gone.y, time, sx, sy, nx: leanX, ny: leanY, up: g.backdrop.age, leaving: false, long };
}
/** The place being left folds away again. Not at the end: there the light only changes. */
const from = (g: Game, th: Theme, v: Look): Look =>
  g.backdrop.wipe?.from !== th ? v : g.backdrop.theme === THEMES.light ? { ...v, up: 99 } : { ...v, leaving: true };

/** Once for the place we are in; twice, one inside a spreading circle, when it is turning into another. */
function through(ctx: Ctx, g: Game, paint: (th: Theme) => void): void {
  if (!g.backdrop.wipe) {
    paint(g.backdrop.theme);
    return;
  }
  const { x, y, r, from } = g.backdrop.wipe;
  paint(from);
  ctx.save();
  ctx.beginPath();
  if (r > 0) blob(ctx, x, y, r, 9, 3);
  ctx.clip();
  paint(g.backdrop.theme);
  ctx.restore();
}

/** Scenery is printed before anyone needs it, one sheet a frame, while there is something else to look at. */
let printed: Theme | null = null;
function ready(g: Game): void {
  if (g.backdrop.theme !== printed) {
    printed = g.backdrop.theme;
    prepare(g.backdrop.theme, ...next(g.backdrop.theme));
  }
  beat++;
  if (beat % 3 === 0 && reprint()) {
    printed = null;
    return;
  }
  // In the middle of anything, only while the world is holding its breath.
  const busy = g.scene === "fight" || g.scene === "road";
  if (busy ? g.clock.held : beat % 4 === 0) printNext();
}
let beat = 0;
const ORDER: readonly Theme[] = [
  THEMES.light,
  ...FIGHTS.flatMap((a, i) => [a.theme, ...(FIGHTS[i + 1]?.corner === a.corner ? [] : ROADS[a.corner].themes)]),
];
const next = (th: Theme): Theme[] => {
  const i = ORDER.indexOf(th);
  return i < 0 ? [] : [...new Set(ORDER.slice(i + 1, i + 3))].filter((t) => t !== th);
};

/** Everything behind the fight, from the sky forward. */
function room(ctx: Ctx, g: Game, th: Theme, look: Look): void {
  ctx.save();
  // The sky is too far away to be shaken.
  ctx.translate(-look.sx, -look.sy);
  drawSky(ctx, th, g.backdrop.sun);
  ctx.restore();
  drawSheet(ctx, th, "deep", look);
  drawSheet(ctx, th, "far", look);
  hanging(ctx, g, th, "far", look);
  organs(ctx, g, th, look, true);
  shafts(ctx, g, th);
  drawSheet(ctx, th, "mid", look);
  hanging(ctx, g, th, "mid", look);
  motes(ctx, g, look.cx + look.ox, look.cy + look.oy, false);
  organs(ctx, g, th, look, false);
  drawSheet(ctx, th, "near", look);
  hanging(ctx, g, th, "near", look);
}

/** What fills up as you play. On the road it is a part of the distance, and goes by as slowly as that does. */
function organs(ctx: Ctx, g: Game, th: Theme, look: Look, far: boolean): void {
  for (const o of [g.instruments.old, g.instruments.now]) {
    if (!o || o.far !== far) continue;
    const [x, y] = [snap((o.home.x - look.cx) * FAR), snap((o.home.y - look.cy) * FAR)];
    ctx.save();
    ctx.translate(x - look.sx * 0.45, y - look.sy * 0.45);
    if (o === g.instruments.now) drawOrgan(ctx, o, th, g.time, g.instruments.pulse, g.instruments.jolt, x, y);
    else drawOrgan(ctx, o, th, g.time, NONE, NONE, x, y);
    ctx.restore();
  }
}
const NONE = new Array<number>(16).fill(0);

const SUNLIT: RGB = [255, 251, 242];

/** Light from it, falling across everything that isn't close. */
function shafts(ctx: Ctx, g: Game, th: Theme): void {
  const day = isDay(th);
  const strength = (day ? 0.2 : 0.085) * clamp(g.backdrop.sun / 120 + 0.25);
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
  const { theme: th } = g.backdrop;
  const wrap = (v: number) => (((v % 1080) + 1080) % 1080) - 40;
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
    for (const [blur, dx, dy, a] of [
      [26, 10, 16, 0.7],
      [90, 0, 0, 0.5],
    ] as const) {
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
  ctx.globalAlpha = isDay(g.backdrop.theme) ? 0.3 : 0.8;
  // There is none of it in the middle.
  const [e, k] = [Math.round(150 * scale), 1 / scale];
  const [w, h] = [depth.width, depth.height];
  for (const [x, y, dw, dh] of [
    [0, 0, e, h],
    [w - e, 0, e, h],
    [e, 0, w - e * 2, e],
  ])
    ctx.drawImage(depth, x, y, dw, dh, x * k, y * k, dw * k, dh * k);
  ctx.globalAlpha = 1;
  ctx.fillStyle = css(g.backdrop.wall);
  ctx.fill(hole, "evenodd");
  ctx.strokeStyle = css(mix(g.backdrop.wall, g.backdrop.theme.text, 0.2), 0.8);
  ctx.lineWidth = 2;
  ctx.stroke(hole);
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

/** The lights of the bells, on their way. */
function lights(ctx: Ctx, g: Game): void {
  const { cam } = g;
  const { ward } = g.melody;
  const toKing = mix(ward.hue, BONE, 0.5);
  const toPiece = mix(ward.hue, g.backdrop.theme.lit, 0.25);
  for (const f of g.lights.all) {
    if (f.delay > 0) continue;
    if (f.to === "plate") {
      // Hard and straight, with a tail on it.
      const [x, y] = [f.x - cam.x, f.y - cam.y];
      ctx.strokeStyle = css(toKing, 0.8);
      ctx.lineWidth = 9;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(lerp(f.sx, f.x, 0.45) - cam.x, lerp(f.sy, f.y, 0.45) - cam.y);
      ctx.lineTo(x, y);
      ctx.stroke();
      halo(ctx, x, y, 80, ward.hue, 0.7);
      ctx.fillStyle = css(BONE);
      disc(ctx, x, y, 11);
      ctx.fill();
      continue;
    }
    const c = f.to === "king" ? toKing : toPiece;
    halo(ctx, f.x, f.y, 44, c, 0.5);
    ctx.fillStyle = css(c);
    disc(ctx, f.x, f.y, f.to === "king" ? 10 - f.t * 3 : 7);
    ctx.fill();
  }
}

function shutters(ctx: Ctx, g: Game): void {
  ctx.fillStyle = css(g.backdrop.wall);
  const h = SIZE - T;
  for (let i = 0; i < LANES; i++) {
    const t = clamp(g.falls.shutter * 1.8 - (i / LANES) * 0.8);
    if (t > 0) ctx.fillRect(laneX(i) - 1, T - 8, LANE_W + 2, (h + 8) * easeOut(t));
  }
}
