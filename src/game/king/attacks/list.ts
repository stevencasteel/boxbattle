import type { Attack } from "./attack";
import { FEINT } from "./feint";
import { HALO } from "./halo";
import { HYPERCUBE } from "./hypercube";
import { LUNGE } from "./lunge";
import { ORGAN } from "./organ";
import { ROLL } from "./roll";
import { SAW } from "./saw";
import { SKIP } from "./skip";
import { SLAM } from "./slam";
import { STAKES } from "./stakes";
import { SWING } from "./swing";
import { TOSS } from "./toss";
import { VOLLEY } from "./volley";

/**
 * Everything the king can do. None of it is a spray of anything: each is one big thing, all of which you are shown before
 * it happens, and each leaves you something to bounce on, which is usually him.
 */
const ALL = [
  ...SWING,
  ...SKIP,
  ...ROLL,
  ...SAW,
  ...STAKES,
  ...SLAM,
  ...LUNGE,
  ...FEINT,
  ...VOLLEY,
  ...TOSS,
  ...HALO,
  ...ORGAN,
  ...HYPERCUBE,
];

/** The name of any of them. */
export type Move = (typeof ALL)[number]["name"];

export const ATTACKS: readonly (Attack & { name: Move })[] = ALL;
