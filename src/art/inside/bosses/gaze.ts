/** The one eye that each of them has. They are all the same eye, and nobody holds theirs the same way. */

import type { Stuff } from "./materials";
import { disc, type Ctx, type Pt } from "@/art/paper/pen";
import { clamp } from "@/engine/math";
import type { Figure } from "@/game/inside/bosses/poses";
import { AMBER, BONE, INK, css, mix } from "@/game/palette";

export interface Manner {
  /** What its lid is made of. */
  skin: Stuff;
  /** How far down the lid is at rest, 0 to 1, and which way it leans: up in the middle is worried. */
  lid: number;
  slant: number;
  pupil?: number;
  /** A bottom lid as well, for those who are sure of themselves. */
  under?: number;
}

export function gaze(ctx: Ctx, p: Figure, x: number, y: number, r: number, look: Pt, m: Manner): void {
  const { skin, slant, pupil = 0.52, under = 0 } = m;
  ctx.save();
  ctx.translate(x, y);
  disc(ctx, 0, 0, r * 1.2);
  ctx.fillStyle = css(mix(skin.lo, INK, 0.6));
  ctx.fill();
  if (p.hurt > 0.45) {
    screwedUp(ctx, r);
    ctx.restore();
    return;
  }
  disc(ctx, 0, 0, r);
  ctx.fillStyle = css(mix(BONE, AMBER, clamp(p.wind * 1.4 - 0.2) * 0.85));
  ctx.fill();
  ctx.save();
  ctx.clip();
  const q = r * pupil * (1 - 0.3 * p.wind);
  const d = Math.max(1, Math.hypot(...look));
  const [px, py] = [(look[0] / d) * (r - q) * 0.92, (look[1] / d) * (r - q) * 0.92];
  disc(ctx, px, py, q);
  ctx.fillStyle = css(INK);
  ctx.fill();
  disc(ctx, px - q * 0.32, py - q * 0.36, q * 0.24);
  ctx.fillStyle = css(BONE);
  ctx.fill();
  // The shade of the lid on it, and then the lid.
  const down = clamp(m.lid + (1 - p.open) * (1 - m.lid), 0, 1);
  const shut = down > 0.93;
  const edge = -r * 1.15 + r * 1.62 * down;
  const half = (dy: number, sag: number) => {
    ctx.beginPath();
    ctx.moveTo(-r * 1.4, -r * 1.6);
    ctx.lineTo(r * 1.4, -r * 1.6);
    ctx.lineTo(r * 1.4, edge + dy);
    ctx.quadraticCurveTo(0, edge + dy - sag, -r * 1.4, edge + dy);
    ctx.closePath();
  };
  ctx.rotate(slant);
  if (shut) {
    asleep(ctx, r, skin);
    ctx.restore();
    ctx.restore();
    return;
  }
  const sag = r * (0.5 - down * 0.7);
  half(r * 0.2, sag);
  ctx.fillStyle = css(INK, 0.28);
  ctx.fill();
  half(0, sag);
  ctx.fillStyle = css(skin.base);
  ctx.fill();
  ctx.strokeStyle = css(mix(skin.lo, INK, 0.4));
  ctx.lineWidth = Math.max(1.4, r * 0.13);
  ctx.stroke();
  if (under) {
    ctx.beginPath();
    ctx.moveTo(-r * 1.4, r * 1.4);
    ctx.lineTo(-r * 1.4, r * (1 - under));
    ctx.quadraticCurveTo(0, r * (1.25 - under), r * 1.4, r * (1 - under));
    ctx.lineTo(r * 1.4, r * 1.4);
    ctx.closePath();
    ctx.fillStyle = css(mix(skin.base, skin.lo, 0.4));
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
}

/** Only the lid, and the line where it ends. */
function asleep(ctx: Ctx, r: number, skin: Stuff): void {
  ctx.fillStyle = css(skin.base);
  ctx.fillRect(-r * 2, -r * 2, r * 4, r * 4);
  ctx.strokeStyle = css(mix(skin.lo, INK, 0.6));
  ctx.lineWidth = Math.max(2, r * 0.2);
  ctx.beginPath();
  ctx.moveTo(-r * 1.1, r * 0.1);
  ctx.quadraticCurveTo(0, r * 0.62, r * 1.1, r * 0.1);
  ctx.stroke();
}

/** Shut as tight as it will go. */
function screwedUp(ctx: Ctx, r: number): void {
  disc(ctx, 0, 0, r);
  ctx.fillStyle = css(BONE);
  ctx.fill();
  ctx.strokeStyle = css(INK);
  ctx.lineWidth = r * 0.3;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(-r * 0.5, -r * 0.5);
  ctx.lineTo(r * 0.45, 0);
  ctx.lineTo(-r * 0.5, r * 0.5);
  ctx.stroke();
}
