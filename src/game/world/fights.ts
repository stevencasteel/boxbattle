import { bridge, type Layout } from "./ground";
import type { HazardDef } from "./hazards/hazards";
import { THEMES, type Theme } from "@/game/palette";
import type { Mood } from "@/audio/score";
import { FLOOR, laneX } from "@/game/tuning";
import { BELL_LAP } from "./timing";
import { shield, type At, type Kind, type Ward } from "./wards";

/**
 * What he can do. None of it is a spray of anything: each is one big thing, all of which you are shown before
 * it happens, and each leaves you something to bounce on, which is usually him.
 */
export type Move =
  | "swing"
  | "swings"
  | "skip"
  | "skips"
  | "roll"
  | "stakes"
  | "slam"
  | "lunge"
  | "lunges"
  | "organ"
  | "chorale"
  | "toss"
  | "volley"
  | "feint"
  | "halo"
  | "saw"
  | "hypercube";

/**
 * One fight. Win it and none of this is here any more: the ground, the company, what he does, the colour
 * of the air and the time signature all belong to the act.
 */
export interface Fight {
  /** Which corner of the world this happens in, and so how many points he has. */
  corner: 0 | 1 | 2;
  layout: Layout;
  hazards?: readonly HazardDef[];
  /** His shields, in order and then round again, and the bells that take each of them apart. No two together take the same number. */
  wards: readonly Ward[];
  /**
   * Stand on something and what you have rung falls quiet, the last of it first: seconds before that begins,
   * and then between each. Nothing at all to begin with, while there is so much else to learn.
   */
  hush: readonly [number, number] | null;
  /** How quick he is here. */
  pace: number;
  /** How many times he has to be beaten down before he has had enough of the place, and what each of them takes. */
  bars: number;
  hp: number;
  /** Seconds his shield stays down, once he is off his heels. */
  open: number;
  /** With it down, does he only try to keep away? Farther on he goes for you all the harder. */
  meek: boolean;
  /** He opens with the first, then never does the same thing twice running. */
  moves: readonly Move[];
  /** And what he adds to that once he has lost a bar. */
  fury: readonly Move[];
  /** Where he keeps out of the way behind a shield; and where he comes within reach without one. */
  aloof: readonly At[];
  spots: readonly At[];
  mood: Mood;
  theme: Theme;
}

// What there is to a bell besides hitting it. One of these is new in each fight, and the last has all of them.
const swings = (at: At, wide: number, lap: number, from = 0): Kind => ({ at, sway: [wide, 0, lap, from] });
const round = (at: At, wide: number, lap: number, from = 0): Kind => ({ at, sway: [wide, wide * 0.36, lap, from] });
const hat = (...at: At): Kind => ({ at, cap: true });
const held = (...at: At): Kind => ({ at, guard: true });
const tune = (nth: number, ...at: At): Kind => ({ at, nth });
const twice = (...at: At): Kind => ({ at, hits: 2 });

/** What he has the first time you ever meet: one plate, tied to one bell, and that hangs right in your way. */
export const FIRST_WARD = shield("pipes", "ice", [500, 815]);

export const FIGHTS: readonly Fight[] = [
  // Five points, and all of the floor. This is where you find out what bells are for, so there is one thing to
  // learn at a time: bells you can reach from the ground, one slow attack, nobody else, and when his shield is
  // down he doesn't fight back. The slam comes when he has lost a bar.
  {
    corner: 0,
    layout: {
      slabs: [
        { id: "fl", solid: true, lane: 0, lanes: 8, y: FLOOR },
        { id: "a", lane: 0, lanes: 1, y: 700 },
        { id: "b", lane: 7, lanes: 1, y: 700 },
      ],
      start: { x: 212, y: FLOOR - 20 },
    },
    wards: [
      shield("pipes", "ice", [290, 780], [500, 705], [710, 780]),
      shield("lanterns", "moon", [235, 720], [412, 780], [588, 780], [765, 720]),
    ],
    hush: null,
    pace: 0.72,
    bars: 2,
    hp: 6,
    open: 9,
    meek: true,
    moves: ["swing"],
    fury: ["slam"],
    aloof: [
      [300, 270],
      [500, 250],
      [700, 270],
    ],
    spots: [
      [laneX(2), 760],
      [500, 750],
      [laneX(6), 760],
    ],
    mood: "one",
    theme: THEMES.one,
  },
  // Seven. Half the floor is hole, with a plank on two ropes over it, and he has found the organ. Everything in
  // this room hangs, and some of it swings: the first two bells that do are either side of one that doesn't.
  {
    corner: 1,
    layout: {
      slabs: [
        { id: "fl", solid: true, lane: 0, lanes: 2, y: FLOOR },
        { id: "fr", solid: true, lane: 6, lanes: 2, y: FLOOR },
        { id: "a", lane: 2.8, lanes: 2.4, y: 770, rig: "swing" },
      ],
      start: { x: 126, y: FLOOR - 20 },
    },
    wards: [
      shield(
        "moons",
        "lilac",
        [130, 720],
        swings([310, 640], 105, BELL_LAP.swing),
        [500, 560],
        swings([690, 640], 105, BELL_LAP.swing, 0.5),
        [870, 720]
      ),
      shield(
        "chimes",
        "teal",
        [170, 690],
        round([500, 600], 130, BELL_LAP.round, 0.75),
        round([500, 600], 130, BELL_LAP.round, 0.25),
        [830, 690]
      ),
    ],
    hush: [2.6, 1.5],
    pace: 0.66,
    bars: 2,
    hp: 7,
    open: 9,
    meek: true,
    moves: ["organ", "skip"],
    fury: ["lunge", "toss"],
    aloof: [
      [260, 300],
      [500, 260],
      [740, 300],
    ],
    spots: [
      [laneX(2), 600],
      [500, 470],
      [laneX(6), 600],
    ],
    mood: "two",
    theme: THEMES.two,
  },
  // Still seven, but the room has tipped over: a rope bridge, and the way up is to the right. Some of the bells
  // wear hats. The first is where you can only get at it from the side or from underneath; the rest are at the
  // height of your head as you cross the bridge.
  {
    corner: 1,
    layout: {
      slabs: [
        { id: "fl", solid: true, lane: 0, lanes: 2, y: FLOOR },
        { id: "fr", solid: true, lane: 7, lanes: 1, y: FLOOR },
        ...bridge(2.5, 3.2, 770, 18),
        { id: "b", lane: 6.1, lanes: 1, y: 580 },
      ],
      start: { x: 126, y: FLOOR - 20 },
    },
    wards: [
      shield("windows", "moon", hat(205, 775), [370, 625], hat(515, 670), [660, 560]),
      shield("harp", "rose", [140, 640], hat(380, 675), [505, 550], hat(630, 660), [790, 480]),
    ],
    hush: [2.1, 1.2],
    pace: 0.67,
    bars: 2,
    hp: 7,
    open: 7,
    meek: false,
    moves: ["stakes", "slam"],
    fury: ["roll", "swings"],
    aloof: [
      [250, 300],
      [450, 260],
      [700, 230],
    ],
    spots: [
      [laneX(2), 620],
      [laneX(3.9), 540],
      [laneX(5.6), 480],
    ],
    mood: "twoB",
    theme: THEMES.twoB,
  },
  // Eleven. No floor. Two ledges on one bar: stay on this and it goes under, and that one comes up. And his court
  // have started sitting on the bells.
  {
    corner: 2,
    layout: {
      slabs: [
        { id: "a", lane: 1, lanes: 1.2, y: 780, rig: "scale" },
        { id: "b", lane: 5.8, lanes: 1.2, y: 780, rig: "scale" },
        { id: "c", lane: 3.5, lanes: 1, y: 850, sinks: true },
      ],
      start: { x: laneX(1.5), y: 760 },
    },
    wards: [
      shield("blooms", "orchid", [110, 640], [290, 560], held(500, 640), [710, 560], [890, 640]),
      shield("rose", "sky", [120, 600], held(310, 670), twice(500, 560), held(690, 670), [880, 600]),
    ],
    hush: [1.8, 1.1],
    pace: 0.76,
    bars: 2,
    hp: 7,
    open: 7,
    meek: false,
    moves: ["saw", "halo", "swings"],
    fury: ["toss", "feint"],
    aloof: [
      [270, 300],
      [500, 270],
      [730, 300],
    ],
    spots: [
      [laneX(2.6), 600],
      [500, 520],
      [laneX(5.4), 600],
    ],
    mood: "three",
    theme: THEMES.three,
  },
  // The two sides of the room pull apart, each on its own pulley, and he comes straight down the middle of it.
  // There is a tune in this one, and it will be played to you first. From left to right to begin with.
  {
    corner: 2,
    layout: {
      slabs: [
        { id: "a", lane: 0, lanes: 1, y: 700, rig: "pulley" },
        { id: "b", lane: 7, lanes: 1, y: 700, rig: "pulley" },
        { id: "c", lane: 3, lanes: 2, y: 850, sinks: true },
      ],
      start: { x: laneX(0.5), y: 680 },
    },
    wards: [
      shield("chimes", "ice", tune(1, 250, 650), tune(2, 415, 570), tune(3, 585, 570), [750, 650]),
      shield("moons", "teal", [130, 560], tune(2, 310, 600), tune(1, 500, 690), tune(3, 690, 600), [870, 560]),
    ],
    hush: [2.2, 1.3],
    pace: 0.6,
    bars: 2,
    hp: 7,
    open: 6.9,
    meek: false,
    moves: ["stakes", "chorale", "skips"],
    fury: ["lunges"],
    aloof: [
      [260, 290],
      [500, 260],
      [740, 290],
    ],
    spots: [
      [laneX(2.4), 580],
      [500, 500],
      [laneX(5.6), 580],
    ],
    mood: "threeB",
    theme: THEMES.threeB,
  },
  // Nothing to stand on, to speak of. If you know the game by now you won't need it.
  {
    corner: 2,
    layout: {
      slabs: [{ id: "c", lane: 3.4, lanes: 1.2, y: 850, rig: "swing" }],
      start: { x: 500, y: 830 },
    },
    wards: [
      shield(
        "stars",
        "moon",
        swings([190, 640], 70, BELL_LAP.lastSwing),
        hat(350, 700),
        [500, 570],
        hat(650, 700),
        swings([810, 640], 70, BELL_LAP.lastSwing, 0.5)
      ),
      shield("stars", "lilac", twice(210, 640), held(405, 560), [595, 560], twice(790, 640)),
      shield(
        "stars",
        "rose",
        [110, 580],
        tune(2, 280, 640),
        round([500, 540], 120, BELL_LAP.lastRound, 0.75),
        tune(1, 500, 710),
        round([500, 540], 120, BELL_LAP.lastRound, 0.25),
        tune(3, 720, 640),
        [890, 580]
      ),
    ],
    hush: [1.8, 1.1],
    pace: 0.56,
    bars: 3,
    hp: 6,
    open: 7.2,
    meek: false,
    moves: ["volley", "halo", "skip", "swing"],
    fury: ["chorale", "feint"],
    // Strung across the corner his wheel is never in, to throw you back into the middle of things.
    hazards: [{ kind: "string", x: 735, y: 850, x1: 875, y1: 802, power: 1180 }],
    aloof: [
      [260, 290],
      [500, 260],
      [740, 290],
    ],
    spots: [
      [laneX(2.6), 560],
      [500, 640],
      [laneX(5.4), 560],
    ],
    mood: "threeC",
    theme: THEMES.threeC,
  },
];
