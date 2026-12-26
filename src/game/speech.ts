import { DT } from "@/engine/time";
import { FIGHTS } from "@/game/world/fights";
import { MUTTERS, readingTime, type Mutter } from "@/game/story/words";
import type { Game } from "./game";
import { Glass } from "./glass";
import { L, R } from "./tuning";

/** Half of the width there is to hang things in, and half of what a strip is wider than the words on it. */
const HALF = (R - L) / 2 - 20;
const ENDS = 36;
/** Half of how wide a letter is, on the whole, for its height. */
const LETTER = 0.25;
/** On the glass, nothing he says is smaller than this, in pixels. */
const READABLE = 15;

/** Where a strip is, how tall its letters are, and half of how much room it takes up. */
interface Strip {
  x: number;
  y: number;
  size: number;
  hw: number;
  hh: number;
  /** Pulled up out of somebody's way, 0 to 1. */
  up: number;
}

/**
 * Something somebody is saying: a strip of paper with it on, on two threads. He flies round his own words, and how long
 * they stay depends on who is behind them, so this is the same on every screen. Only `shown` goes by how large the picture is.
 */
export interface Word extends Strip {
  text: string;
  t: number;
  life: number;
  /** Display lettering for the king's name; otherwise it is speech. */
  title: boolean;
  /** How far it has swung, and how fast. */
  a: number;
  av: number;
  /** How long it has been pulled up, in all. */
  late: number;
  /** The same, as it is drawn: larger on a small picture, and hung where there is room for that. Nothing else may look. */
  shown: Strip;
}

/** What he says, where there is room to hang it, and what he mutters when he gets a moment. One thing at a time. */
export class Speech {
  word: Word | null = null;
  readonly glass = new Glass();
  /** What he would like to say under his breath, and for how long he will go on wanting to. */
  private owed: { key: Mutter; t: number } | null = null;
  /** What he has had his turn at. */
  private readonly muttered = new Set<Mutter>();
  /** Seconds since he said anything, and since he muttered. */
  private silent = 0;
  private hushed = 99;
  /** Seconds you have been standing about. */
  private stood = 0;

  constructor(private readonly g: Game) {}

  clear(): void {
    this.word = this.owed = null;
    this.muttered.clear();
    this.stood = 0;
  }

  say(text: string, life = 2.2, size = 48, y = 230, title = false): void {
    const { scene } = this.g;
    this.word = this.strip(text, 500, y, size, life, (Math.random() < 0.5 ? -1 : 1) * 0.35, title);
    // His name, and everything from the ending on, are as they are.
    if (!title && scene !== "ending" && scene !== "home" && !this.g.inside.out.on) {
      const shown = this.enlarged(this.word);
      const { hw, hh } = shown;
      const { glass } = this;
      [shown.x, shown.y] = this.findRoom(shown, glass.under + hh, (x, y) => glass.clears(Math.abs(x - 500) + hw, y - hh));
      [this.word.x, this.word.y] = this.findRoom(this.word);
      this.word.shown = shown;
    }
    this.silent = 0;
  }

  /** Something small, if he gets a moment. Anybody may prompt him; he does each of them once at the most in a run. */
  mutter(key: Mutter, patience = 3): void {
    if (!this.muttered.has(key) && (this.owed?.t ?? 0) < patience) this.owed = { key, t: patience };
  }

  update(): void {
    if (this.word) this.swing(this.word);
    this.murmur();
  }

  private strip(text: string, x: number, y: number, size: number, life: number, av: number, title = false): Word {
    const at = { x, y, size, hw: text.length * size * LETTER + ENDS, hh: size * 0.75, up: 0 };
    return { ...at, text, t: 0, life, title, a: 0, av, late: 0, shown: at };
  }

  /** Large enough to read on this picture, as long as it isn't then too long for the window. */
  private enlarged({ text, x, y, size, hh }: Word): Strip {
    const most = (HALF - ENDS) / (text.length * LETTER);
    const to = Math.max(size, Math.min(this.glass.atLeast(size, READABLE), most));
    return { x, y, size: to, hw: text.length * to * LETTER + ENDS, hh: (hh * to) / size, up: 0 };
  }

  private swing(w: Word): void {
    const { cam, wind } = this.g;
    const [blow] = wind.at(w.x + cam.x, w.y + cam.y);
    w.av += (-26 * w.a - 1.6 * w.av - blow * 0.0011) * DT;
    w.a += w.av * DT;
    if (!w.title) for (const q of [w, w.shown]) this.makeWay(q);
    // Nobody can read it up there, so that time doesn't count. Within reason.
    if (w.up > 0.4 && w.late < 2.5) w.late += DT;
    else w.t += DT;
    if (w.t > w.life) this.word = null;
  }

  private makeWay(w: Strip): void {
    const inTheWay = this.crowding(w);
    w.up += ((inTheWay ? 1 : 0) - w.up) * (1 - Math.exp(-(inTheWay ? 20 : 7) * DT));
  }

  /** Is anything behind it that somebody would want to see? */
  private crowding(w: Strip): boolean {
    const { cam, player: p, king, scene, shots } = this.g;
    if (scene !== "fight" && scene !== "road" && scene !== "inside") return false;
    const over = (x: number, y: number, r: number) => Math.abs(x - cam.x - w.x) < w.hw + r && Math.abs(y - cam.y - w.y) < w.hh + r;
    if (over(p.x, p.y, 34)) return true;
    return scene === "fight" && ((!king.drifting && over(king.x, king.y, king.r)) || shots.some((s) => over(s.x, s.y, 24)));
  }

  /** Nothing he says is worth covering a bell for, or a thorn, or you, or himself. Hang it where there is a space, no higher than `top`. */
  private findRoom(w: Strip, top = 0, allowed: (x: number, y: number) => boolean = () => true): [number, number] {
    const { cam, player: p, king, road, arena, workshop, fight } = this.g;
    // On a road the window is about to move.
    const at = road ? cam.aim(road.plan.rests[road.leg - 1] ?? road.plan.from) : cam;
    const { hw, hh } = w;
    const round = (x: number, y: number, r: number) => ({ x, y, w: r, h: r });
    const things = [
      round(p.x, p.y, 60),
      ...arena.bells.filter((b) => !b.going).map((b) => (b.to ? round(b.to[0], b.to[1], 36) : round(b.x, b.y, 36))),
      ...arena.saws.map((q) => round(q.x, q.y, q.r + 20)),
      ...arena.thorns.map((t) => ({ x: t.x + t.w / 2, y: t.y + t.h / 2, w: t.w / 2, h: t.h / 2 })),
      // He will be about, up there, behind his shield.
      ...(road
        ? workshop.benches.map((b) => round(b.x, b.y, 130))
        : FIGHTS[Math.min(fight, FIGHTS.length - 1)].aloof.map(([x, y]) => round(x, y, king.r * 1.6))),
      // And he is standing there now.
      ...(king.here && !road ? [round(king.toX, king.toY, king.r * 1.5)] : []),
    ];
    const cost = ([x, y]: readonly [number, number]) =>
      things.reduce((s, q) => s + Math.max(0, hw + q.w - Math.abs(q.x - at.x - x)) * Math.max(0, hh + q.h - Math.abs(q.y - at.y - y)), 0) +
      Math.abs(y - w.y) * 2 +
      Math.abs(x - 500);
    const side = Math.max(0, HALF - hw);
    const places = [w.y, 104, 160, 330, 430, ...(road ? [540, 640, 800] : [])].flatMap((y) =>
      [0, -side / 2, side / 2, -side, side].map((d): [number, number] => [500 + d, Math.max(top, y)])
    );
    return places.filter(([x, y]) => allowed(x, y)).reduce((a, b) => (cost(b) < cost(a) ? b : a));
  }

  /** Up over his head, or as near to that as it will go without running into your square. */
  private overhead(w: Word): Strip {
    const { glass } = this;
    const shown = this.enlarged(w);
    const side = Math.max(0, Math.min(HALF, glass.beside) - shown.hw);
    shown.x = Math.max(500 - side, Math.min(500 + side, w.x));
    shown.y = Math.max(w.y, glass.under + shown.hh);
    return shown;
  }

  /** He only does it with his shield up, nothing planned, and nobody else talking. After three fights he has stopped. */
  private murmur(): void {
    const { g, owed } = this;
    const { king, player: p, scene, fight } = g;
    this.silent += DT;
    this.hushed += DT;
    this.stood = scene === "fight" && p.ground && Math.abs(p.vx) < 20 ? this.stood + DT : 0;
    // Not while they are finding out what standing about does.
    if (this.stood > 5 && (fight !== 1 || g.melody.ebbed)) this.mutter("still");
    if (!owed) return;
    owed.t -= DT;
    if (owed.t <= 0 || fight > 2) {
      this.owed = null;
      return;
    }
    const busy =
      g.shield.exposed ||
      g.duel.snapped < 2 ||
      g.solids.hypercube.on ||
      king.warning ||
      king.pipes.length ||
      this.word ||
      this.silent < 3 ||
      this.hushed < 9;
    if (busy || (scene !== "fight" && scene !== "road") || (!fight && !g.duel.bloodied)) return;
    this.owed = null;
    this.muttered.add(owed.key);
    this.hushed = 0;
    const text = MUTTERS[owed.key];
    this.word = this.strip(text, g.road ? 500 : Math.max(230, Math.min(770, king.toX)), 82, 30, readingTime(text, 2.4), 0.3);
    // A shade flatter than its size would make it: he keeps clear of these, and this is where he is used to them.
    this.word.hh = 22;
    this.word.shown = this.overhead(this.word);
  }
}
