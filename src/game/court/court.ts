import { DT } from "@/engine/time";
import type { Game } from "@/game/game";
import { RED } from "@/game/palette";
import { letGo } from "./minions/crane";
import { atEase, type Minion } from "./minions/minion";
import { BIRTH, perch, stepMinion, summon, type MinionKind } from "./minions/minions";
import type { Track } from "./solids/solid";
import { SOLIDS, type SolidKind } from "./solids/solids";

/** Who comes, which lane they come to, and so on. */
type Call = readonly [MinionKind | SolidKind, number];

/** What each fight sends, in order, and then round again. Whoever is to sit on a bell is sent by the bell. */
interface Company {
  waves: readonly (readonly Call[])[];
  /** Seconds between one lot being finished with and the next. */
  lull: number;
  /** Where there is room for solids to go about. */
  track?: Track;
}

/**
 * One for each fight. The first has nobody in it: there is enough to learn. All the animals are in the two after
 * that, somebody new at a time. Then he has no more use for them, but for the cranes, and folds solids instead: one at
 * a time, since there is only the one thread, and each with more sides to it than the last, until there are no more.
 */
const COMPANIES: readonly Company[] = [
  { waves: [], lull: 0 },
  { waves: [[["frog", 6]], [["pinwheel", 1]], [["frog", 1]]], lull: 4.5 },
  { waves: [[["dart", 5]], [["dolls", 5]], [["frog", 1]], [["dart", 6]], [["pinwheel", 7]]], lull: 4.5 },
  { waves: [[["tetrahedron", 2]], [["cube", 5]]], lull: 3, track: { x0: 306, x1: 694, y: 768 } },
  { waves: [[["octahedron", 5]], [["dodecahedron", 1]]], lull: 4.5, track: { x0: 170, x1: 830, y: 788 } },
  { waves: [[["icosahedron", 1]]], lull: 4, track: { x0: 84, x1: 410, y: 800 } },
];

const isSolid = (kind: MinionKind | SolidKind): kind is SolidKind => kind in SOLIDS;

/** Everybody he has out, and who is sent next and when. They come in acts: never the next until this one is finished with. */
export class Court {
  minions: Minion[] = [];
  /** Seconds before anybody else may come, and which lot of them it will be. */
  private rest = 0;
  private wave = 0;
  /** How things stood last tick: how many edges you had, and whether he was open. */
  private edges = 4;
  private wasOpen = false;

  constructor(private readonly g: Game) {}

  clear(): void {
    this.minions.length = this.wave = 0;
  }

  /** A fight has started, and nobody joins in for this long. */
  begin(rest: number): void {
    this.rest = rest;
    this.wave = 0;
  }

  update(): void {
    const { player, shield } = this.g;
    const hurt = player.edgeCount < this.edges;
    const opened = shield.exposed && !this.wasOpen;
    [this.edges, this.wasOpen] = [player.edgeCount, shield.exposed];
    if (hurt || opened) this.minions.forEach((f) => this.react(f, hurt));
    for (const f of this.minions) stepMinion(this.g, f, DT);
    this.minions = this.minions.filter((f) => f.alive);
  }

  /** That went well, or it didn't. Only from those with nothing better to do: nothing gets in the way of a warning. */
  private react(f: Minion, well: boolean): void {
    if (f.age < BIRTH || !atEase(f)) return;
    [f.glee, f.worry] = well ? [0.9, 0] : [0, 1.3];
    f.sqV += well ? -5 : 5;
  }

  /** Somebody for every bell that wants sitting on, and then the next lot, if it is time. */
  muster(): void {
    const { fight, arena, king, solids, shield } = this.g;
    if (!shield.exposed)
      for (const b of arena.bells)
        if (b.guard && !b.going && b.born >= 1 && !b.to && !this.minions.some((f) => f.bell === b)) perch(this.g, b);
    this.rest -= DT;
    const { waves, lull, track } = COMPANIES[fight];
    if (!waves.length || this.rest > 0 || king.pipes.length || this.minions.some((f) => f.kind !== "crane")) return;
    this.rest = lull;
    // Nor anything while there is something of his still lying about.
    if (solids.busy || solids.hypercube.due) return;
    for (const [kind, lane] of waves[this.wave]) {
      if (!isSolid(kind)) summon(this.g, kind, lane);
      else if (track) solids.flick(kind, lane, track);
    }
    this.wave = (this.wave + 1) % waves.length;
  }

  /** Not killed. Let out. */
  free(f: Minion, out: number): void {
    const { fx, freed, fight } = this.g;
    f.alive = false;
    if (f.kind !== "crane") this.rest = Math.max(this.rest, COMPANIES[fight]?.lull ?? 0);
    letGo(f, true);
    freed.free(f);
    fx.burst(f.x, f.y, 7, RED, 380, out, 1);
    fx.ring(f.x, f.y, f.r, f.r * 2.4, RED, 5, 0.25);
  }

  /** He has let go of all of them at once. */
  dismiss(): void {
    for (const f of this.minions) this.free(f, -Math.PI / 2);
    this.minions.length = 0;
    this.g.solids.finish();
  }
}
