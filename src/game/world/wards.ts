import type { RGB } from "@/game/palette";
import { SCORE, type Mood } from "@/audio/score";
import { L, MAX_NOTES, R } from "@/game/tuning";

/**
 * Whatever is shut opens to bells. On the roads that is a door, or a ledge that isn't there yet; at the
 * corners it is him. There is one bell for each piece of the thing in the scene behind you, and ringing it
 * lights that piece and no other. It is never the same number twice running, nor the same thing.
 *
 * This is only where the pieces are. What they look like is in art/scenery/instruments.ts.
 */
export type Shape = "pipes" | "moons" | "lanterns" | "windows" | "harp" | "blooms" | "rose" | "chimes" | "stars" | "square";

export interface Ward {
  shape: Shape;
  n: number;
  /** What it lights up in. Never one of the four words. */
  hue: RGB;
  /** In a fight, where its bells hang, from the left: one to a piece, or to as many as it takes strikes. */
  bells: readonly Kind[];
}

export type At = readonly [number, number];

/** A bell of his, and what there is to it besides hitting it. */
export interface Kind {
  at: At;
  /** Swings, or goes round, as in bells/swinging.ts: how far each way along, and up and down, seconds there and back, and how far through that it begins. Both, and it goes round. */
  sway?: readonly [number, number, number, number];
  /** Wears a hat. From above you only meet the hat; from anywhere else it comes off. */
  cap?: boolean;
  /** Somebody is sitting on it. Who, and how they are got off it, is in court/minions.ts. */
  guard?: boolean;
  /** One of the tune, which only goes in order: first, second, third. */
  nth?: number;
  /** Strikes it takes, if that isn't one. It lights a piece for each. */
  hits?: number;
}

/** The colours light comes in. Red, amber and green mean something, so none of these is any of those. */
export const HUES = {
  ice: [132, 214, 255],
  lilac: [190, 164, 255],
  rose: [255, 170, 214],
  teal: [96, 224, 220],
  sky: [120, 158, 255],
  moon: [236, 232, 255],
  orchid: [226, 140, 255],
} as const satisfies Record<string, RGB>;

/**
 * How many more strikes a thing will take, by colour: white for one, like any other bell, then violet, then
 * blue. Bells and floors both wear one layer of paper for each.
 */
export const LEFT: readonly RGB[] = [HUES.moon, HUES.orchid, HUES.sky];
/** And how many petals there are to each of those layers. The one in the middle is only a bell. */
export const PETALS = [0, 6, 9] as const;

export const ward = (shape: Shape, n: number, hue: keyof typeof HUES): Ward => ({ shape, n, hue: HUES[hue], bells: [] });
/** One of his: as many pieces as there are strikes in its bells, because that is how many it takes. */
export function shield(shape: Shape, hue: keyof typeof HUES, ...set: (At | Kind)[]): Ward {
  const bells = set.map((b) => ("length" in b ? { at: b } : b));
  return { shape, n: bells.reduce((n, b) => n + (b.hits ?? 1), 0), hue: HUES[hue], bells };
}

/** The whole tune, on the first day and the last. */
export const EIGHT = ward("pipes", 8, "sky");

const W = R - L;
const hash = (i: number): number => Math.abs(Math.sin(i * 127.1 + 11.7) * 43758.5453) % 1;

/** How high note `i` stands: as high as it sounds. */
export const pitch = (mood: Mood, i: number): number => 640 - SCORE[mood].riff[i % 8] * 31 - (i >= 8 ? 40 : 0);

/** Around him, for the shapes that are drawn about a middle. */
export const HEART = { x: 500, y: 440 } as const;

/** Where each note goes, in the window. */
export function spots({ shape, n }: Ward, mood: Mood): [number, number][] {
  const across = (i: number) => L + ((i + 0.5) * W) / n;
  return Array.from({ length: n }, (_, i): [number, number] => {
    const u = (i + 0.5) / n;
    const y = pitch(mood, i);
    if (shape === "moons") return [across(i), 372 - Math.sin(u * Math.PI) * 170 + (hash(i) - 0.5) * 46];
    if (shape === "lanterns") return [across(i) + (hash(i + 3) - 0.5) * 26, 250 + (y - 300) * 0.62];
    if (shape === "chimes") return [across(i), 300 + (640 - y) * 0.62];
    if (shape === "rose")
      return [HEART.x + Math.cos(u * 2 * Math.PI - Math.PI / 2) * 205, HEART.y + Math.sin(u * 2 * Math.PI - Math.PI / 2) * 205];
    if (shape === "stars") {
      // Across and back, the way you draw a star without lifting the pen.
      const hop = n === 5 ? 2 : n === 7 ? 3 : n === 11 ? 4 : Math.max(1, Math.floor((n - 1) / 2));
      const a = ((i * hop) / n) * 2 * Math.PI - Math.PI / 2;
      return [HEART.x + Math.cos(a) * 330, HEART.y + Math.sin(a) * 300];
    }
    if (shape === "square")
      return (
        [
          [500, 250],
          [730, 480],
          [500, 710],
          [270, 480],
        ] as [number, number][]
      )[i % 4];
    return [across(i), y];
  });
}

/** A bell, and the piece that is its own. */
export interface Hung extends Kind {
  x: number;
  y: number;
  marks: readonly number[];
}

/** Which bell rings what. Counting from the left, both of them, so each is as near as it can be to its piece. */
export function rack(w: Ward, mood: Mood): Hung[] {
  const across = spots(w, mood)
    .map(([x, y], i) => ({ x, y, i }))
    .sort((a, b) => a.x - b.x || a.y - b.y);
  let k = 0;
  return w.bells.map((b) => ({ ...b, x: b.at[0], y: b.at[1], marks: across.slice(k, (k += b.hits ?? 1)).map((q) => q.i) }));
}

/** One number for each note, for anything that is kept per note. */
export const perNote = (): number[] => new Array<number>(MAX_NOTES).fill(0);

/** He counts out loud. It is the only thing he has ever been good at. */
export const NUMBER = ["None", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven"] as const;
