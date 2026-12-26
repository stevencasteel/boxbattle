/**
 * The printed sheets, kept: which of them exist, at what size, and when to print the next. Each is printed once and
 * then only copied. It is done before anyone needs it, one sheet a frame, while there is something else to look at.
 */

import { newCanvas } from "@/art/paper/pen";
import type { Game } from "@/game/game";
import { THEMES, type Theme } from "@/game/palette";
import { SIZE } from "@/game/tuning";
import { FIGHTS } from "@/game/world/fights";
import { ROADS } from "@/game/world/roads/roads";
import type { Depth } from "./depths";
import { inkedTiles, islands, type Area } from "./inkedAreas";
import { blank } from "./place";
import { PLACES } from "./places";
import { printMark, printSheet, printSky } from "./printing";

/** One sheet, and the parts of it that have anything on them, in its own pixels. */
export interface Print {
  /** Only as much of the sheet as has anything on it. */
  img: HTMLCanvasElement;
  /** How wide the whole sheet is, and where in it `img` begins. */
  width: number;
  left: number;
  top: number;
  /** Edge to edge, for when it lies square to the window. */
  tiles: readonly Area[];
  /** Cut only where there is nothing, for when it is stretched or leaning. */
  islands: readonly Area[];
}

/** The sky, a sheet, or whichever of the marks along a road. */
type Key = "sky" | Depth | number;
const SHEETS: readonly Key[] = ["sky", "deep", "far", "mid", "near", "front", "close"];
const keysOf = (th: Theme): Key[] => [...SHEETS, ...(PLACES.get(th)!.marks ?? []).map((_, i) => i)];

const prints = new Map<Theme, Partial<Record<Key, Print>>>();
type Job = readonly [Theme, Key];
/** Still to be printed. */
let queue: Job[] = [];
/** Printed, but at the wrong size. */
let stale: Job[] = [];

/** How many pixels there are to a unit, in the window and on the sheets. */
let pixels = 0;
let scale = 1;
/** Frames since the window was last a different size. */
let settled = 0;

/** To whole pixels of the window. */
export const snap = (v: number): number => Math.round(v * pixels) / pixels;
/** Is it exactly the size it will be seen? Then laying it down is a copy, and not a sum. */
export const isExact = (p: Print): boolean => Math.abs(p.width - SIZE * pixels) <= 0.5;

// --- making one --------------------------------------------------------------------------------------------------

const whole = (img: HTMLCanvasElement): Print => {
  const all: Area[] = [[0, 0, img.width, img.height]];
  return { img, width: img.width, left: 0, top: 0, tiles: all, islands: all };
};
const NONE: Print = { img: newCanvas(1, 1)[0], width: 1, left: 0, top: 0, tiles: [], islands: [] };

/** Blown up to the size it will be seen, so that it isn't done again every frame. */
function enlarged(img: HTMLCanvasElement, k: number): HTMLCanvasElement {
  const [c, q] = newCanvas(img.width * k, img.height * k);
  q.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

/** Without whatever is empty all round it, which there is a good deal of. */
function trimmed(img: HTMLCanvasElement, tiles: readonly Area[], isles: readonly Area[]): Print {
  const { width } = img;
  if (!tiles.length) return NONE;
  const left = Math.min(...tiles.map(([x]) => x));
  const top = Math.min(...tiles.map(([, y]) => y));
  const right = Math.max(...tiles.map(([x, , w]) => x + w));
  const bottom = Math.max(...tiles.map(([, y, , h]) => y + h));
  const within = ([x, y, w, h]: Area): Area => {
    const [x0, y0] = [Math.max(left, x), Math.max(top, y)];
    return [x0, y0, Math.min(right, x + w) - x0, Math.min(bottom, y + h) - y0];
  };
  const [c, q] = newCanvas(right - left, bottom - top);
  q.drawImage(img, -left, -top);
  return { img: c, width, left, top, tiles, islands: isles.map(within) };
}

/** How many sheets have been printed so far. A frame with one in it is longer than the rest, and says nothing about the machine. */
export let printed = 0;

function print([th, key]: Job): Print {
  printed++;
  if (key === "sky") return whole(printSky(th, scale));
  const place = PLACES.get(th)!;
  if (typeof key === "number") return whole(printMark(th, place.marks![key], scale));
  if (place[key] === blank) return NONE;
  const raw = printSheet(th, place, key, scale);
  // The closest is only a few smudges, and one that turns has to be stretched whatever size it is.
  const coarse = Math.abs(raw.width - SIZE * scale) > 1;
  const img = coarse && key === "deep" && !place.rock ? enlarged(raw, (SIZE * scale) / raw.width) : raw;
  return trimmed(img, inkedTiles(img), islands(img));
}

/** One of them, printed now if it has to be. */
export function printOf(th: Theme, key: Key): Print {
  let set = prints.get(th);
  if (!set) {
    set = {};
    prints.set(th, set);
    // Two places at a time is as many as you can see, and there are one or two to come.
    for (const old of prints.keys()) {
      if (prints.size <= (scale > 1.25 ? 3 : 4)) break;
      prints.delete(old);
    }
  }
  return (set[key] ??= print([th, key]));
}

// --- and when ----------------------------------------------------------------------------------------------------

/**
 * Called every frame with how big the window is. Sheets are printed at exactly the size they will be seen, up to a
 * point. While the window is being dragged about they are only stretched.
 */
export function fitPrints(to: number, here: Theme): void {
  if (to !== pixels) {
    pixels = to;
    settled = prints.size ? 0 : 99;
  }
  const next = Math.min(1.5, Math.max(0.4, to));
  if (next === scale || ++settled < 20) return;
  scale = next;
  for (const th of prints.keys()) if (th !== here) prints.delete(th);
  const had = prints.get(here) ?? {};
  stale = keysOf(here)
    .filter((k) => had[k])
    .map((k): Job => [here, k]);
}

/** Every place, in the order you come to them. */
const ORDER: readonly Theme[] = [
  THEMES.light,
  ...FIGHTS.flatMap((a, i) => [a.theme, ...(FIGHTS[i + 1]?.corner === a.corner ? [] : ROADS[a.corner].themes)]),
];
/** The next two. */
function after(th: Theme): Theme[] {
  const i = ORDER.indexOf(th);
  return i < 0 ? [] : [...new Set(ORDER.slice(i + 1, i + 3))].filter((t) => t !== th);
}

/** What somebody who isn't on that list has said comes next. */
let asked: readonly Theme[] = [];
let queuedFor: Theme | null = null;
let frames = 0;

/**
 * For anywhere the list above doesn't go, like the inside of the box: these are the places to come, the nearest first.
 * They are printed one sheet at a time in the quiet moments, after the one you are in, and until something else is asked
 * for. More than two would only push each other out again. None at all goes back to the list.
 */
export function printNext(themes: readonly Theme[]): void {
  if (themes.length === asked.length && themes.every((t, i) => t === asked[i])) return;
  asked = themes.slice(0, 2);
  queuedFor = null;
}

/** When there is something else to look at, or nothing going on. Anywhere else a sheet waits until the world holds its breath. */
const QUIET: readonly string[] = ["title", "intro", "turn", "dead", "ending", "home", "done"];
/** Inside the box you may stop and look for as long as you like. Frames of standing still before it is taken as quiet. */
const STOPPED = 45;
let still = 0;
let [stoodX, stoodY] = [0, 0];
function standing({ scene, player: p }: Game): boolean {
  still = scene === "inside" && p.x === stoodX && p.y === stoodY ? still + 1 : 0;
  [stoodX, stoodY] = [p.x, p.y];
  return still > STOPPED;
}

/** Called every frame: at most one sheet is printed, and in the middle of anything, only while the world holds its breath or you have stopped. */
export function printAhead(g: Game): void {
  const stopped = standing(g);
  if (g.backdrop.theme !== queuedFor) {
    queuedFor = g.backdrop.theme;
    const next = asked.length ? asked.filter((th) => th !== queuedFor) : after(queuedFor);
    queue = [queuedFor, ...next].flatMap((th) =>
      keysOf(th)
        .filter((k) => !prints.get(th)?.[k])
        .map((k): Job => [th, k])
    );
  }
  frames++;
  if (frames % 3 === 0 && stale.length) {
    const job = stale.shift()!;
    const set = prints.get(job[0]);
    if (set) set[job[1]] = print(job);
    queuedFor = null;
    return;
  }
  if (stopped || QUIET.includes(g.scene) ? frames % 4 : !g.clock.held) return;
  const job = queue.shift();
  if (job) printOf(...job);
}
