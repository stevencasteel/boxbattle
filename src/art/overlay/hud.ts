import { clamp } from "@/engine/math";
import { FIGHTS } from "@/game/world/fights";
import type { Game } from "@/game/game";
import { BONE, RED, css, mix } from "@/game/palette";
import { L, R } from "@/game/tuning";
import { square } from "@/art/characters/player";
import { ink } from "@/art/paper/ink";
import { type Ctx } from "@/art/paper/pen";

/** In the wall above the window: your four edges, and the four sides of the world. No words. */
export function hud(ctx: Ctx, g: Game): void {
  if (g.scene === "ending" || g.scene === "home" || g.scene === "done" || (g.scene === "intro" && g.backdrop.wipe)) return;
  const { player: p } = g;
  const { theme: th } = g.backdrop;
  ctx.save();
  ctx.translate(L + 13, 20);
  // On a nail and a thread, like the rest of it.
  const string = css(mix(g.backdrop.wall, th.text, 0.5));
  ctx.fillStyle = string;
  ctx.fillRect(-0.75, -24, 1.5, 14);
  ctx.rotate(p.invuln > 0.6 && p.invuln < 9 ? Math.sin(g.time * 22) * 0.16 : Math.sin(g.time * 1.1) * 0.02);
  square(ctx, p.edges, p.mend, th.player, th.playerEdge, 24);
  ctx.restore();

  // The map is a square: up, right, down and home. You start at the bottom left of it.
  const h = 11;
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
  ctx.translate(R - 13, 20);
  ctx.fillStyle = string;
  ctx.fillRect(-0.75, -24, 1.5, 14);
  ctx.lineWidth = 3;
  ctx.lineCap = "square";
  ctx.strokeStyle = css(mix(g.backdrop.wall, th.text, 0.22));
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

/** Seconds a piece of it takes to come down. */
const DROP = 1;

/**
 * What he has left, in as many pieces as he has shields. They hang from the top of the frame like everything else,
 * and one that is finished with breaks across the middle and comes down.
 */
function health(ctx: Ctx, g: Game): void {
  const { theme: th } = g.backdrop;
  const { bars } = FIGHTS[g.fight];
  const { hue } = g.melody.ward;
  const gap = 12;
  const w = (400 - gap * (bars - 1)) / bars;
  const h = 14;
  const per = g.duel.hpMax / bars;
  const solid = g.shield.exposed ? 0 : g.shield.solid;
  const lost = g.duel.snapped < DROP ? Math.ceil(g.duel.hp / per - 0.01) : -1;
  const knock = Math.exp(-g.duel.snapped * 3.2) * Math.sin(g.duel.snapped * 21);
  const thread = css(mix(g.backdrop.wall, th.text, 0.5));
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
    const x = 300 + i * (w + gap);
    const [now, was] = [g.duel.hp, g.duel.hpWas].map((v) => clamp((v - i * per) / per));
    if (i === lost) {
      half(ctx, x, w, h, g.duel.snapped, -1);
      half(ctx, x, w, h, g.duel.snapped, 1);
    }
    const near = lost < 0 ? 0 : knock * Math.sign(i - lost || 1);
    ctx.save();
    ctx.translate(x, 21 + Math.abs(near) * 3);
    ctx.rotate(near * 0.05);
    ctx.fillStyle = thread;
    // Where it was, the threads are still up there.
    const cut = i > lost && now <= 0 ? 7 : 30;
    for (const u of [0.12, 0.88]) ctx.fillRect(u * w - 0.75, -30, 1.5, cut + 4);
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
function half(ctx: Ctx, x: number, w: number, h: number, t: number, side: number): void {
  // It takes a moment to notice.
  const fall = Math.max(0, t - 0.05 - (side > 0 ? 0.05 : 0));
  const k = clamp((DROP - t) / 0.25);
  ctx.save();
  ctx.translate(x + w * (0.5 + side * 0.25) + side * 26 * fall, 21 + 640 * fall * fall);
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
