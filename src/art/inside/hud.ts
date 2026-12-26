import { square } from "@/art/characters/player";
import { ink } from "@/art/paper/ink";
import { mendedYou } from "./mendedYou";
import type { Ctx } from "@/art/paper/pen";
import { cornerOf, wornYou } from "./wornYou";
import { clamp } from "@/engine/math";
import type { Game } from "@/game/game";
import { FACES } from "@/game/inside/faces";
import { progress } from "@/game/inside/progress";
import { CROSS } from "@/game/inside/rooms/bottom";
import { BONE, RED, css, mix } from "@/game/palette";
import { LANE_W, SIZE, laneX } from "@/game/tuning";

/** Hung from the top of the frame, in the same places as outside: your four edges, what they have left, and the box laid open. */
export function insideHud(ctx: Ctx, g: Game): void {
  yours(ctx, g);
  net(ctx, g);
  if (g.scene === "bout" || (g.inside.boss && g.scene === "dead")) theirs(ctx, g);
}

const thread = (g: Game) => css(mix(g.backdrop.wall, g.backdrop.theme.text, 0.5));

function hang(ctx: Ctx, g: Game, x: number, size: number): void {
  const { glass } = g.speech;
  const wide = glass.atLeast(1.5, 0.8);
  ctx.translate(x, glass.margin + size / 2);
  ctx.fillStyle = thread(g);
  ctx.fillRect(-wide / 2, -glass.margin - size / 2 - 30, wide, glass.margin + 32);
}

function yours(ctx: Ctx, g: Game): void {
  const { player: p } = g;
  const { theme: th } = g.backdrop;
  const { health: size, margin } = g.speech.glass;
  ctx.save();
  hang(ctx, g, margin + size / 2, size);
  ctx.rotate(p.invuln > 0.6 && p.invuln < 9 ? Math.sin(g.time * 22) * 0.16 : Math.sin(g.time * 1.1) * 0.02);
  const { side } = g.inside.page;
  (side === "back" ? mendedYou : square)(ctx, p.edges, p.mend, th.player, th.playerEdge, size);
  const { worn } = progress;
  const [here, there] = side === "back" ? [worn.back, worn.front] : [worn.front, worn.back];
  if (here) wornYou(ctx, here, size, { you: th.player, behind: g.backdrop.wall, lift: 0 });
  if (there) cornerOf(ctx, there, size, th.player, g.backdrop.wall);
  ctx.restore();
}

/** The map: one square for each face, and the ones you have are filled in. */
function net(ctx: Ctx, g: Game): void {
  const { glass } = g.speech;
  const { theme: th } = g.backdrop;
  const c = glass.atLeast(8, 5.5);
  const here = g.inside.room?.plan.id ?? "";
  ctx.save();
  hang(ctx, g, SIZE - glass.margin - c * 2.5, c * 3);
  const cell = (x: number, y: number, on: boolean, me: boolean) => {
    ctx.beginPath();
    ctx.rect((x - 0.5) * c - c / 2 + 0.6, y * c - c / 2 + 0.6, c - 1.2, c - 1.2);
    ctx.fillStyle = css(me ? th.player : mix(g.backdrop.wall, th.text, on ? 0.8 : 0.24));
    ctx.fill();
  };
  cell(0, 0, true, here === "bottom");
  for (const f of FACES)
    cell(
      ...CROSS[f.id],
      progress.has(f.id),
      [...f.rooms, f.den].some((r) => r.id === here)
    );
  ctx.restore();
}

const FROM = laneX(2);
const WIDE = LANE_W * 4;
/** Seconds a section of it takes to come down. */
const DROP = 1;

function theirs(ctx: Ctx, g: Game): void {
  const b = g.inside.boss!;
  const { theme: th } = g.backdrop;
  const { glass } = g.speech;
  const gap = glass.atLeast(12, 8);
  const w = (WIDE - gap * (b.bars - 1)) / b.bars;
  const h = glass.bar;
  const y = glass.margin + h / 2;
  const wide = glass.atLeast(1.5, 0.8);
  const shape = (a: number, z: number) => {
    ctx.beginPath();
    ctx.moveTo(a * w + 3, -h / 2);
    ctx.lineTo(z * w + 3, -h / 2);
    ctx.lineTo(z * w - 3, h / 2);
    ctx.lineTo(a * w - 3, h / 2);
    ctx.closePath();
  };
  for (let i = 0; i < b.bars; i++) {
    const [now, was] = [b.hp, b.hpWas].map((v) => clamp(v / b.each - i));
    const x = FROM + i * (w + gap);
    const lost = b.snapped < DROP && now <= 0 && i === Math.ceil(b.hp / b.each - 1e-6);
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = thread(g);
    for (const u of [0.12, 0.88]) ctx.fillRect(u * w - wide / 2, -y - 10, wide, now > 0 ? y + 10 : 14);
    if (lost) {
      ctx.translate(0, 700 * b.snapped * b.snapped);
      ctx.rotate(0.5 * b.snapped);
      shape(0, 1);
      ink(ctx, mix(RED, BONE, clamp(1 - b.snapped / 0.2)), 0.45);
    } else if (now > 0) {
      shape(0, 1);
      ink(ctx, mix(g.backdrop.wall, th.text, 0.16), 0.3);
      if (was > now + 0.002) {
        shape(now, was);
        ctx.fillStyle = css(BONE);
        ctx.fill();
      }
      shape(0, now);
      ink(ctx, RED, 0.45);
      shape(0, 1);
      ctx.strokeStyle = css(mix(g.backdrop.wall, th.text, 0.4), 0.6);
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.restore();
  }
}
