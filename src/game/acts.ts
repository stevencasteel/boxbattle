import type { Layout } from "./arena";
import type { Call } from "./foes";
import { THEMES, type Theme } from "./palette";
import type { Mood } from "./score";
import { FLOOR, laneX } from "./tuning";
import { shield, type At, type Ward } from "./ward";

export type Move = "ring" | "rings" | "slam" | "slams" | "crash" | "lunge" | "lunges" | "organ" | "chorale" | "toss" | "storm" | "fan" | "feint" | "halo" | "spiral";

/** What each act sends, in order, and then round again from `from`. Fixtures are always there. */
export interface Court {
  fixtures: readonly Call[];
  waves: readonly (readonly Call[])[];
  from: number;
  /** Seconds between one lot being finished with and the next. */
  lull: number;
}

/**
 * One fight. Win it and none of this is here any more: the ground, the company, what he does, the colour
 * of the air and the time signature all belong to the act.
 */
export interface Act {
  /** Which corner of the world this happens in, and so how many points he has. */
  corner: 0 | 1 | 2;
  layout: Layout;
  court: Court;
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

export const ACTS: readonly Act[] = [
  // Five points. There is still plenty of floor.
  {
    corner: 0,
    layout: {
      slabs: [
        { id: "fl", solid: true, lane: 0, lanes: 3, y: FLOOR },
        { id: "fr", solid: true, lane: 5, lanes: 3, y: FLOOR },
        { id: "a", lane: 0, lanes: 1, y: 650 },
        { id: "b", lane: 7, lanes: 1, y: 650 },
        { id: "c", lane: 3, lanes: 2, y: 775 },
      ],
      start: { x: 212, y: FLOOR - 20 },
    },
    court: { fixtures: [], waves: [[["mote", 3]], [["shell", 5]], [["mote", 5]]], from: 0, lull: 6 },
    wards: [shield("pipes", "ice", [212, 690], [405, 590], [595, 590], [788, 690]), shield("lanterns", "moon", [200, 600], [350, 680], [500, 560], [650, 680], [800, 600])],
    hush: null,
    pace: 0.8,
    bars: 2,
    hp: 8,
    moves: ["ring", "slam"],
    fury: ["lunge", "fan"],
    aloof: [[300, 270], [500, 250], [700, 270]],
    spots: [[laneX(1.8), 640], [500, 580], [laneX(6.2), 640]],
    mood: "one",
    theme: THEMES.one,
  },
  // Seven. The floor is mostly hole, the ledges won't keep still, and he has found the organ.
  {
    corner: 1,
    layout: {
      slabs: [
        { id: "fl", solid: true, lane: 0, lanes: 1.5, y: FLOOR },
        { id: "fr", solid: true, lane: 6.5, lanes: 1.5, y: FLOOR },
        { id: "a", lane: 2, lanes: 1, y: 775, glide: 58 },
        { id: "b", lane: 5, lanes: 1, y: 775, glide: -58 },
        { id: "c", lane: 3.5, lanes: 1, y: 650 },
      ],
      start: { x: 126, y: FLOOR - 20 },
    },
    court: { fixtures: [["plumb", 2], ["plumb", 5]], waves: [[["mote", 3]], [["shell", 4], ["mote", 1]], [["mote", 6], ["mote", 1]]], from: 1, lull: 3 },
    wards: [shield("moons", "lilac", [110, 680], [265, 610], [415, 520], [585, 520], [735, 610], [890, 680]), shield("chimes", "teal", [126, 560], [313, 640], [500, 500], [687, 640], [874, 560])],
    hush: [2, 1.2],
    pace: 0.84,
    bars: 2,
    hp: 8,
    moves: ["organ", "toss"],
    fury: ["feint", "rings"],
    aloof: [[260, 300], [500, 260], [740, 300]],
    spots: [[laneX(2), 600], [500, 470], [laneX(6), 600]],
    mood: "two",
    theme: THEMES.two,
  },
  // Still seven, but the room has tipped over: stairs up to the right, and someone shooting down them.
  {
    corner: 1,
    layout: {
      slabs: [
        { id: "fl", solid: true, lane: 0, lanes: 2, y: FLOOR },
        { id: "fr", solid: true, lane: 7, lanes: 1, y: FLOOR },
        { id: "a", lane: 2.4, lanes: 1, y: 780 },
        { id: "c", lane: 4.2, lanes: 1, y: 670 },
        { id: "b", lane: 6, lanes: 1, y: 560 },
      ],
      start: { x: 126, y: FLOOR - 20 },
    },
    court: { fixtures: [], waves: [[["shell", 3], ["mote", 5]], [["spitter", 7], ["mote", 1]], [["shell", 2], ["shell", 5]]], from: 0, lull: 2.5 },
    wards: [shield("windows", "moon", [150, 690], [330, 640], [500, 560], [680, 470], [885, 600]), shield("harp", "rose", [100, 640], [235, 560], [372, 640], [500, 550], [630, 460], [770, 420], [900, 550])],
    hush: [1.7, 1],
    pace: 0.8,
    bars: 2,
    hp: 8,
    moves: ["fan", "slams", "rings"],
    fury: ["feint", "crash"],
    aloof: [[250, 300], [450, 260], [700, 230]],
    spots: [[laneX(2), 620], [laneX(3.9), 540], [laneX(5.6), 480]],
    mood: "twoB",
    theme: THEMES.twoB,
  },
  // Eleven. No floor. What is left goes under if you stay.
  {
    corner: 2,
    layout: {
      slabs: [
        { id: "a", lane: 1, lanes: 1, y: 780, sinks: true },
        { id: "b", lane: 6, lanes: 1, y: 780, sinks: true },
        { id: "c", lane: 3.5, lanes: 1, y: 850, sinks: true },
      ],
      start: { x: laneX(1.5), y: 760 },
    },
    court: { fixtures: [], waves: [[["mote", 2], ["mote", 5]], [["twins", 4]], [["mote", 6], ["mote", 1]]], from: 0, lull: 2 },
    wards: [shield("blooms", "orchid", [100, 640], [265, 560], [420, 650], [580, 650], [735, 560], [900, 640]), shield("rose", "sky", [120, 610], [310, 680], [500, 560], [690, 680], [880, 610])],
    hush: [1.5, 0.9],
    pace: 0.92,
    bars: 2,
    hp: 9,
    moves: ["spiral", "halo"],
    fury: ["toss", "rings"],
    aloof: [[270, 300], [500, 270], [730, 300]],
    spots: [[laneX(2.6), 600], [500, 520], [laneX(5.4), 600]],
    mood: "three",
    theme: THEMES.three,
  },
  // The two sides of the room pull apart, and he comes straight down the middle of it.
  {
    corner: 2,
    layout: {
      slabs: [
        { id: "a", lane: 0, lanes: 1, y: 700, sinks: true },
        { id: "b", lane: 7, lanes: 1, y: 700, sinks: true },
        { id: "c", lane: 3, lanes: 2, y: 850, sinks: true },
      ],
      start: { x: laneX(0.5), y: 680 },
    },
    court: { fixtures: [["plumb", 0], ["plumb", 7]], waves: [[["mote", 3]], [["spitter", 6], ["mote", 2]], [["shell", 3], ["mote", 5]]], from: 1, lull: 2 },
    wards: [shield("chimes", "ice", [200, 590], [330, 690], [440, 570], [560, 570], [670, 690], [800, 590]), shield("moons", "teal", [110, 540], [235, 620], [365, 690], [500, 600], [635, 690], [765, 620], [890, 540])],
    hush: [1.3, 0.8],
    pace: 0.88,
    bars: 2,
    hp: 9,
    moves: ["chorale", "lunges"],
    fury: ["crash", "storm"],
    aloof: [[260, 290], [500, 260], [740, 290]],
    spots: [[laneX(2.4), 580], [500, 500], [laneX(5.6), 580]],
    mood: "threeB",
    theme: THEMES.threeB,
  },
  // Nothing to stand on, to speak of. If you know the game by now you won't need it.
  {
    corner: 2,
    layout: {
      slabs: [{ id: "c", lane: 3.5, lanes: 1, y: 870, sinks: true }],
      start: { x: 500, y: 850 },
    },
    court: { fixtures: [], waves: [[["mote", 1], ["mote", 6]], [["mote", 3], ["mote", 5], ["mote", 0]]], from: 0, lull: 2 },
    wards: [
      shield("stars", "moon", [178, 630], [350, 710], [500, 570], [650, 710], [822, 630]),
      shield("stars", "lilac", [120, 600], [240, 690], [370, 600], [500, 700], [630, 600], [760, 690], [880, 600]),
      shield("stars", "rose", [110, 580], [215, 670], [325, 590], [440, 690], [560, 690], [675, 590], [785, 670], [890, 580]),
    ],
    hush: [1.1, 0.8],
    pace: 0.8,
    bars: 3,
    hp: 8,
    moves: ["storm", "halo", "spiral"],
    fury: ["lunges", "chorale", "feint"],
    aloof: [[260, 290], [500, 260], [740, 290]],
    spots: [[laneX(2.6), 560], [500, 640], [laneX(5.4), 560]],
    mood: "threeC",
    theme: THEMES.threeC,
  },
];
