import { cut } from "@/art/paper/edges";
import { ink, inkPattern } from "@/art/paper/ink";
import { newCanvas, type Ctx } from "@/art/paper/pen";
import { isDay } from "@/art/scenery/tones";
import { clamp, easeOut } from "@/engine/math";
import type { Game } from "@/game/game";
import type { Word } from "@/game/speech";
import { BONE, INK, RED, css, mix } from "@/game/palette";
import { T } from "@/game/tuning";
import { wander } from "@/engine/noise";

/** What he says, and his name. */

const FONT = '"Jost Variable", Futura, "Century Gothic", sans-serif';
const PAPER = mix(BONE, [255, 252, 244], 0.35);

/** Printed once, when he opens his mouth. */
interface Label {
  of: Word;
  scale: number;
  pic: HTMLCanvasElement;
  w: number;
  h: number;
}
let label: Label | null = null;

/** A torn strip with the letters set on it by hand, one at a time, and none of them quite level. */
function make(w: Word, scale: number): Label {
  const { size } = w.shown;
  const font = `${w.title ? 700 : 500} ${size}px ${FONT}`;
  const [, probe] = newCanvas(4, 4);
  probe.font = font;
  const wide = w.title ? size * 0.13 : size * 0.012;
  // Whole words at a time to begin with, so that pairs of letters sit together as they should.
  const at = [...w.text].map((c, i) => ({ c, x: probe.measureText(w.text.slice(0, i + 1)).width - probe.measureText(c).width + i * wide }));
  const long = probe.measureText(w.text).width + (at.length - 1) * wide;
  const [pw, ph] = [long + size * 1.15, size * (w.title ? 1.42 : 1.5)];
  const [bw, bh] = [pw + 30, ph + 34];
  const [pic, q] = newCanvas(bw * scale, bh * scale);
  q.scale(scale, scale);
  q.translate(bw / 2, bh / 2);
  const seed = w.text.length * 7 + w.text.charCodeAt(0);
  const [x, y] = [pw / 2, ph / 2];
  // Cut along the top and bottom; torn off at the ends.
  const torn = (side: number): [number, number][] =>
    [0, 1, 2, 3, 4, 5].map((i) => [side * (x + wander(seed + i * 2.3 + side) * 7 - 3), side * (-y + (i / 5) * ph)]);
  const strip = [...torn(1), ...torn(-1)];
  q.translate(5, 8);
  q.beginPath();
  cut(q, strip, 1.2, seed);
  q.fillStyle = css(INK, 0.36);
  q.fill();
  q.translate(-5, -8);
  q.beginPath();
  cut(q, strip, 1.2, seed);
  ink(q, PAPER, 0.2);
  q.strokeStyle = css(INK, 0.55);
  q.lineWidth = 1.5;
  q.stroke();
  if (w.title) {
    // His own idea.
    q.beginPath();
    cut(
      q,
      [
        [-x + 14, y - 13],
        [x - 16, y - 15],
        [x - 18, y - 9],
        [-x + 16, y - 7],
      ],
      1,
      seed
    );
    ink(q, RED, 0.4);
  }
  q.font = font;
  q.textBaseline = "middle";
  q.textAlign = "left";
  for (const [i, { c, x: cx }] of at.entries()) {
    q.save();
    q.translate(cx - long / 2, size * (w.title ? 0.0 : 0.05) + wander(seed + i * 1.7) * size * 0.028);
    q.rotate(wander(seed * 3 + i * 2.9) * 0.022);
    q.fillStyle = css(INK);
    q.fillText(c, 0, 0);
    q.globalAlpha = 0.24;
    q.fillStyle = inkPattern(q, "bare");
    q.fillText(c, 0, 0);
    q.restore();
  }
  // Two holes for the thread.
  for (const d of [-1, 1]) {
    q.beginPath();
    q.arc(d * (x - 13), -y + 9, 2.6, 0, 7);
    q.fillStyle = css(INK, 0.8);
    q.fill();
  }
  return { of: w, scale, pic, w: pw, h: ph };
}

export function word(ctx: Ctx, g: Game): void {
  const w = g.speech.word!;
  // At the end he has nothing up his sleeve, and nothing to hang it from.
  if (g.scene === "ending" || g.scene === "home" || g.core) {
    plain(ctx, g, w);
    return;
  }
  const scale = ctx.getTransform().a;
  if (label?.of !== w || label.scale !== scale) label = make(w, scale);
  const { pic, w: pw, h: ph } = label;
  // Let down on its threads, and whisked away.
  const u = clamp(w.t / 0.3);
  const drop = 1 - easeOut(u) - 0.09 * Math.sin(u * Math.PI) * (u > 0.4 ? 1 : 0);
  const gone = clamp((w.t - w.life + 0.22) / 0.22);
  const at = w.shown;
  const y = at.y - (at.y + ph) * (drop + gone * gone) - (at.y - T + ph * 0.2) * at.up;
  // It swings from the top of the window, so it goes along as well as round.
  ctx.save();
  ctx.translate(at.x + w.a * (y - T) * 0.4, y);
  ctx.rotate(w.a * 0.42);
  const ends = [-1, 1].map((d): [number, number] => [d * (pw / 2 - 13), -ph / 2 + 9]);
  const up = y - T + 14;
  for (const [c, wide] of [
    [css(g.backdrop.theme.field, 0.5), 4],
    [css(g.backdrop.theme.text, 0.75), 1.4],
  ] as const) {
    ctx.strokeStyle = c;
    ctx.lineWidth = wide;
    ctx.beginPath();
    for (const [x, e] of ends) {
      ctx.moveTo(x, e);
      ctx.lineTo(x * 0.985 - w.a * up * 0.8, -up);
    }
    ctx.stroke();
  }
  const [bw, bh] = [pic.width / scale, pic.height / scale];
  ctx.drawImage(pic, -bw / 2, -bh / 2, bw, bh);
  ctx.restore();
}

/** Only the words. */
function plain(ctx: Ctx, g: Game, w: Word): void {
  const a = Math.min(1, w.t / 0.18) * Math.min(1, (w.life - w.t) / 0.35);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = css(g.backdrop.theme.text, a);
  ctx.font = `400 ${w.size}px ${FONT}`;
  if (g.road) {
    // Out here things go by behind the words, some of them the same colour.
    ctx.lineJoin = "round";
    ctx.lineWidth = 14;
    ctx.strokeStyle = css(g.backdrop.theme.field, a);
    ctx.strokeText(w.text, w.x, w.y);
  }
  ctx.fillText(w.text, w.x, w.y);
  // Set in wood, inked once too few times.
  ctx.globalAlpha = a * 0.34;
  ctx.fillStyle = inkPattern(ctx, isDay(g.backdrop.theme) ? "bare" : "worn");
  ctx.fillText(w.text, w.x, w.y);
  ctx.globalAlpha = 1;
}
