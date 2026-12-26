import type { Mood } from "@/audio/score";
import type { Game } from "@/game/game";
import type { Theme } from "@/game/palette";
import { CELL, LANE_W, PLAYER } from "@/game/tuning";
import { LEDGE_H, slab, type Slab } from "@/game/world/ground";
import { THORN, type Thorns, type Way } from "@/game/world/thorns";
import { makeBrad, type Brad } from "./brads";
import type { Side, Sided, Where } from "./side";
import { FACES, type FaceId } from "./faces";
import { progress } from "./progress";
import { Gate } from "./things/gate";
import { Offcut } from "./things/offcut";
import type { Thing } from "./things/thing";

/**
 * How a room is written down: a picture of it in letters, a letter to a body's width.
 *
 *   #  card, right through      F  only on the front      B  only on the back
 *   =  a ledge you can jump up through, both sides        f  front      b  back
 *   x  thorns, growing out of whatever solid is next to them, and on the side of the page that is on
 *   o  a brad, both sides       p  front      q  back
 *   a  somewhere to be put back to, on the ground under it
 *   c  an offcut, a little off the way through
 *   S  where you come in, which is one of those as well
 *   1-9  the way out to somewhere else, by the number it has in `exits`
 *
 * Any other letter is a mark, for the things in the room to be hung from. The outside column at each side and the top row are
 * under the frame of the window. Nothing in the picture of a room is ever a surprise: what is on the other side is always drawn.
 */
export interface RoomPlan {
  id: string;
  theme: Theme;
  mood: Mood;
  map: readonly string[];
  /**
   * The page was folded down its middle while it was wet. Then the picture is only of the front, and what there is on the left
   * in front is on the right behind.
   */
  folded?: true;
  /** Which room each number goes to. `boss` is who lives at the end, and `bottom` is home. */
  exits: Readonly<Record<string, string>>;
  /** Whatever moves in it. */
  things?: (r: Room) => Thing[];
}

/** Which face each way out of the bottom goes to. */
const FACE_AT: Readonly<Record<string, FaceId>> = {
  "1": "corrugate",
  "2": "workbasket",
  "3": "board",
  "4": "spill",
  "5": "post",
  "6": "lid",
};

/** One rectangle of card. If it is `bare`, what it belongs to draws it, and it isn't card. */
export type Leaf = Sided<Slab> & { bare?: true };
export type Spines = Sided<Thorns>;

export interface Spot {
  x: number;
  y: number;
}
/** Where you are put back to: standing here. */
export interface Anchor extends Spot {
  n: number;
}
export interface Exit {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  to: string;
  key: string;
}

const SOLID: Readonly<Record<string, Where>> = { "#": "both", F: "front", B: "back" };
const LEDGE: Readonly<Record<string, Where>> = { "=": "both", f: "front", b: "back" };
const BRAD: Readonly<Record<string, Where>> = { o: "both", p: "front", q: "back" };
const KNOWN = new Set([..." .xacS123456789", ...Object.keys(SOLID), ...Object.keys(LEDGE), ...Object.keys(BRAD)]);

/** A room that has been read, and everything in it as it is when you come in. */
export class Room {
  readonly wide: number;
  readonly high: number;
  readonly leaves: Leaf[] = [];
  readonly spines: Spines[] = [];
  readonly brads: Brad[] = [];
  readonly anchors: Anchor[] = [];
  readonly exits: Exit[] = [];
  readonly things: Thing[];
  private readonly cells: string[][];
  /** The picture being read, and which side of the page it is of, if that is only one of them. */
  private look: string[][];
  private of: Side | null = null;

  constructor(
    readonly plan: RoomPlan,
    readonly g: Game,
    /** Which room you have come in from, for whatever has to have been done already if you are on your way back. */
    readonly from?: string
  ) {
    const n = Math.max(...plan.map.map((r) => r.length));
    this.cells = plan.map.map((r) => [...r.padEnd(n, " ")]);
    [this.wide, this.high] = [n * CELL, this.cells.length * CELL];
    this.look = this.cells;
    for (const of of plan.folded ? ([null, "front", "back"] as const) : [null]) {
      this.of = of;
      if (of) this.look = of === "front" ? this.cells : this.cells.map((r) => [...r].reverse());
      this.readSolids();
      this.readLedges();
      this.readThorns();
    }
    this.each((c, x, y) => {
      if (BRAD[c]) this.brads.push(makeBrad(x, y, BRAD[c]));
      if (c === "a" || c === "S") this.anchors.push({ x, y: y + CELL / 2 - PLAYER.half, n: this.anchors.length });
    });
    this.readExits();
    const cuts = this.at("c").map((p, i) => new Offcut(g, `${plan.id}.${i}`, p));
    this.things = [...this.gates(), ...(plan.things?.(this) ?? []), ...cuts];
    for (const t of this.things) this.leaves.push(...(t.leaves ?? []));
  }

  /** A flap over every way out that goes to one of the faces, whether or not it is open. */
  private gates(): Gate[] {
    if (this.plan.id !== "bottom") return [];
    const won = progress.now.won.length;
    return this.exits.map((e) => {
      const lets = progress.opens(e.to);
      const face = FACES.find((f) => f.rooms[0].id === e.to);
      // The first is always open. The next four open together, and the last by itself.
      const news = progress.news && face !== FACES[0] && won === (face?.id === "lid" ? 5 : 1);
      return new Gate(this.g, e, FACE_AT[e.key], lets, news);
    });
  }

  /**
   * What is here. On a folded page, what is the same on both sides is read first, once; and then each side, for what is only on
   * that one.
   */
  private cell(i: number, j: number): string {
    const c = this.look[j]?.[i] ?? " ";
    if (!this.plan.folded) return c;
    const twice = c === this.look[j]?.[this.look[j].length - 1 - i];
    return twice === !this.of ? c : " ";
  }

  /** The side of the page that something is on, going by its letter. */
  private sided(w: Where): Where {
    return this.of ?? w;
  }

  /** Every letter in it, and the middle of where that is. */
  private each(see: (c: string, x: number, y: number) => void): void {
    this.cells.forEach((row, j) => row.forEach((c, i) => see(c, (i + 0.5) * CELL, (j + 0.5) * CELL)));
  }

  /** The middle of everywhere this letter is, from the top, left to right. */
  at = (mark: string): Spot[] => {
    const all: Spot[] = [];
    this.each((c, x, y) => c === mark && all.push({ x, y }));
    return all;
  };

  /** The first of those. */
  mark = (m: string): Spot => {
    const [it] = this.at(m);
    if (!it) throw new Error(`There is no ${m} in ${this.plan.id}.`);
    return it;
  };

  /** Where you come in: where it says, or by the way out that goes back to where you have come from. */
  start(from?: string): Spot {
    // At the bottom of the box, and not all the way down to it again: beside whoever is there.
    if (from === "again") {
      const him = this.at("r")[0];
      if (him) return [...this.anchors].sort((a, b) => Math.hypot(a.x - him.x, a.y - him.y) - Math.hypot(b.x - him.x, b.y - him.y))[0];
    }
    const door = this.exits.find((e) => e.to === from);
    const near = (p: Spot) => (door ? Math.hypot(p.x - (door.x0 + door.x1) / 2, p.y - (door.y0 + door.y1) / 2) : 0);
    const [s] = door
      ? [...this.anchors].sort((a, b) => near(a) - near(b))
      : this.at("S").map((p) => ({ ...p, y: p.y + CELL / 2 - PLAYER.half }));
    return s ?? this.anchors[0] ?? { x: this.wide / 2, y: 200 };
  }

  /** As few rectangles as will do it: along as far as it goes, and then down for as long as all of that does. */
  private readSolids(): void {
    const taken = new Set<string>();
    this.look.forEach((row, j) =>
      row.forEach((_, i) => {
        const c = this.cell(i, j);
        const side = SOLID[c] && this.sided(SOLID[c]);
        if (!side || taken.has(`${i},${j}`)) return;
        const free = (x: number, y: number) => this.cell(x, y) === c && !taken.has(`${x},${y}`);
        let w = 1;
        while (free(i + w, j)) w++;
        let h = 1;
        while (Array.from({ length: w }, (_, k) => k).every((k) => free(i + k, j + h))) h++;
        for (let y = j; y < j + h; y++) for (let x = i; x < i + w; x++) taken.add(`${x},${y}`);
        this.leaves.push({ ...slab(`c${i}.${j}`, "here", true, i * CELL, j * CELL, w * CELL, h * CELL), side });
      })
    );
  }

  private readLedges(): void {
    this.runs(
      (c) => c in LEDGE,
      (c, i, j, n) =>
        this.leaves.push({ ...slab(`l${i}.${j}`, "here", false, i * CELL, j * CELL, n * CELL, LEDGE_H), side: this.sided(LEDGE[c]) })
    );
  }

  /** Everything the same in a row, all at once. */
  private runs(of: (c: string, i: number, j: number) => unknown, see: (c: string, i: number, j: number, n: number) => void): void {
    this.look.forEach((all, j) => {
      const row = all.map((_, i) => this.cell(i, j));
      for (let i = 0; i < row.length; i++) {
        const kind = of(row[i], i, j);
        if (!kind) continue;
        const from = i;
        while (i + 1 < row.length && row[i + 1] === row[from] && of(row[i + 1], i + 1, j) === kind) i++;
        see(row[from], from, j, i - from + 1);
      }
    });
  }

  private readThorns(): void {
    const roots = [
      ["u", 0, 1],
      ["d", 0, -1],
      ["r", -1, 0],
      ["l", 1, 0],
    ] as const;
    /** Which way they point here, and what they grow on. */
    const under = (i: number, j: number): Where | undefined => SOLID[this.look[j]?.[i]];
    const root = (i: number, j: number) => {
      const on = (r: (typeof roots)[number]) => under(i + r[1], j + r[2]);
      // On whatever is there on both sides, before anything that is only on one.
      return roots.find((r) => on(r) === "both") ?? roots.find(on);
    };
    const what = (c: string, i: number, j: number) => {
      const r = c === "x" && root(i, j);
      return r ? r[0] + under(i + r[1], j + r[2]) : null;
    };
    this.runs(what, (_, i, j, n) => {
      const [way, dx, dy] = root(i, j)!;
      const side = this.sided(under(i + dx, j + dy)!);
      const add = (x: number, y: number, w: number, h: number) => this.spines.push({ x, y, w, h, way: way as Way, side });
      if (way === "u") add(i * CELL, (j + 1) * CELL - THORN, n * CELL, THORN);
      else if (way === "d") add(i * CELL, j * CELL, n * CELL, THORN);
      else for (let k = i; k < i + n; k++) add(way === "r" ? k * CELL : (k + 1) * CELL - THORN, j * CELL, THORN, CELL);
    });
    // Up the side of something they are one long row, and not a row to each letter.
    const up = this.spines.filter((s) => s.way === "l" || s.way === "r").sort((a, b) => a.x - b.x || a.y - b.y);
    for (let k = 1; k < up.length; k++) {
      const [a, b] = [up[k - 1], up[k]];
      if (a.x !== b.x || a.way !== b.way || a.side !== b.side || a.y + a.h !== b.y) continue;
      [b.y, b.h, a.h] = [a.y, a.h + b.h, 0];
    }
    const whole = this.spines.filter((s) => s.h > 0);
    this.spines.length = 0;
    this.spines.push(...whole);
  }

  /** A way out is as large as its numbers are, taken together. */
  private readExits(): void {
    for (const [key, to] of Object.entries(this.plan.exits)) {
      const all = this.at(key);
      if (!all.length) continue;
      const [xs, ys] = [all.map((p) => p.x), all.map((p) => p.y)];
      const h = CELL / 2;
      this.exits.push({ x0: Math.min(...xs) - h, x1: Math.max(...xs) + h, y0: Math.min(...ys) - h, y1: Math.max(...ys) + h, to, key });
    }
  }

  /** Letters that nothing in the room asked for are mistakes. For the bots. */
  strays(used: string): string[] {
    const odd = new Set<string>();
    this.each((c) => !KNOWN.has(c) && !used.includes(c) && odd.add(c));
    return [...odd];
  }
}

/** How many letters go in a lane of the window, for anybody who thinks in those. */
export const PER_LANE = LANE_W / CELL;
