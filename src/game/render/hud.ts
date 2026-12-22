import { ACTS } from "../acts";
import type { Game } from "../game";
import { BONE, RED, css, mix } from "../palette";
import { L, R } from "../tuning";
import { square } from "./hero";
import { ink } from "./ink";
import { clamp, type Ctx } from "./pen";

/** In the wall above the window: your four edges, and the four sides of the world. No words. */
export function hud(ctx: Ctx, g: Game): void {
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
