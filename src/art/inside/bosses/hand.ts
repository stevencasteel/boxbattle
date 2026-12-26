/**
 * THE HAND: a white paper glove as large as the room. Folded and not drawn round: every finger is three tubes with a flat
 * front and two sides, the palm is a box, the cuff is a tube, and each face of them takes the light for itself. There is nobody
 * in it, and through the slit in the middle something looks out all the same.
 *
 * What goes over what is never worked out from how near it is, because then a finger would jump from one side of the palm to
 * the other. It is always the same: the fingers go in between the side of the palm and the face of it. When it turns over it is
 * the faces that change, and that is when it is on its edge and there is nothing of them to see.
 */

import { bones } from "./handBones";
import { cuffBehind, cuffInFront } from "./handCuff";
import { fingerPieces } from "./handFinger";
import { peaks, plate, showing, sides, slit, slitLine } from "./handPalm";
import { paperOf } from "./handParts";
import { BOARD, GLOVE } from "./materials";
import { NOWHERE } from "./outline";
import { loose, puppetOutline, stand, type Piece } from "./puppet";
import { stillPuppet } from "./still";
import type { Ctx } from "@/art/paper/pen";
import type { HandPose } from "@/game/inside/bosses/poses";
import type { Theme } from "@/game/palette";

/** Curled this far, the end of a finger is folded back on the hand, and has to go in front of the palm or behind it. Nobody sees which until then. */
const FOLDED = 0.3;

const paper = (p: HandPose) => paperOf(p.side === "back" ? BOARD : GLOVE, p);
const palmPlace = (p: HandPose) => loose(p, new DOMMatrix(), 0, 0, 30);
function eyeOf(p: HandPose): Piece {
  return { rim: NOWHERE, at: palmPlace(p), paint: (ctx) => slit(ctx, p, paper(p), p.side === "back") };
}

/** All of it, from the back to the front; and its eye among them, if anything goes over that. */
function pieces(p: HandPose, eyed: boolean): Piece[] {
  const back = p.side === "back";
  const s = paper(p);
  const still = new DOMMatrix();
  const over = showing(p) < 0;
  const way = (over ? -1 : 1) * p.which;
  const all = bones(p);
  const fingers = all.map((f, i) => {
    const at = loose(p, still, i + 1, (i ? (i - 2.4) * 90 : -190) * way, -170 + Math.abs(i - 2) * 30, i ? 0.3 : 0.5);
    const three = fingerPieces(f, i, s, back, at);
    // The one behind first.
    return over ? three : three.reverse();
  });
  const [thumb, ...four] = fingers;
  // The first finger is always the nearest of them, whichever way round it is.
  four.reverse();
  const folded = [...p.fingers]
    .slice(1)
    .reverse()
    .map((c) => c > FOLDED);
  const ends = four.flatMap((f, i) => (folded[i] ? (over ? f.slice(1) : f.slice(0, 2)) : []));
  const roots = four.flatMap((f, i) => (folded[i] ? (over ? f.slice(0, 1) : f.slice(2)) : f));

  const palmAt = palmPlace(p);
  const cuffAt = loose(p, still, 7, 30, 160);
  const [side, face, points] = [sides(p, s, palmAt), plate(p, s, palmAt, all), peaks(p, s, palmAt)];
  const eye = eyed ? [eyeOf(p)] : [];
  const parts = [
    cuffBehind(p, s, cuffAt),
    ...(over ? [...points, side, ...roots, face, ...eye, ...ends, ...thumb] : [...ends, side, ...roots, ...thumb, face, ...points, ...eye]),
    cuffInFront(p, s, cuffAt),
  ];
  return parts;
}

export function hand(ctx: Ctx, p: HandPose, _time: number, th: Theme): void {
  // Which hand it is says which way round it goes.
  const one = { ...p, face: 1 };
  const near = (v: number) => v.toFixed(2);
  const { fingers, spread, palm, sharp = 1, which, side, lookX, lookY, open, wind } = p;
  // From behind the hand, nothing ever comes in front of the eye, so that can look about by itself. The thumb does, in front.
  const veiled = showing(one) < 0 || one.hurt > 0 || one.gone > 0;
  const looks = veiled ? [lookX, lookY, open, wind].map(near) : [];
  stillPuppet(ctx, one, th, {
    key: ["hand", which, side === "back", ...fingers, spread, palm, sharp, ...looks].join("/"),
    make: () => pieces(one, veiled && one.hurt <= 0),
    over: veiled && one.hurt <= 0 ? [] : [eyeOf(one)],
  });
}

/** Only where it would be cut out, for when it is on the other side of the page. */
export function handOutline(ctx: Ctx, p: HandPose, th: Theme): void {
  const one = { ...p, face: 1 };
  puppetOutline(ctx, one, th, pieces(one, false));
  if (one.gone > 0) return;
  ctx.save();
  stand(ctx, one);
  slitLine(ctx, one, th);
  ctx.restore();
}
