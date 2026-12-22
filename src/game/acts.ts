import type { Layout } from "./arena";
import type { Call } from "./foes";
import { THEMES, type Theme } from "./palette";
import type { Mood } from "./score";
import { FLOOR, laneX } from "./tuning";
import { ward, type Ward } from "./ward";

export type Move = "ring" | "rings" | "slam" | "slams" | "crash" | "lunge" | "lunges" | "organ" | "chorale" | "toss" | "storm" | "fan" | "feint" | "halo" | "spiral";

/** What each act sends, in order, and then round again from `from`. Fixtures are always there. */
export interface Court {
  fixtures: readonly Call[];
  waves: readonly (readonly Call[])[];
  from: number;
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
  /** His shields, in order and then round again. No two together take the same number. */
  wards: readonly Ward[];
  /** How quick he is here. */
  pace: number;
  /** How many times he has to be beaten down before he has had enough of the place. */
  bars: number;
  /** He opens with the first, then never does the same thing twice running. */
  moves: readonly Move[];
  /** And what he adds to that once a shield has been broken. */
  fury: readonly Move[];
  /** Where he comes within reach. */
  spots: readonly (readonly [number, number])[];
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
      bells: [
        { x: laneX(2), y: 540 },
        { x: laneX(6), y: 540 },
        { x: 500, y: 440 },
      ],
      start: { x: 212, y: FLOOR - 20 },
    },
    court: { fixtures: [], waves: [[["mote", 3]], [["mote", 5], ["mote", 1]], [["shell", 3]], [["shell", 5], ["mote", 2]]], from: 1 },
    wards: [ward("pipes", 4, "ice"), ward("lanterns", 6, "moon")],
    pace: 1,
    bars: 2,
    moves: ["ring", "slam", "lunge"],
    fury: ["crash", "fan"],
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
      bells: [
        { x: laneX(1), y: 640 },
        { x: laneX(7), y: 640 },
        { x: 500, y: 360 },
      ],
      start: { x: 126, y: FLOOR - 20 },
    },
    court: { fixtures: [["plumb", 2], ["plumb", 5]], waves: [[["mote", 3]], [["shell", 4], ["mote", 1]], [["mote", 6], ["mote", 1]]], from: 1 },
    wards: [ward("moons", 7, "lilac"), ward("chimes", 5, "teal")],
    pace: 1.06,
    bars: 2,
    moves: ["organ", "toss"],
    fury: ["feint", "rings"],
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
      bells: [
        { x: laneX(1), y: 620 },
        { x: laneX(3), y: 530 },
        { x: laneX(5.6), y: 430 },
        { x: laneX(7.4), y: 750 },
      ],
      start: { x: 126, y: FLOOR - 20 },
    },
    court: { fixtures: [], waves: [[["shell", 3], ["mote", 5]], [["spitter", 7], ["mote", 1]], [["shell", 2], ["shell", 5]]], from: 0 },
    wards: [ward("windows", 6, "moon"), ward("harp", 9, "rose")],
    pace: 0.9,
    bars: 2,
    moves: ["fan", "slams", "rings"],
    fury: ["feint", "crash"],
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
      bells: [
        { x: laneX(1), y: 640 },
        { x: laneX(7), y: 640 },
        { x: laneX(3), y: 690 },
        { x: laneX(5), y: 690 },
      ],
      start: { x: laneX(1.5), y: 760 },
    },
    court: { fixtures: [], waves: [[["mote", 2], ["mote", 5]], [["twins", 4]], [["mote", 6], ["mote", 1]]], from: 0 },
    wards: [ward("blooms", 5, "orchid"), ward("rose", 8, "sky")],
    pace: 1.04,
    bars: 2,
    moves: ["spiral", "halo"],
    fury: ["toss", "rings"],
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
      bells: [
        { x: laneX(2), y: 570 },
        { x: 500, y: 700 },
        { x: laneX(6), y: 570 },
      ],
      start: { x: laneX(0.5), y: 680 },
    },
    court: { fixtures: [["plumb", 0], ["plumb", 7]], waves: [[["mote", 3]], [["spitter", 6], ["mote", 2]], [["shell", 3], ["mote", 5]]], from: 1 },
    wards: [ward("chimes", 7, "ice"), ward("moons", 10, "teal")],
    pace: 1.3,
    bars: 2,
    moves: ["chorale", "lunges"],
    fury: ["crash", "storm"],
    spots: [[laneX(2.4), 580], [500, 500], [laneX(5.6), 580]],
    mood: "threeB",
    theme: THEMES.threeB,
  },
  // Nothing to stand on, to speak of. If you know the game by now you won't need it.
  {
    corner: 2,
    layout: {
      slabs: [{ id: "c", lane: 3.5, lanes: 1, y: 870, sinks: true }],
      bells: [
        { x: laneX(1.2), y: 630 },
        { x: laneX(2.8), y: 715 },
        { x: 500, y: 570 },
        { x: laneX(5.2), y: 715 },
        { x: laneX(6.8), y: 630 },
      ],
      start: { x: 500, y: 850 },
    },
    court: { fixtures: [], waves: [[["mote", 1], ["mote", 6]], [["mote", 3], ["mote", 5], ["mote", 0]]], from: 0 },
    wards: [ward("stars", 5, "moon"), ward("stars", 7, "lilac"), ward("stars", 11, "rose")],
    pace: 0.98,
    bars: 3,
    moves: ["storm", "halo", "spiral"],
    fury: ["lunges", "chorale", "feint"],
    spots: [[laneX(2.6), 560], [500, 640], [laneX(5.4), 560]],
    mood: "threeC",
    theme: THEMES.threeC,
  },
];
