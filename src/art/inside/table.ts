import { eyes, square } from "@/art/characters/player";
import { ink } from "@/art/paper/ink";
import { newCanvas, type Ctx } from "@/art/paper/pen";
import { easeOut, lerp } from "@/engine/math";
import type { Game } from "@/game/game";
import { FACES } from "@/game/inside/faces";
import { DEAL, type Table } from "@/game/inside/table";
import { BONE, INK, INSIDE, css, mix, type RGB } from "@/game/palette";
import { SIZE } from "@/game/tuning";
import { mark } from "./mark";
import { cardsPile } from "./things/common";

/**
 * Between one of them and the next: the room is folded in half, and in half again, and is a card; and the next one is turned over
 * and opens out into another. There is nothing else on the table but what is left of you.
 */

const th = INSIDE.bottom;
/** Half of a card, and where the two piles are, and where one is held up to be looked at. */
const CARD = 118;
const DONE = [218, 742] as const;
const LEFT = [782, 742] as const;
const UP = [500, 330] as const;
const YOU = [500, 716] as const;

/** Cards: as they come, and the darker way up. */
const paper = (bare: boolean): RGB => (bare ? mix(th.wall, INK, 0.25) : mix(BONE, th.slab, 0.1));
const drawn = (bare: boolean): RGB => (bare ? mix(BONE, th.slab, 0.2) : mix(th.wall, INK, 0.2));

/** The room as it was, for folding up. */
let last: { of: Table; pic: HTMLCanvasElement } | null = null;

/** Called once the room has been painted, wherever it has got to. */
export function table(ctx: Ctx, g: Game, t: Table, scale: number): void {
  if (last?.of !== t) {
    const [pic, q] = newCanvas(SIZE * scale, SIZE * scale);
    q.drawImage(ctx.canvas, 0, 0);
    last = { of: t, pic };
  }
  const open = t.part(DEAL.held, DEAL.open);
  if (open < 1) {
    ctx.save();
    // What has been opened out so far has the next room in it, and that has been painted already.
    if (open > 0) {
      const [x, y, h] = grown(open);
      ctx.beginPath();
      ctx.rect(-60, -60, SIZE + 120, SIZE + 120);
      ctx.rect(x - h, y - h, h * 2, h * 2);
      ctx.clip("evenodd");
    }
    ctx.fillStyle = css(mix(th.field, th.wall, 0.4));
    ctx.fillRect(-60, -60, SIZE + 120, SIZE + 120);
    lamp(ctx);
    piles(ctx, t);
    ctx.restore();
    if (open > 0) flaps(ctx, t, open);
    else cards(ctx, t, last.pic);
    you(ctx, g, t, open);
  }
}

/** The middle of whatever is being opened out, and half of how wide it has got. */
function grown(u: number): [number, number, number] {
  const k = u * u * (3 - 2 * u);
  return [lerp(UP[0], 500, k), lerp(UP[1], 500, k), lerp(CARD, 540, k)];
}

/** Lamplight on it, cut out as everything is. */
function lamp(ctx: Ctx): void {
  ctx.fillStyle = css(th.haze, 0.35);
  ctx.beginPath();
  ctx.moveTo(300, -60);
  ctx.lineTo(700, -60);
  ctx.lineTo(1040, 1000);
  ctx.lineTo(-40, 1000);
  ctx.closePath();
  ctx.fill();
}

function piles(ctx: Ctx, t: Table): void {
  const put = t.part(DEAL.folded, DEAL.put) >= 1;
  const done = Math.max(0, t.at - (put ? 0 : 1));
  const left = t.all - t.at - (t.part(DEAL.put, DEAL.drawn) > 0 ? 1 : 0);
  for (const [[x, y], n] of [
    [DONE, done],
    [LEFT, left],
  ] as const) {
    if (!n) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1.9, 1.9);
    cardsPile(ctx, th, n, paper(t.bare));
    ctx.restore();
  }
}

/** One of them, `turn` over from its back to its front. */
function one(ctx: Ctx, x: number, y: number, h: number, a: number, turn: number, i: number, t: Table): void {
  const k = Math.cos(turn * Math.PI);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.scale(Math.max(0.03, Math.abs(k)), 1);
  ctx.fillStyle = css(INK, 0.35);
  ctx.fillRect(-h + 10, -h + 16, h * 2, h * 2);
  ctx.beginPath();
  ctx.rect(-h, -h, h * 2, h * 2);
  ink(ctx, k < 0 ? paper(t.bare) : mix(paper(t.bare), th.slab, 0.45), 0.34);
  if (k < 0 && FACES[i]) mark(ctx, FACES[i].id, 0, 0, h * 0.52, drawn(t.bare), 0.95);
  ctx.restore();
}

function cards(ctx: Ctx, t: Table, pic: HTMLCanvasElement): void {
  const [fold1, fold2] = [t.part(0, DEAL.folded / 2), t.part(DEAL.folded / 2, DEAL.folded)];
  if (fold2 < 1) {
    folding(ctx, t, pic, fold1 ** 1.6, fold2 ** 1.6);
    return;
  }
  const put = t.part(DEAL.folded, DEAL.put);
  if (put < 1) {
    const k = put * put * (3 - 2 * put);
    // The bottom of the box isn't one of them. It only goes out from under the rest.
    const [x, y] = t.first ? [500, 1240] : [DONE[0], DONE[1] - 30];
    one(ctx, lerp(500, x, k), lerp(500, y, k) - Math.sin(k * Math.PI) * 60, lerp(CARD, 66, k), k * 0.3, 1, t.at - 1, t);
    return;
  }
  const up = easeOut(t.part(DEAL.put, DEAL.drawn));
  const over = t.part(DEAL.drawn, DEAL.shown);
  one(
    ctx,
    lerp(LEFT[0], UP[0], up),
    lerp(LEFT[1] - 40, UP[1], up),
    lerp(66, CARD, up) * (1 + Math.sin(over * Math.PI) * 0.16),
    (1 - up) * 0.4 - 0.03 * over,
    over,
    t.at,
    t
  );
}

/** In half to the left, and then in half again upwards; and all the while it gets to be the size of a card. */
function folding(ctx: Ctx, t: Table, pic: HTMLCanvasElement, a: number, b: number): void {
  const h = lerp(500, CARD, (a + b) / 2);
  const px = pic.width;
  const back = mix(paper(t.bare), th.slab, 0.45);
  ctx.save();
  ctx.translate(500, 500);
  // One half of a square h across, from the crease outwards; `u` is how far over it has come.
  const leaf = (u: number, side: () => void, blank: () => void) => {
    ctx.save();
    const k = Math.cos(u * Math.PI);
    if (k >= 0) side();
    else blank();
    ctx.restore();
  };
  const plain = (x: number, y: number, w: number, hh: number) => {
    ctx.beginPath();
    ctx.rect(x, y, w, hh);
    ink(ctx, back, 0.34);
  };
  if (!b) {
    ctx.drawImage(pic, 0, 0, px / 2, px, -h, -h, h, h * 2);
    const k = Math.cos(a * Math.PI);
    leaf(
      a,
      () => ctx.drawImage(pic, px / 2, 0, px / 2, px, 0, -h, h * Math.max(0.01, k), h * 2),
      () => plain(h * k, -h, -h * k, h * 2)
    );
  } else {
    // By now it is half as wide as it was, and only the back of it can be seen.
    const x = lerp(-h, -h / 2, b);
    const w = lerp(h, h * 2, b);
    plain(x - (w - h) / 2 + (w - h) / 4, -h, w, h);
    const k = Math.cos(b * Math.PI);
    plain(x - (w - h) / 4, 0, w, h * k);
  }
  ctx.restore();
}

/** Four flaps, thrown back off the next room as it opens. */
function flaps(ctx: Ctx, t: Table, u: number): void {
  const [x, y, h] = grown(u);
  const long = h * Math.cos(u * 1.5) * 0.9;
  if (long < 4) return;
  ctx.save();
  ctx.translate(x, y);
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2);
    ctx.beginPath();
    ctx.moveTo(-h, -h);
    ctx.lineTo(h, -h);
    ctx.lineTo(h * 0.8, -h - long);
    ctx.lineTo(-h * 0.8, -h - long);
    ctx.closePath();
    ink(ctx, mix(paper(t.bare), th.slab, 0.12 + i * 0.13), 0.34);
    ctx.restore();
  }
  ctx.restore();
}

/** What you have left, as large as it goes. When the room has opened, you are in it. */
function you(ctx: Ctx, g: Game, t: Table, open: number): void {
  const { player: p } = g;
  const { player, playerEdge } = th;
  const k = t.part(0.1, DEAL.folded);
  const size = lerp(40, 150, easeOut(k)) * (1 - open) + 40 * open;
  const [x, y] = [lerp(YOU[0], p.x, open), lerp(YOU[1], p.y, open) + Math.sin(t.t * 2.2) * 4 * (1 - open)];
  if (!k) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t.t * 1.6) * 0.035);
  ctx.fillStyle = css(INK, 0.35);
  ctx.fillRect(-size / 2 + size * 0.07, -size / 2 + size * 0.1, size, size);
  square(
    ctx,
    t.edges,
    t.edges.map(() => 9),
    player,
    playerEdge,
    size
  );
  eyes(ctx, 0, 0, size / 40, 0, t.t < DEAL.drawn ? -0.2 : -0.9, 1, INK);
  ctx.restore();
}
