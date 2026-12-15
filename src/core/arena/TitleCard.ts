/**
 * Furi-style phase title card: a compact chevron-ended banner high in the arena, drawn in screen
 * space on top of everything. It announces the new phase in one beat and gets out of the way: the
 * fight underneath (bullets being wiped, stone moving, the boss's new form) stays visible, and it
 * sits above the footholds and pickups of every layout.
 *
 *   0.00-0.09s  plate snaps open from its centre line, red rails race outward
 *   0.03-0.15s  "PHASE II" slams in (overshoot scale, red/white split converging by 0.27s)
 *   0.10-0.25s  layout name wipes in left -> right: the whole card is readable from 0.25s
 *   ...hold (~0.75s fully on screen)...
 *   1.00-1.25s  content shears right and fades while the plate collapses
 *
 * White on a ~0.92 opaque near-black plate gives > 15:1 contrast; the caption is > 7:1.
 * All text is rasterised once per phase break into offscreen canvases (large glyph rendering is
 * expensive) and blitted 1:1 per frame.
 */
import { UNITS } from "@/core/Units";
import { ArenaFX, TITLE_CARD_DURATION } from "./ArenaFX";
import { glowSprite } from "./ArenaSprites";

const CX = UNITS.WORLD_HALF_SIZE;
/** Banner centre: high in the arena (interior spans y 40..920), above every layout's dash gates. */
const CY = 150;
const BAND_H = 104;
const BAND_L = 196;
const BAND_R = 804;
const BAND_W = BAND_R - BAND_L;
/** Chevron depth of the banner's pointed ends (at full height). */
const SLANT = 26;
const CLOSE_AT = 1.0;

const SANS = '"Inter", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
const FONT_NUMERAL = "900 50px " + SANS;
const FONT_NAME = "800 18px " + SANS;
const FONT_CAPTION = "700 11px " + SANS;

const RED = "hsl(350, 82%, 58%)";
const ROMAN = ["", "I", "II", "III", "IV"];
const CAPTIONS = ["", "", "THE CRUCIBLE SHIFTS", "THE CRUCIBLE BREAKS", "THE CRUCIBLE FALLS"];

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInCubic = (t: number) => t * t * t;
const easeOutBack = (t: number) => {
  const c1 = 2.2;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);

// ---------------------------------------------------------------------------
// Baked text
// ---------------------------------------------------------------------------

const NUM_W = 560;
const NUM_H = 70;
const NAME_W = BAND_W - 2 * SLANT - 20;
const NAME_H = 28;
const CAP_H = 18;

/** Vertical layout inside the strip (offsets from the strip's top edge). */
const CAP_Y = 18;
const NUM_Y = 52;
const NAME_Y = 86;

interface BakedCard {
  key: string;
  numeral: HTMLCanvasElement; // white face over a red offset slab
  numeralRed: HTMLCanvasElement;
  numeralWhite: HTMLCanvasElement;
  name: HTMLCanvasElement;
  caption: HTMLCanvasElement;
  /** Half-width of the caption text, for the hairlines that flank it. */
  capHalf: number;
}

let baked: BakedCard | null = null;

function textCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  return [c, ctx];
}

function bake(phase: number, name: string): BakedCard {
  const key = phase + "|" + name;
  if (baked && baked.key === key) return baked;
  const numeralText = "PHASE " + (ROMAN[phase] ?? String(phase));

  const numeral = (fill: string | null): HTMLCanvasElement => {
    const [c, ctx] = textCanvas(NUM_W, NUM_H);
    ctx.font = FONT_NUMERAL;
    ctx.letterSpacing = "5px";
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fillText(numeralText, NUM_W / 2, NUM_H / 2);
    } else {
      // Furi drop: a solid red offset slab under the white face
      ctx.fillStyle = RED;
      ctx.fillText(numeralText, NUM_W / 2 + 4, NUM_H / 2 + 4);
      ctx.fillStyle = "hsl(0, 0%, 99%)";
      ctx.fillText(numeralText, NUM_W / 2, NUM_H / 2);
    }
    return c;
  };

  const [nameC, nctx] = textCanvas(NAME_W, NAME_H);
  nctx.font = FONT_NAME;
  nctx.letterSpacing = "5px";
  nctx.fillStyle = "hsl(0, 0%, 95%)";
  nctx.fillText(name, NAME_W / 2, NAME_H / 2, NAME_W - 30);

  const [capC, cctx] = textCanvas(NAME_W, CAP_H);
  cctx.font = FONT_CAPTION;
  cctx.letterSpacing = "7px";
  cctx.fillStyle = "hsl(350, 76%, 76%)";
  const caption = CAPTIONS[phase] ?? "";
  cctx.fillText(caption, NAME_W / 2, CAP_H / 2);
  const capHalf = caption ? cctx.measureText(caption).width / 2 : 0;

  baked = {
    key,
    numeral: numeral(null),
    numeralRed: numeral("rgb(255, 30, 60)"),
    numeralWhite: numeral("rgb(225, 232, 250)"),
    name: nameC,
    caption: capC,
    capHalf,
  };
  return baked;
}

/** Chevron-ended banner path (pointed ends scale with the plate's current height). */
function bannerPath(ctx: CanvasRenderingContext2D, top: number, h: number): void {
  const sl = SLANT * (h / BAND_H);
  const mid = top + h / 2;
  ctx.moveTo(BAND_L, mid);
  ctx.lineTo(BAND_L + sl, top);
  ctx.lineTo(BAND_R - sl, top);
  ctx.lineTo(BAND_R, mid);
  ctx.lineTo(BAND_R - sl, top + h);
  ctx.lineTo(BAND_L + sl, top + h);
  ctx.closePath();
}

export function drawTitleCard(ctx: CanvasRenderingContext2D, fx: ArenaFX): void {
  const a = fx.titleAge;
  if (a < 0 || a > TITLE_CARD_DURATION) return;

  const open = easeOutCubic(clamp01(a / 0.09));
  const closeT = clamp01((a - CLOSE_AT) / (TITLE_CARD_DURATION - CLOSE_AT));
  const close = easeInCubic(closeT);
  const bandH = Math.round(BAND_H * open * (1 - close));
  if (bandH < 1) return;
  const card = bake(fx.titlePhase, fx.titleName);

  ctx.save();
  // ---- plate ------------------------------------------------------------------
  const top = Math.round(CY - bandH / 2);
  const stripTop = CY - BAND_H / 2; // content layout is anchored to the full-height strip
  const sl = SLANT * (bandH / BAND_H);
  ctx.beginPath();
  bannerPath(ctx, top, bandH);
  ctx.fillStyle = "rgba(4, 5, 8, 0.92)";
  ctx.fill();

  // red rails racing out from the centre along the top and bottom edges, then the chevron ends
  const rail = easeOutCubic(clamp01((a - 0.01) / 0.14));
  const railHalf = (BAND_W / 2 - sl) * rail;
  ctx.fillStyle = RED;
  ctx.fillRect(CX - railHalf, top - 3, railHalf * 2, 3);
  ctx.fillRect(CX - railHalf, top + bandH, railHalf * 2, 3);
  if (rail >= 1) {
    ctx.strokeStyle = RED;
    ctx.lineWidth = 3;
    ctx.lineJoin = "miter";
    ctx.beginPath();
    ctx.moveTo(BAND_L + sl, top - 1.5);
    ctx.lineTo(BAND_L - 1.5, top + bandH / 2);
    ctx.lineTo(BAND_L + sl, top + bandH + 1.5);
    ctx.moveTo(BAND_R - sl, top - 1.5);
    ctx.lineTo(BAND_R + 1.5, top + bandH / 2);
    ctx.lineTo(BAND_R - sl, top + bandH + 1.5);
    ctx.stroke();
  } else {
    // hot leading heads while the rails are still travelling (thin streaks, gone on arrival)
    ctx.globalAlpha = 1 - rail;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(CX - railHalf, top - 3, 22, 3);
    ctx.fillRect(CX + railHalf - 22, top - 3, 22, 3);
    ctx.fillRect(CX - railHalf, top + bandH, 22, 3);
    ctx.fillRect(CX + railHalf - 22, top + bandH, 22, 3);
    ctx.globalAlpha = 1;
  }

  // clip content to the plate so the collapse crops it cleanly
  ctx.beginPath();
  bannerPath(ctx, top, bandH);
  ctx.clip();
  // fine scanlines inside the plate
  ctx.fillStyle = "rgba(255,255,255,0.022)";
  for (let y = top + 3; y < top + bandH; y += 4) ctx.fillRect(BAND_L, y, BAND_W, 1);

  const shear = close * 80;
  const contentAlpha = 1 - closeT;

  // ---- caption, flanked by hairlines -------------------------------------------------
  const capT = clamp01((a - 0.06) / 0.12);
  if (capT > 0) {
    ctx.globalAlpha = contentAlpha * capT;
    const cx = CX + shear * 0.6 + (1 - capT) * -24;
    ctx.drawImage(card.caption, cx - NAME_W / 2, stripTop + CAP_Y - CAP_H / 2);
    if (card.capHalf > 0) {
      const gap = card.capHalf + 16;
      const len = 84 * easeOutCubic(capT);
      ctx.fillStyle = "rgba(255, 120, 140, 0.55)";
      ctx.fillRect(cx - gap - len, stripTop + CAP_Y - 1, len, 1);
      ctx.fillRect(cx + gap, stripTop + CAP_Y - 1, len, 1);
    }
  }

  // ---- numeral slam ---------------------------------------------------------------
  const slamT = clamp01((a - 0.03) / 0.12);
  if (slamT > 0) {
    const scale = 1 + 0.8 * (1 - easeOutBack(slamT));
    const split = 9 * (1 - clamp01((a - 0.03) / 0.24));
    const nx = Math.round(CX + shear);
    const ny = stripTop + NUM_Y;
    const w = NUM_W * scale;
    const h = NUM_H * scale;
    // impact flare behind the numeral as it lands
    const flare = Math.max(0, 1 - Math.abs(a - 0.15) / 0.13);
    ctx.globalCompositeOperation = "lighter";
    if (flare > 0) {
      ctx.globalAlpha = 0.5 * flare * contentAlpha;
      ctx.drawImage(glowSprite(255, 225, 230), nx - 210, ny - 46, 420, 92);
    }
    const textAlpha = Math.min(1, slamT * 3) * contentAlpha;
    if (split > 0.3) {
      ctx.globalAlpha = textAlpha * 0.85;
      ctx.drawImage(card.numeralRed, nx - w / 2 - split, ny - h / 2, w, h);
      ctx.drawImage(card.numeralWhite, nx - w / 2 + split, ny - h / 2, w, h);
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = textAlpha;
    if (scale === 1) ctx.drawImage(card.numeral, nx - NUM_W / 2, ny - NUM_H / 2);
    else ctx.drawImage(card.numeral, nx - w / 2, ny - h / 2, w, h);
  }

  // ---- layout name wipe ---------------------------------------------------------------
  const nameT = easeOutCubic(clamp01((a - 0.1) / 0.15));
  if (nameT > 0 && fx.titleName) {
    const nameLeft = Math.round(CX - NAME_W / 2 + shear * 1.4);
    const revealW = Math.max(1, Math.round(NAME_W * nameT));
    const ny = stripTop + NAME_Y - NAME_H / 2;
    ctx.globalAlpha = contentAlpha;
    ctx.drawImage(card.name, 0, 0, revealW, NAME_H, nameLeft, ny, revealW, NAME_H);
    if (nameT < 0.995) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(nameLeft + revealW - 2, ny + 2, 2, NAME_H - 4);
    }
  }
  ctx.restore();
}
