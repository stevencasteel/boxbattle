import { carton } from "@/art/characters/carton";
import { eyes, square } from "@/art/characters/player";
import { fillPoints } from "@/art/king/cutting";
import { box as corners, cut } from "@/art/paper/edges";
import { ink, inkOver } from "@/art/paper/ink";
import { newCanvas, type Ctx, type Pt } from "@/art/paper/pen";
import { easeOut, lerp } from "@/engine/math";
import { wander } from "@/engine/noise";
import { clock } from "@/engine/time";
import type { Game } from "@/game/game";
import { FACES } from "@/game/inside/faces";
import { progress } from "@/game/inside/progress";
import { BOX, DEAL, MADE, type Table } from "@/game/inside/table";
import { BONE, INK, INSIDE, css, mix, type RGB } from "@/game/palette";
import { SIZE } from "@/game/tuning";
import { mark } from "./mark";
import { cardsPile } from "./things/common";
import { cornerOf, wornYou } from "./wornYou";
import { TAPE } from "./bosses/materials";

/**
 * Between one of them and the next: the room is folded in half, and in half again, and is a card; and the next one is turned over
 * and opens out into another. There is nothing else on the table but what is left of you, and what you have on; and what
 * somebody has left lying about on it.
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
  const open = t.last ? 0 : t.part(DEAL.held, DEAL.open);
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
    ctx.drawImage(top(scale), 0, 0, SIZE, SIZE);
    piles(ctx, t);
    ctx.restore();
    if (open > 0) flaps(ctx, t, open);
    else if (!t.last || t.t < DEAL.put) cards(ctx, t, last.pic);
    if (t.last) made(ctx, g, t);
    else you(ctx, g, t, open);
  }
}

/** The top of it: the floor of the box, with whatever has been cut on it and stuck to it. Painted once, for each size of window. */
let kept: { scale: number; pic: HTMLCanvasElement } | null = null;
function top(scale: number): HTMLCanvasElement {
  if (kept?.scale !== scale) {
    const [pic, q] = newCanvas(SIZE * scale, SIZE * scale);
    q.scale(scale, scale);
    surface(q);
    kept = { scale, pic };
  }
  return kept.pic;
}

/** What has been cut off something and never swept up: where, how large, which way it lies, and how pale. */
const SCRAPS: readonly (readonly [number, number, number, number, number])[] = [
  [92, 88, 74, 0.4, 0.2],
  [176, 44, 40, 1.9, 0.44],
  [908, 96, 66, 2.6, 0.12],
  [952, 212, 38, 0.9, 0.4],
  [48, 440, 46, 5.2, 0.32],
  [62, 932, 82, 3.6, 0.14],
  [948, 520, 34, 4.1, 0.5],
  [934, 938, 70, 5.5, 0.3],
  [414, 962, 38, 2.2, 0.42],
];

function surface(ctx: Ctx): void {
  const base = mix(th.field, th.wall, 0.4);
  ctx.beginPath();
  ctx.rect(0, 0, SIZE, SIZE);
  ink(ctx, base, 0.5);
  lamp(ctx);
  // Scored, a long time ago, against the edge of a ruler: where the sides of a box would come.
  ctx.lineCap = "round";
  for (const [x0, y0, x1, y1] of [
    [336, -10, 330, 1010],
    [668, -10, 673, 1010],
    [-10, 494, 1010, 500],
    [-10, 868, 1010, 862],
  ]) {
    for (const [d, c, a] of [
      [0, INK, 0.42],
      [2.4, BONE, 0.09],
    ] as const) {
      ctx.beginPath();
      for (let i = 0; i <= 30; i++)
        ctx.lineTo(lerp(x0, x1, i / 30) + wander(i * 0.7 + x0) * 1.5 + d, lerp(y0, y1, i / 30) + wander(i * 0.9 + y0) * 1.5 + d);
      ctx.strokeStyle = css(c, a);
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }
  }
  // And cut on, a great many times.
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 34; i++) {
    const [x, y] = [500 + wander(i * 3.1) * 900, 520 + wander(i * 5.7 + 40) * 900];
    const a = Math.round(wander(i * 1.9 + 9) * 8) * 0.4 + 0.1;
    const long = 30 + Math.abs(wander(i * 2.3)) * 150;
    ctx.strokeStyle = css(i % 3 ? INK : th.text, i % 3 ? 0.26 : 0.12);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * long, y + Math.sin(a) * long);
    ctx.stroke();
  }
  tape(ctx, 668, 128, 250, 1.57, 5);
  tape(ctx, 128, 497, 190, 0.02, 9);
  for (const [i, [x, y, r, a, pale]] of SCRAPS.entries()) {
    // The corner of something, as they all are.
    const p: Pt[] = [
      [-r, -r * 0.7],
      [r * 0.9, r * 0.6],
      [-r * 0.8, r * 0.75],
    ];
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    const c = Math.cos(a);
    const s = Math.sin(a);
    fillPoints(
      ctx,
      p.map(([u, v]): Pt => [u + 7 * c + 10 * s, v - 7 * s + 10 * c]),
      css(INK, 0.34)
    );
    ctx.beginPath();
    cut(ctx, p, 1.6, i + 3);
    ink(ctx, mix(mix(BONE, th.slab, 0.3 + pale), th.field, 0.2), 0.44);
    ctx.restore();
  }
}

/** Brown paper tape, holding two bits of floor together, torn off at both ends. */
function tape(ctx: Ctx, x: number, y: number, long: number, a: number, seed: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  const w = 27;
  const end = (way: number): Pt[] =>
    Array.from(
      { length: 6 },
      (_, i): Pt => [way * (long / 2 + (i % 2 ? 7 : 0) + wander(seed + i * 2.1) * 6), way * w * ((i / 5) * 2 - 1) * -1]
    );
  const rim = [...end(-1), ...end(1)];
  fillPoints(
    ctx,
    rim.map(([u, v]): Pt => [u + 3, v + 4]),
    css(INK, 0.28)
  );
  fillPoints(ctx, rim, css(mix(TAPE, th.field, 0.5)));
  inkOver(ctx, "drag", 0.3);
  ctx.restore();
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
  // They come off it again one after another, once there are no more to be put on it.
  const off = t.last ? Math.floor(t.part(MADE.laid, MADE.laid + 0.5) * t.all) : 0;
  const done = Math.max(0, t.at - (put ? 0 : 1) - off);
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

/** One of them, `turn` over from its back to its front. If it was a room a moment ago, there is still something of that to be seen on it. */
function one(ctx: Ctx, x: number, y: number, h: number, a: number, turn: number, i: number, t: Table, pic?: HTMLCanvasElement): void {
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
  if (k > 0 && pic) print(ctx, pic, -h, -h, h * 2, h * 2, 0.5);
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
    one(ctx, lerp(500, x, k), lerp(500, y, k) - Math.sin(k * Math.PI) * 60, lerp(CARD, 66, k), k * 0.3, 1, t.at - 1, t, pic);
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
    print(ctx, pic, x, y, w, hh, lerp(0.16, 0.5, b));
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

/** The room, come through on to the back of the card it is on, the other way round. */
function print(ctx: Ctx, pic: HTMLCanvasElement, x: number, y: number, w: number, h: number, alpha: number): void {
  if (Math.abs(w) < 4 || Math.abs(h) < 4) return;
  const by = Math.min(Math.abs(w), Math.abs(h)) * 0.07;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x + w / 2, y + h / 2);
  ctx.scale(-1, 1);
  ctx.drawImage(pic, -w / 2 + by, -h / 2 + by, w - by * 2, h - by * 2);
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
  dressed(ctx, size);
  eyes(ctx, 0, 0, size / 40, 0, t.t < DEAL.drawn ? -0.2 : -0.9, 1, INK);
  ctx.restore();
}

/** And what you have on, on both sides of you. */
function dressed(ctx: Ctx, size: number): void {
  const { front, back } = progress.worn;
  const behind = mix(th.field, th.wall, 0.4);
  if (front) wornYou(ctx, front, size, { you: th.player, behind, lift: 0 });
  if (back) cornerOf(ctx, back, size, th.player, behind);
}

/** There aren't any more of them. All of them, flat, and then up round you; and how long it took, stamped on the front of it. */
function made(ctx: Ctx, g: Game, t: Table): void {
  const { box } = t;
  if (t.t >= MADE.laid) carton(ctx, g, box, BOX.floor);
  // On your way to the middle of it, until there is something in front of you.
  const go = t.part(DEAL.put, MADE.laid + 0.35);
  if (!box.you.in && t.t < MADE.shut) {
    const k = go * go * (3 - 2 * go);
    const size = lerp(40, 150, easeOut(t.part(0.1, DEAL.folded))) * lerp(1, 0.6, k);
    ctx.save();
    ctx.translate(lerp(YOU[0], BOX.x, k), lerp(YOU[1], BOX.floor - 172, k) - Math.sin(k * Math.PI) * 60);
    ctx.fillStyle = css(INK, 0.35);
    ctx.fillRect(-size / 2 + size * 0.07, -size / 2 + size * 0.1, size, size);
    square(
      ctx,
      t.edges,
      t.edges.map(() => 9),
      th.player,
      th.playerEdge,
      size
    );
    dressed(ctx, size);
    eyes(ctx, 0, 0, size / 40, go < 1 ? -0.8 : 0, go < 1 ? 0 : -0.5, 1, INK);
    ctx.restore();
  }
  const down = t.part(MADE.stamped - 0.12, MADE.stamped);
  if (!down) return;
  // Along the front of it, which isn't quite facing you.
  const S = BOX.size;
  ctx.save();
  ctx.translate(BOX.x - S * 0.19, BOX.floor - S * 0.56);
  ctx.transform(0.936, 0.144, 0, 0.913, 0, 0);
  ctx.rotate(-0.09);
  ctx.scale(lerp(2.6, 1, down), lerp(2.6, 1, down));
  ctx.globalAlpha = down;
  const text = clock(t.time);
  ctx.font = '700 62px "Jost Variable", Futura, sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const w = Math.min(S * 0.8, ctx.measureText(text).width + 34);
  const color = css(t.bare ? BONE : mix(th.wall, INK, 0.3), 0.92);
  ctx.beginPath();
  cut(ctx, corners(-w / 2, -41, w, 82), 1.5, 4);
  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.fillText(text, 0, 5, S * 0.7);
  ctx.restore();
}
