import { player, slash } from "@/art/characters/player";
import { scraps } from "@/art/overlay/scraps";
import { blob } from "@/art/paper/edges";
import { inkOver } from "@/art/paper/ink";
import type { Ctx } from "@/art/paper/pen";
import { row } from "@/art/world/thorns";
import { effects, rings, streaks } from "@/art/world/effects";
import { seen, type View } from "@/art/world/view";
import { lerp } from "@/engine/math";
import type { Game } from "@/game/game";
import type { Spines } from "@/game/inside/room";
import { on, other, type Side } from "@/game/inside/side";
import { BONE, INK, RED, css, mix, type Theme } from "@/game/palette";
import { BRAD, SIZE, THROUGH } from "@/game/tuning";
import { THORN } from "@/game/world/thorns";
import { boss } from "./bosses/cast";
import { brad, bradOutline } from "./brad";
import { card } from "./card";
import { cutline } from "./cutline";
import { marks } from "./marks";
import { omenEdges, omens } from "./omens";
import { deepen } from "./depth";
import { drawThing } from "./things/index";

/**
 * Everything in a room, inside the box, from the page forward. Going through turns the picture over from where you are,
 * outwards: inside the circle it is already the other side, and outside it is still the one you have left.
 */
export function stage(ctx: Ctx, g: Game, v: View, alpha: number): void {
  const { page } = g.inside;
  const r = page.since * THROUGH.ripple;
  const far = Math.max(page.x - v.x0, v.x1 - page.x) + Math.max(page.y - v.y0, v.y1 - page.y);
  if (r >= far) side(ctx, g, v, alpha, page.side);
  else {
    side(ctx, g, v, alpha, other(page.side));
    ctx.save();
    ctx.beginPath();
    blob(ctx, page.x, page.y, r + 6, 12, 5);
    ctx.clip();
    ctx.fillStyle = css(g.backdrop.theme.field);
    ctx.fillRect(v.x0 - 40, v.y0 - 40, SIZE + 80, SIZE + 80);
    behindIt(ctx, g);
    side(ctx, g, v, alpha, page.side);
    ctx.restore();
    lifted(ctx, g.backdrop.theme, page.x, page.y, r, r / far);
  }
  people(ctx, g, alpha);
}

/**
 * The edge of it, where the page is standing up: a strip of what it is made of, turned towards you, with the light along the top of
 * it, and its shadow on what it hasn't got to yet. It stands lower the farther out it is.
 */
function lifted(ctx: Ctx, th: Theme, x: number, y: number, r: number, u: number): void {
  const high = Math.min(r * 0.6, 58 * (1 - u) ** 0.6);
  const ring = (at: number, wide: number, color: string) => {
    ctx.beginPath();
    blob(ctx, x, y, at, 12, 5);
    ctx.lineWidth = wide;
    ctx.strokeStyle = color;
    ctx.stroke();
  };
  // Soft, in three steps, since it is all cut out of something.
  for (const [out, a] of [
    [46, 0.1],
    [30, 0.14],
    [14, 0.18],
  ] as const)
    ring(r + 6 + (out * high) / 58, (out * high) / 29, css(INK, a));
  const inner = Math.max(2, r + 6 - high / 2);
  // What has been torn away of it isn't as even as what is standing up.
  const strip = (from: number, rough: number, color: string) => {
    ctx.beginPath();
    blob(ctx, x, y, r + 6, 12, 5);
    ctx.closePath();
    blob(ctx, x, y, Math.max(1, from), rough, 11);
    ctx.fillStyle = color;
    ctx.fill("evenodd");
  };
  strip(inner - high * 0.42, 9 * (1 - u) + 5, css(mix(th.slab, INK, 0.36), 0.7));
  strip(inner, 6, css(mix(th.slab, th.text, 0.2), 0.96));
  ring(r + 5, 7, css(mix(th.text, BONE, 0.4)));
}

/** Whatever is behind the room has to be there on both sides of the edge as it goes by. Whoever draws the scenery puts it here. */
let behindIt: (ctx: Ctx, g: Game) => void = () => {};
export const backWith = (paint: typeof behindIt): void => void (behindIt = paint);

/** The room, as it is on one side of the page. */
function side(ctx: Ctx, g: Game, v: View, alpha: number, s: Side): void {
  const { page, boss: b } = g.inside;
  const { theme: th } = g.backdrop;
  if (s === "back") {
    // Round the back it is another sheet, in the other ink, and rougher.
    ctx.fillStyle = css(mix(th.wall, th.tint, 0.36), 0.5);
    ctx.beginPath();
    ctx.rect(v.x0 - 40, v.y0 - 40, SIZE + 80, SIZE + 80);
    ctx.fill();
    inkOver(ctx, "drag", 0.16);
  }
  if (b) omens(ctx, th, b.omens, s);
  for (const t of page.spines) spines(ctx, th, t, s, v);
  const things = (behind: boolean) => {
    for (const t of page.things) {
      const { x0, y0, x1, y1 } = t.bounds();
      if (!!t.behind !== behind || !seen(v, x0, y0, x1 - x0, y1 - y0)) continue;
      drawThing(t, { ctx, th, time: g.time, alpha, here: on(t.side, s), side: s });
    }
  };
  things(true);
  card(ctx, th, page.leaves, s, v, (x) => page.wet(x, s));
  if (g.inside.room) deepen(ctx, th, g.inside.room, v);
  things(false);
  for (const q of page.brads) {
    if (!seen(v, q.x - 40, q.y - 40, 80, 80)) continue;
    if (on(q.side, s))
      brad(ctx, { x: q.x + q.dx, y: q.y + q.dy, spin: q.a, struck: q.struck, spent: q.rest / BRAD.rest, back: s === "back" }, th);
    else bradOutline(ctx, q.x, q.y, th);
  }
  if (b) boss(ctx, b, g.time, th, s, lerp(b.px, b.x, alpha), lerp(b.py, b.y, alpha));
  if (b) omenEdges(ctx, b.omens, s);
  if (b) omens(ctx, th, b.omens, s, true);
  if (s === page.side) marks(ctx, th, page.marks);
}

const TURN = { u: 0, r: Math.PI / 2, d: Math.PI, l: -Math.PI / 2 } as const;

function spines(ctx: Ctx, th: Theme, t: Spines, s: Side, v: View): void {
  if (!seen(v, t.x - 10, t.y - 10, t.w + 20, t.h + 20)) return;
  const long = t.way === "u" || t.way === "d" ? t.w : t.h;
  ctx.save();
  // Rooted in the face behind them.
  if (t.way === "u") ctx.translate(t.x, t.y + t.h);
  else if (t.way === "d") ctx.translate(t.x + t.w, t.y);
  else if (t.way === "r") ctx.translate(t.x, t.y);
  else ctx.translate(t.x + t.w, t.y + t.h);
  ctx.rotate(TURN[t.way]);
  if (on(t.side, s)) row(ctx, th, long, THORN + 4, t.w + t.h);
  else {
    const n = Math.max(2, Math.round(long / 23));
    cutline(
      ctx,
      () => {
        ctx.moveTo(0, 0);
        for (let i = 0; i < n; i++) {
          ctx.lineTo(((i + 0.5) * long) / n, -THORN);
          ctx.lineTo(((i + 1) * long) / n, 0);
        }
      },
      th,
      RED,
      0.6
    );
  }
  ctx.restore();
}

/** You, and everything that flies about. */
function people(ctx: Ctx, g: Game, alpha: number): void {
  rings(ctx, g, true);
  streaks(ctx, g);
  scraps(ctx, g, g.backdrop.theme.wall);
  player(ctx, g, alpha);
  slash(ctx, g, alpha);
  effects(ctx, g);
}
