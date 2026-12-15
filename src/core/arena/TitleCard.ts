/**
 * Furi-style phase title card, drawn in screen space on top of everything.
 *
 *   0.00-0.14s  black band snaps open from the centre line, red rails race outward
 *   0.05-0.22s  "PHASE II" slams in (overshoot scale, RGB split, impact flare)
 *   0.18-0.42s  layout name wipes in left -> right
 *   ...hold...
 *   1.18-1.45s  content shears right and fades while the band collapses
 *
 * White on a ~0.9 opaque near-black plate gives > 15:1 contrast; the caption is > 7:1.
 * All text is rasterised once per phase break into offscreen canvases (large glyph rendering is
 * expensive) and blitted per frame.
 */
import { UNITS } from "@/core/Units";
import { ArenaFX, TITLE_CARD_DURATION } from "./ArenaFX";
import { glowSprite, glowSpriteSized } from "./ArenaSprites";

const CX = UNITS.WORLD_HALF_SIZE;
const CY = 404;
const BAND_H = 218;
const BAND_L = 40;
const BAND_R = 960;
const BAND_W = BAND_R - BAND_L;

const SANS = '"Inter", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
const FONT_NUMERAL = "900 96px " + SANS;
const FONT_NAME = "800 31px " + SANS;
const FONT_CAPTION = "700 15px " + SANS;

const RED = "hsl(350, 82%, 58%)";
const ROMAN = ["", "I", "II", "III", "IV"];
const CAPTIONS = ["", "", "THE CRUCIBLE SHIFTS", "THE CRUCIBLE BURNS", "THE CRUCIBLE BREAKS"];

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

const NUM_W = 860;
const NUM_H = 132;
const NAME_W = BAND_W - 40;
const NAME_H = 52;
const CAP_H = 26;

interface BakedCard {
  key: string;
  numeral: HTMLCanvasElement; // white face over a red offset slab
  numeralRed: HTMLCanvasElement;
  numeralCyan: HTMLCanvasElement;
  name: HTMLCanvasElement;
  caption: HTMLCanvasElement;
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
    ctx.letterSpacing = "6px";
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fillText(numeralText, NUM_W / 2, NUM_H / 2);
    } else {
      // Furi drop: a solid red offset slab under the white face
      ctx.fillStyle = RED;
      ctx.fillText(numeralText, NUM_W / 2 + 5, NUM_H / 2 + 5);
      ctx.fillStyle = "hsl(0, 0%, 98%)";
      ctx.fillText(numeralText, NUM_W / 2, NUM_H / 2);
    }
    return c;
  };

  const [nameC, nctx] = textCanvas(NAME_W, NAME_H);
  nctx.font = FONT_NAME;
  nctx.letterSpacing = "7px";
  nctx.fillStyle = "hsl(0, 0%, 94%)";
  nctx.fillText(name, NAME_W / 2, NAME_H / 2, NAME_W - 30);

  const [capC, cctx] = textCanvas(NAME_W, CAP_H);
  cctx.font = FONT_CAPTION;
  cctx.letterSpacing = "9px";
  cctx.fillStyle = "hsl(350, 72%, 76%)";
  cctx.fillText(CAPTIONS[phase] ?? "", NAME_W / 2, CAP_H / 2);

  baked = {
    key,
    numeral: numeral(null),
    numeralRed: numeral("rgb(255, 30, 60)"),
    numeralCyan: numeral("rgb(30, 200, 255)"),
    name: nameC,
    caption: capC,
  };
  return baked;
}

export function drawTitleCard(ctx: CanvasRenderingContext2D, fx: ArenaFX): void {
  const a = fx.titleAge;
  if (a < 0 || a > TITLE_CARD_DURATION) return;

  const open = easeOutCubic(clamp01(a / 0.14));
  const closeT = clamp01((a - 1.18) / (TITLE_CARD_DURATION - 1.18));
  const close = easeInCubic(closeT);
  const bandH = BAND_H * open * (1 - close);
  if (bandH < 1) return;
  const card = bake(fx.titlePhase, fx.titleName);

  ctx.save();
  // ---- band ---------------------------------------------------------------
  const top = CY - bandH / 2;
  ctx.fillStyle = "rgba(4, 4, 7, 0.9)";
  ctx.fillRect(BAND_L, top, BAND_W, bandH);
  // hot ends
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = 0.22 * (1 - close);
  const endGlow = glowSpriteSized(255, 30, 60, 320);
  ctx.drawImage(endGlow, BAND_L - 160, CY - 160);
  ctx.drawImage(endGlow, BAND_R - 160, CY - 160);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  // fine scanlines inside the plate
  ctx.fillStyle = "rgba(255,255,255,0.025)";
  for (let y = top + 3; y < top + bandH; y += 4) ctx.fillRect(BAND_L, y, BAND_W, 1);

  // red rails racing out from the centre
  const rail = clamp01((a - 0.02) / 0.2);
  const railHalf = (BAND_W / 2) * easeOutCubic(rail);
  ctx.fillStyle = RED;
  ctx.fillRect(CX - railHalf, top - 4, railHalf * 2, 4);
  ctx.fillRect(CX - railHalf, top + bandH, railHalf * 2, 4);
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = 0.5;
  const glow = glowSprite(255, 30, 60);
  ctx.drawImage(glow, CX - railHalf - 30, top - 16, railHalf * 2 + 60, 28);
  ctx.drawImage(glow, CX - railHalf - 30, top + bandH - 12, railHalf * 2 + 60, 28);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  // white ticks at the leading ends of the rails
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(CX - railHalf - 2, top - 6, 4, 8);
  ctx.fillRect(CX + railHalf - 2, top - 6, 4, 8);
  ctx.fillRect(CX - railHalf - 2, top + bandH - 2, 4, 8);
  ctx.fillRect(CX + railHalf - 2, top + bandH - 2, 4, 8);

  // clip content to the band so the collapse crops it cleanly
  ctx.beginPath();
  ctx.rect(BAND_L, top, BAND_W, bandH);
  ctx.clip();

  const shear = close * 90;
  const contentAlpha = 1 - closeT;

  // ---- caption ----------------------------------------------------------------
  const capT = clamp01((a - 0.1) / 0.18);
  if (capT > 0) {
    ctx.globalAlpha = contentAlpha * capT;
    ctx.drawImage(card.caption, CX - NAME_W / 2 + shear * 0.6 + (1 - capT) * -30, CY - 80 - CAP_H / 2);
  }

  // ---- numeral slam ---------------------------------------------------------------
  const slamT = clamp01((a - 0.05) / 0.17);
  if (slamT > 0) {
    const scale = 1 + 1.3 * (1 - easeOutBack(slamT));
    const split = 14 * (1 - clamp01((a - 0.05) / 0.45));
    const nx = CX + shear;
    const ny = CY - 18;
    const w = NUM_W * scale;
    const h = NUM_H * scale;
    // impact flare behind the numeral as it lands
    const flare = Math.max(0, 1 - Math.abs(a - 0.22) / 0.18);
    ctx.globalCompositeOperation = "lighter";
    if (flare > 0) {
      ctx.globalAlpha = 0.55 * flare * contentAlpha;
      ctx.drawImage(glowSprite(255, 220, 225), nx - 330, ny - 90, 660, 180);
    }
    const textAlpha = Math.min(1, slamT * 3) * contentAlpha;
    if (split > 0.3) {
      ctx.globalAlpha = textAlpha * 0.9;
      ctx.drawImage(card.numeralRed, nx - w / 2 - split, ny - h / 2, w, h);
      ctx.drawImage(card.numeralCyan, nx - w / 2 + split, ny - h / 2, w, h);
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = textAlpha;
    if (scale === 1) ctx.drawImage(card.numeral, nx - NUM_W / 2, ny - NUM_H / 2);
    else ctx.drawImage(card.numeral, nx - w / 2, ny - h / 2, w, h);
  }

  // ---- divider ---------------------------------------------------------------
  const divT = easeOutCubic(clamp01((a - 0.16) / 0.2));
  ctx.globalAlpha = contentAlpha;
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  const divHalf = 210 * divT;
  ctx.fillRect(CX - divHalf + shear, CY + 38, divHalf * 2, 2);
  if (divT > 0.5) {
    ctx.fillStyle = RED;
    ctx.beginPath();
    ctx.moveTo(CX + shear, CY + 32);
    ctx.lineTo(CX + shear + 7, CY + 39);
    ctx.lineTo(CX + shear, CY + 46);
    ctx.lineTo(CX + shear - 7, CY + 39);
    ctx.closePath();
    ctx.fill();
  }

  // ---- layout name wipe ---------------------------------------------------------------
  const nameT = easeOutCubic(clamp01((a - 0.18) / 0.24));
  if (nameT > 0 && fx.titleName) {
    const nameLeft = CX - NAME_W / 2 + shear * 1.4;
    const revealW = NAME_W * nameT;
    ctx.globalAlpha = contentAlpha;
    ctx.drawImage(card.name, 0, 0, revealW, NAME_H, nameLeft, CY + 78 - NAME_H / 2, revealW, NAME_H);
    if (nameT < 1) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(nameLeft + revealW - 2, CY + 54, 3, 48);
    }
  }
  ctx.restore();
}
