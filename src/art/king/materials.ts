/** The colours of what he is made of, and how each of them takes the light. */

import { LIGHT } from "@/art/paper/fold";
import { hex, mix, type RGB } from "@/game/palette";

export interface Stuff {
  readonly base: RGB;
  /** Facing the light, and facing away from it. */
  readonly hi: RGB;
  readonly lo: RGB;
  /** How suddenly it catches: 1 is matt, and glass is all or nothing. */
  readonly snap: number;
}

export const CARD: Stuff = { base: hex("#b0533a"), hi: hex("#d78e66"), lo: hex("#6f2b28"), snap: 1 };

export const KRAFT: Stuff = { base: hex("#c07a52"), hi: hex("#e3ab7c"), lo: hex("#7d4233"), snap: 1 };

export const PLUM: Stuff = { base: hex("#8b4263"), hi: hex("#bd7f92"), lo: hex("#4c2140"), snap: 1 };

export const ROSE: Stuff = { base: hex("#cf8f93"), hi: hex("#eccabd"), lo: hex("#8a4c5e"), snap: 1 };

export const BRICK: Stuff = { base: hex("#bf4530"), hi: hex("#e0825e"), lo: hex("#712231"), snap: 1 };

export const TIN: Stuff = { base: hex("#8d90a1"), hi: hex("#e4e6ea"), lo: hex("#4b4a62"), snap: 1.5 };

export const STEEL: Stuff = { base: hex("#8b93a9"), hi: hex("#f1f4fa"), lo: hex("#3f465e"), snap: 2.2 };

export const SMOKE: Stuff = { base: hex("#30355a"), hi: hex("#aebbe6"), lo: hex("#12132a"), snap: 3 };

export const OBSIDIAN: Stuff = { base: hex("#1b1b2c"), hi: hex("#c8d5fa"), lo: hex("#08070e"), snap: 4 };

/** Tape, and what there is where something has been torn out. */
export const TAPE = hex("#eadbb4");

export const HOLE = hex("#0a0810");

/** A face of it, leaning towards `a`. */
export function lit(s: Stuff, a: number): RGB {
  const k = Math.cos(a - LIGHT);
  return k > 0 ? mix(s.base, s.hi, k ** s.snap * 0.8) : mix(s.base, s.lo, Math.min(1, -k * 0.9));
}
