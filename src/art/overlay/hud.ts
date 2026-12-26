import { ink } from "@/art/paper/ink";
import type { Ctx } from "@/art/paper/pen";
import { clamp } from "@/engine/math";
import { FIGHTS } from "@/game/world/fights";
import type { Game } from "@/game/game";
import { BONE, RED, css, mix } from "@/game/palette";
import { LANE_W, SIZE, laneX } from "@/game/tuning";
import { square } from "@/art/characters/player";

/**
 * Hung from the top of the frame: your four edges, what he has left, and the four sides of the world, in that order of
 * how much they matter. Their tops are on one line, and the outer two are as far in as they are down,
 * which keeps them on the board and off whatever comes down the outer lanes. No words.
 */
export function hud(ctx: Ctx, g: Game): void {
  if (g.inside.door.going) return;
  if (g.scene === "ending" || g.scene === "home" || g.scene === "done" || (g.scene === "intro" && g.backdrop.wipe)) return;
  yours(ctx, g);
  world(ctx, g);
  if (g.scene === "fight" && !g.road) health(ctx, g);
}

/** What everything here hangs by. */
const threadColour = (g: Game) => css(mix(g.backdrop.wall, g.backdrop.theme.text, 0.5));

/** Down on a thread from out of sight, so that the middle of something `size` across is where we are drawing. */
function hang(ctx: Ctx, g: Game, x: number, size: number): void {
  const { glass } = g.speech;
  const wide = glass.atLeast(1.5, 0.8);
  ctx.translate(x, glass.margin + size / 2);
  ctx.fillStyle = threadColour(g);
  ctx.fillRect(-wide / 2, -glass.margin - size / 2 - 30, wide, glass.margin + 32);
}

/** The most important thing on the page after the two of you. */
function yours(ctx: Ctx, g: Game): void {
  const { player: p } = g;
  const { theme: th } = g.backdrop;
  const { health: size, margin } = g.speech.glass;
  ctx.save();
  hang(ctx, g, margin + size / 2, size);
  ctx.rotate(p.invuln > 0.6 && p.invuln < 9 ? Math.sin(g.time * 22) * 0.16 : Math.sin(g.time * 1.1) * 0.02);
  square(ctx, p.edges, p.mend, th.player, th.playerEdge, size);
  ctx.restore();
}

/** The map is a square: up, right, down and home. You start at the bottom left of it. */
function world(ctx: Ctx, g: Game): void {
  const { theme: th } = g.backdrop;
  const { glass } = g.speech;
  const size = glass.atLeast(20, 14);
  const line = size * 0.12;
  const h = (size - line) / 2;
  const at = (lap: number): [number, number] => {
    const side = Math.min(3, Math.floor(lap));
    const t = lap - side;
    return (
      [
        [-h, h - 2 * h * t],
        [-h + 2 * h * t, -h],
        [h, -h + 2 * h * t],
        [h - 2 * h * t, h],
      ] as [number, number][]
    )[side];
  };
  ctx.save();
  hang(ctx, g, SIZE - glass.margin - size / 2, size);
  ctx.lineWidth = line;
  ctx.lineCap = "square";
  ctx.strokeStyle = css(mix(g.backdrop.wall, th.text, 0.25));
  ctx.strokeRect(-h, -h, h * 2, h * 2);
  ctx.strokeStyle = css(mix(g.backdrop.wall, th.text, 0.75));
  ctx.beginPath();
  ctx.moveTo(-h, h);
  for (let i = 1; i <= g.lap; i++) ctx.lineTo(...at(i));
  const [x, y] = at(g.lap);
  ctx.lineTo(x, y);
  ctx.stroke();
  const dot = size * 0.4;
  ctx.fillStyle = css(th.player);
  ctx.fillRect(x - dot / 2, y - dot / 2, dot, dot);
  ctx.restore();
}

/** Seconds a piece of it takes to come down. */
const DROP = 1;
/** They fill the middle four lanes of the window, from the edge of one to the edge of another. */
const FROM = laneX(2);
const WIDE = LANE_W * 4;

/**
 * What he has left, in as many pieces as he has shields. They hang from the top of the frame like everything else,
 * and one that is finished with breaks across the middle and comes down.
 */
function health(ctx: Ctx, g: Game): void {
  const { theme: th } = g.backdrop;
  const { bars } = FIGHTS[g.fight];
  const { hue } = g.melody.ward;
  const { glass } = g.speech;
  const gap = glass.atLeast(12, 8);
  const w = (WIDE - gap * (bars - 1)) / bars;
  const h = glass.bar;
  const middle = glass.margin + h / 2;
  const wide = glass.atLeast(1.5, 0.8);
  const per = g.duel.hpMax / bars;
  const solid = g.shield.exposed ? 0 : g.shield.solid;
  const lost = g.duel.snapped < DROP ? Math.ceil(g.duel.hp / per - 0.01) : -1;
  const knock = Math.exp(-g.duel.snapped * 3.2) * Math.sin(g.duel.snapped * 21);
  const thread = threadColour(g);
  const shape = (a: number, b: number) => {
    // Cut on the slant, like the ends of a ribbon.
    ctx.beginPath();
    ctx.moveTo(a * w + 3, -h / 2);
    ctx.lineTo(b * w + 3, -h / 2);
    ctx.lineTo(b * w - 3, h / 2);
    ctx.lineTo(a * w - 3, h / 2);
    ctx.closePath();
  };
  for (let i = 0; i < bars; i++) {
    const x = FROM + i * (w + gap);
    const [now, was] = [g.duel.hp, g.duel.hpWas].map((v) => clamp((v - i * per) / per));
    if (i === lost) {
      half(ctx, x, middle, w, h, g.duel.snapped, -1);
      half(ctx, x, middle, w, h, g.duel.snapped, 1);
    }
    const near = lost < 0 ? 0 : knock * Math.sign(i - lost || 1);
    ctx.save();
    ctx.translate(x, middle + Math.abs(near) * 3);
    ctx.rotate(near * 0.05);
    ctx.fillStyle = thread;
    // Where it was, the threads are still up there.
    const long = middle - (i > lost && now <= 0 ? glass.margin * 0.6 : 0);
    for (const u of [0.12, 0.88]) ctx.fillRect(u * w - wide / 2, -middle - 10, wide, long + 10);
    if (now > 0) {
      shape(0, 1);
      ink(ctx, mix(g.backdrop.wall, th.text, 0.16), 0.3);
      if (was > now + 0.002) {
        shape(now, was);
        ctx.fillStyle = css(BONE);
        ctx.fill();
      }
      shape(0, now);
      ink(ctx, mix(RED, mix(g.backdrop.wall, hue, 0.22), solid * 0.42), 0.45);
      shape(0, 1);
      ctx.strokeStyle = css(mix(mix(g.backdrop.wall, th.text, 0.4), hue, solid), 0.5 + solid * 0.5);
      ctx.lineWidth = 1.5 + solid * 1.2;
      ctx.stroke();
    }
    ctx.restore();
  }
}

/** One end of a piece that has broken, on its way down past the window. */
function half(ctx: Ctx, x: number, y0: number, w: number, h: number, t: number, side: number): void {
  // It takes a moment to notice.
  const fall = Math.max(0, t - 0.05 - (side > 0 ? 0.05 : 0));
  const k = clamp((DROP - t) / 0.25);
  ctx.save();
  ctx.translate(x + w * (0.5 + side * 0.25) + side * 26 * fall, y0 + 640 * fall * fall);
  ctx.rotate(side * (0.12 * Math.min(1, fall * 12) + 1.5 * fall));
  ctx.scale(k, k);
  const e = -side * w * 0.25;
  ctx.beginPath();
  ctx.moveTo(-e, -h / 2);
  ctx.lineTo(e, -h / 2);
  for (const [q, y] of [
    [7, -h / 6],
    [-4, h / 6],
    [5, h / 2],
  ])
    ctx.lineTo(e + q * side, y);
  ctx.lineTo(-e, h / 2);
  ctx.closePath();
  ink(ctx, mix(RED, BONE, clamp(1 - t / 0.2)), 0.45);
  ctx.restore();
}
