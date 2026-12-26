/** What they are made of, in the box. The way each of them takes the light is `lit`, as it is for the king. */

import type { Stuff } from "@/art/king/materials";
import { hex } from "@/game/palette";

export { HOLE, TAPE, type Stuff } from "@/art/king/materials";

/** Baked on, blue-grey, and chipped where it has been dropped. */
export const ENAMEL: Stuff = { base: hex("#7f97bd"), hi: hex("#cbd9ee"), lo: hex("#3c4a70"), snap: 1.5 };

export const CREAM: Stuff = { base: hex("#e3d6bd"), hi: hex("#fbf4e4"), lo: hex("#93836f"), snap: 1.2 };

/** What is under the enamel, and what anything heavy stands on. */
export const IRON: Stuff = { base: hex("#4b5065"), hi: hex("#9aa2b8"), lo: hex("#20222f"), snap: 1.6 };

export const STEEL: Stuff = { base: hex("#a3abbd"), hi: hex("#f6f8fc"), lo: hex("#525a72"), snap: 1.8 };

/** Black lacquer, on handles. */
export const JAPAN: Stuff = { base: hex("#2b2c3f"), hi: hex("#8f98bd"), lo: hex("#12121d"), snap: 2.6 };

/** Old and dull. Any brighter and it would be about to hurt. */
export const BRASS: Stuff = { base: hex("#a7946f"), hi: hex("#efe6cc"), lo: hex("#544836"), snap: 2 };

export const WOOD: Stuff = { base: hex("#99694f"), hi: hex("#dcb295"), lo: hex("#4f2f2c"), snap: 1.2 };

/** The best paper there is. */
export const GLOVE: Stuff = { base: hex("#ddd8d3"), hi: hex("#fffdf6"), lo: hex("#73738f"), snap: 1.1 };

/** Everybody, from behind: plain grey board that nobody was meant to see. */
export const BOARD: Stuff = { base: hex("#ab9a84"), hi: hex("#dccfb8"), lo: hex("#5f5146"), snap: 1 };
