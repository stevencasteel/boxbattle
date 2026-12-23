import { DT } from "@/engine/time";
import { FIGHTS } from "@/game/world/fights";
import { MUTTERS, type Mutter } from "@/game/story/words";
import type { Game } from "./game";

/** Something somebody is saying: a strip of paper with it on, on two threads. */
export interface Word {
  text: string;
  x: number;
  y: number;
  size: number;
  t: number;
  life: number;
  /** Display lettering for the king's name; otherwise it is speech. */
  title: boolean;
  /** How far it has swung, and how fast. */
  a: number;
  av: number;
  /** Half of how much room it takes up. */
  hw: number;
  hh: number;
  /** Pulled up out of somebody's way, 0 to 1; and how long it has been, in all. */
  up: number;
  late: number;
}

/** What he says, where there is room to hang it, and what he mutters when he gets a moment. One thing at a time. */
export class Speech {
  word: Word | null = null;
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
    if (!title && scene !== "ending" && scene !== "home") this.findRoom(this.word);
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
    return { text, x, y, size, t: 0, life, title, a: 0, av, hw: text.length * size * 0.25 + 36, hh: size * 0.75, up: 0, late: 0 };
  }

  private swing(w: Word): void {
    const { cam, wind } = this.g;
    const [blow] = wind.at(w.x + cam.x, w.y + cam.y);
    w.av += (-26 * w.a - 1.6 * w.av - blow * 0.0011) * DT;
    w.a += w.av * DT;
    const inTheWay = !w.title && this.crowding(w);
    w.up += ((inTheWay ? 1 : 0) - w.up) * (1 - Math.exp(-(inTheWay ? 20 : 7) * DT));
    // Nobody can read it up there, so that time doesn't count. Within reason.
    if (w.up > 0.4 && w.late < 2.5) w.late += DT;
    else w.t += DT;
    if (w.t > w.life) this.word = null;
  }

  /** Is anything behind it that somebody would want to see? */
  private crowding(w: Word): boolean {
    const { cam, player: p, king, scene, shots } = this.g;
    if (scene !== "fight" && scene !== "road") return false;
    const over = (x: number, y: number, r: number) => Math.abs(x - cam.x - w.x) < w.hw + r && Math.abs(y - cam.y - w.y) < w.hh + r;
    if (over(p.x, p.y, 34)) return true;
    return scene === "fight" && ((!king.drifting && over(king.x, king.y, king.r)) || shots.some((s) => over(s.x, s.y, 24)));
  }

  /** Nothing he says is worth covering a bell for, or a thorn, or you, or himself. Hang it where there is a space. */
  private findRoom(w: Word): void {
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
    const side = Math.max(0, 440 - hw);
    const places = [w.y, 104, 160, 330, 430, ...(road ? [540, 640, 800] : [])].flatMap((y) =>
      [0, -side / 2, side / 2, -side, side].map((d) => [500 + d, y] as const)
    );
    [w.x, w.y] = places.reduce((a, b) => (cost(b) < cost(a) ? b : a));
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
    this.word = this.strip(MUTTERS[owed.key], g.road ? 500 : Math.max(230, Math.min(770, king.toX)), 82, 30, 2.4, 0.3);
    // A shade flatter than its size would make it: he keeps clear of these, and this is where he is used to them.
    this.word.hh = 22;
  }
}
