import type { PunchPose } from "../poses";

/** PUNCH, in numbers: how he holds himself, and how large each thing is that he does. */

/** Where the floor is, and how thick. */
export const FLOOR_Y = 880;
export const THICK = 46;
export const SIDES = ["front", "back"] as const;
/** Seconds a hole stays a hole. */
export const MENDS = 6;

/** How high the middle of him is: on his foot; with his mouth over a hole; and with his teeth along the floor. */
export const STANDS = FLOOR_Y - 92;
export const DOWN = FLOOR_Y - 14;
export const LOW = FLOOR_Y - 40;
/** And over your head, about to come down on it. */
export const HANG = 410;
/** The tooth is this far in front of the middle of him, when he has his mouth down. */
export const AHEAD = 44;

type Shape = Pick<PunchPose, "jaw" | "foot" | "drill"> & {
  /** Leaning, the way that he is facing. */
  lean: number;
};
/** On his foot. */
export const UPRIGHT: Shape = { jaw: 0, foot: 0, drill: 0, lean: 0 };
/** Mouth down, and his foot in the air behind him. */
export const DIVING: Shape = { jaw: 1, foot: 2.7, drill: 0, lean: 0.78 };
/** Flat out along the floor. */
export const PLOUGHING: Shape = { jaw: 1, foot: 2.36, drill: 0, lean: 0.78 };
/** Nothing but mouth, from the floor up. */
export const FEASTING: Shape = { jaw: 1.8, foot: 0, drill: 0.25, lean: 0.12 };
/** With his teeth in the end of the floor, leaning back from it; and then with all of it in his mouth. */
export const PULLING: Shape = { jaw: 0.7, foot: 0, drill: 0, lean: 0.42 };
export const FULL: Shape = { jaw: 1.35, foot: 0, drill: -0.5, lean: -0.3 };
/** Looking up at somebody. */
export const JUMPING: Shape = { jaw: 1.5, foot: 0.5, drill: 0, lean: -0.75 };

/** What it is like to be under each of them: how wide his mouth is; how wide going round; how high along the floor; how high with it open. */
export const WIDE = 150;
export const ROUND = 220;
export const PLOUGH = 150;
export const FEAST = 280;
/** What there is to be standing on, when he pulls it. */
export const CLOTH = 74;
/** A bite of the air. */
export const SNAP = 80;

/** How much of him anybody can have in one go, before he has his teeth out. */
export const ENOUGH = 6;
/** And while he is on his knees. */
export const SPOILS = 2;
/** Bounces on his head before he does something about it. */
export const SEAT = 2;
/** Seconds that you can keep off the floor for before he comes up for you. */
export const ALOFT = 3;
/** And how far along from there you can go, and it is still the same place. */
export const STILL = 150;
