import { wait, type Script } from "@/engine/script";
import { MERCY_WHOLE } from "@/game/tuning";
import { FIGHTS } from "@/game/world/fights";
import { ATTACKS, type Move } from "./attacks/list";
import type { King } from "./king";

/** What the king does next. It picks an attack, does it, rests, and goes round again until something interrupts. */
export class Mind {
  /** The last thing he did. He never does it twice running. */
  last: Move | "" = "";
  /** Going straight on into another. */
  chaining = false;
  /** Everything he has done in this fight, or begun to. */
  private readonly shown = new Set<Move>();
  /** What he is in the middle of, a tick at a time. */
  private script: Script | null = null;

  constructor(private readonly k: King) {}

  clear(): void {
    this.last = "";
    this.shown.clear();
    this.chaining = false;
  }

  /** For the first time in this fight. */
  start(): void {
    this.script = this.think(true);
  }

  stop(): void {
    this.script = null;
  }

  /** Do this instead of whatever that was, and only then carry on. */
  interrupt(first: Script): void {
    this.script = this.resume(first);
  }

  update(): void {
    this.script?.next();
  }

  private *resume(first: Script): Script {
    yield* first;
    this.k.settle();
    yield* this.think(false);
  }

  private *think(first: boolean): Script {
    const { k } = this;
    const { shield } = k.g;
    const { meek } = FIGHTS[k.fight];
    // The first time you ever meet him he gives you a moment to look around.
    yield* this.rest(first ? k.manner.opening : 0.35);
    for (;;) {
      if (shield.lesson) {
        yield* this.rest(0.3);
        continue;
      }
      if (meek && shield.exposed) {
        if (k.manner.sags) k.body.sag();
        yield* this.rest(1.4);
        continue;
      }
      const move = this.pick(first);
      first = false;
      this.last = move;
      const next = k.manner.chains[move];
      this.chaining = next !== undefined;
      yield* this.perform(move);
      this.chaining = false;
      if (next) yield* this.perform(next);
      yield* this.rest(k.manner.rest);
    }
  }

  /** He opens each fight with what is new about it, and each new bar with what losing one taught him. Then he never repeats himself. */
  private pick(first: boolean): Move {
    const { g, fight } = this.k;
    const { moves, fury } = FIGHTS[fight];
    let pick = moves[0];
    if (!first) {
      const others = (g.duel.bloodied ? [...moves, ...fury] : moves).filter((n) => n !== this.last);
      // Somebody who keeps falling has seen quite enough of it already.
      const unseen = g.duel.bloodied && g.falls.here < MERCY_WHOLE ? fury.find((n) => !this.shown.has(n)) : undefined;
      pick = unseen ?? others[Math.floor(g.dice.roll() * others.length)] ?? pick;
    }
    return ATTACKS.find((a) => a.due?.(g))?.name ?? pick;
  }

  private *perform(move: Move): Script {
    const { k } = this;
    const { player: p, speech } = k.g;
    const attack = ATTACKS.find((a) => a.name === move)!;
    this.shown.add(move);
    k.movement.leave();
    k.airs.end();
    // How near he ever got.
    let near = 999;
    for (const s = attack.run(k); !s.next().done; ) {
      near = Math.min(near, Math.hypot(p.x - k.x, p.y - k.y));
      yield;
    }
    if (attack.charges && near > 270) speech.mutter("missed");
    k.warning = null;
    k.settle();
  }

  /** Drift somewhere the player can get at him. This is their turn. */
  private *rest(s: number): Script {
    const { k } = this;
    const { spots } = k.movement;
    const { player: p, shield, dice } = k.g;
    // With nothing between him and you he would rather not stand about.
    if (shield.exposed) s *= 0.75;
    if (!k.movement.circle()) {
      const open = spots.filter(([x]) => Math.abs(x - k.toX) > 60 && Math.abs(x - p.x) > 110);
      [k.toX, k.toY] = open.length ? open[Math.floor(dice.roll() * open.length)] : (spots[1] ?? spots[0]);
    }
    k.untilWarning = s / k.tempo;
    k.airs.begin(s / k.tempo);
    yield* wait(s / k.tempo);
  }
}
