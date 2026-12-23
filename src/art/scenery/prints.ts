import { sheet } from "@/art/paper/pen";
import { GRAIN } from "./depths";
import { isles, pieces } from "./inkedAreas";
import { nothing, type Depth } from "./place";
import { PLACES } from "./places";
import { mint, press, sky } from "./printing";
import type { Theme } from "@/game/palette";

/** TEMP */

type Key = "sky" | Depth | number;

const SHEETS: readonly Key[] = ["sky", "deep", "far", "mid", "near", "front", "close"];

const keysOf = (th: Theme): Key[] => [...SHEETS, ...(PLACES.get(th)!.marks ?? []).map((_, i) => i)];

/** One sheet, and the pieces of it that have anything on them, in its own pixels. */
export interface Print {
  img: HTMLCanvasElement;
  parts: [number, number, number, number][];
  /** The same, cut only where there is nothing, for when it is stretched or leaning and a join would show. */
  isles: [number, number, number, number][];
}

const prints = new Map<Theme, Partial<Record<Key, Print>>>();

type Job = [Theme, Key];

let queue: Job[] = [];

/** The wrong size, now, and to be done again. */
let stale: Job[] = [];

const whole = (img: HTMLCanvasElement): Print => ({ img, parts: [[0, 0, img.width, img.height]], isles: [[0, 0, img.width, img.height]] });

function make([th, key]: Job): Print {
  if (key === "sky") return whole(sky(th));
  const place = PLACES.get(th)!;
  if (typeof key === "number") return whole(mint(th, place.marks![key]));
  if (place[key] === nothing) return { img: sheet(1, 1)[0], parts: [], isles: [] };
  const img = press(th, place, key);
  // A coarse one is laid all in one go: it is stretched, and joins in it would show.
  const apart = isles(img);
  return { img, parts: GRAIN[key] < 1 ? apart : pieces(img), isles: apart };
}

/**
 * Sheets are printed at exactly the size they will be seen, up to a point: that is sharpest, and laying
 * one down is then a copy and not a sum. While the window is being dragged about they are only stretched.
 */
export let scale = 1;

export let wanted = 0;

let settled = 0;

export function fit(to: number, here: Theme): void {
  if (to !== wanted) {
    wanted = to;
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

export function get(th: Theme, key: Key): Print {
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
  return (set[key] ??= make([th, key]));
}

/** Somewhere we are about to be. Printed a sheet at a time, while nobody is looking. */
export function prepare(...themes: readonly Theme[]): void {
  queue = themes.flatMap((th) =>
    keysOf(th)
      .filter((k) => !prints.get(th)?.[k])
      .map((k): Job => [th, k])
  );
}

export function printNext(): void {
  const job = queue.shift();
  if (job) get(...job);
}

/** Anything on the wall that is the wrong size. */
export function reprint(): boolean {
  const job = stale.shift();
  const set = job && prints.get(job[0]);
  if (set) set[job[1]] = make(job);
  return !!job;
}

/** Whole pixels only. */
export const snap = (v: number) => Math.round(v * wanted) / wanted;
