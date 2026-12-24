import { audio } from "@/audio/audio";
import { TAU } from "@/engine/math";
import { DT } from "@/engine/time";
import type { Shot } from "@/game/court/shots";
import { collapse } from "@/game/story/scenes/collapse";
import { flee } from "@/game/story/scenes/corner";
import { nextFight } from "@/game/story/scenes/turn";
import { FIGHTS } from "@/game/world/fights";
import type { Bell } from "@/game/world/bells/bell";
import { NUMBER, rack, type At } from "@/game/world/wards";
import type { Game } from "./game";
import { BONE, RED } from "./palette";
import { FIGHT, MERCY_WHOLE, PLAYER } from "./tuning";

/** You and him: what he has left, and everything that happens when his shield, or a piece of him, goes. */
export class Duel {
  hp = 0;
  hpMax = 1;
  /** What the bar showed a moment ago. */
  hpWas = 0;
  /** Seconds since he lost a section of it. */
  snapped = 99;
  /** How many times his shield has gone since he last lost a bar. */
  private openings = 0;
  /** Where he waits, behind his one plate. */
  post: At = [730, 640];
  /** He has counted eleven, and been pleased with it. */
  private counted = false;

  constructor(private readonly g: Game) {}

  clear(): void {
    this.counted = false;
    this.snapped = 99;
    this.openings = 0;
  }

  /** Has he lost a bar of it yet? */
  get bloodied(): boolean {
    return this.hp <= this.hpMax - FIGHTS[this.g.fight].hp;
  }

  /** On the beat, and you are both allowed to hurt each other again. `company` is how long before anybody joins in. */
  engage(company: number): void {
    const { g } = this;
    const { player: p, king, melody, court, shield } = g;
    const { bars, hp, mood, hazards } = FIGHTS[g.fight];
    audio.band.enter(mood);
    king.guard();
    court.begin(company);
    shield.nth = shield.open = 0;
    melody.blaze = melody.chain = melody.drain = 0;
    melody.start(shield.ward, mood);
    // On the far side of whatever you are going to have to walk past.
    this.post = [p.x < 500 ? 730 : 270, 640];
    this.openings = 0;
    this.hpMax = bars * hp;
    this.hp = this.hpWas = g.falls.here >= MERCY_WHOLE ? Math.ceil(this.hp / hp) * hp : this.hpMax;
    // A bar he has already lost is not lost again, so what losing it set off has to be set off here.
    if (!FIGHTS[g.fight + 1] && this.hp <= hp) g.solids.hypercube.dare();
    shield.ready();
    g.arena.body = p;
    melody.updateBand();
    p.invuln = Math.min(p.invuln, 1);
    if (!g.littered) g.hazards.set(hazards ?? []);
    g.go("fight");
    king.wake();
  }

  update(): void {
    const { tune, melody, shield } = this.g;
    this.hpWas += (this.hp - this.hpWas) * (1 - Math.exp(-3.2 * DT));
    // Once he has his breath back.
    if (this.snapped >= 0.8 && this.snapped - DT < 0.8) this.count();
    if (!shield.exposed) {
      if (this.snapped >= 0.8) tune.update();
    } else if (shield.runDown()) this.recover();
    melody.fade();
    shield.update();
  }

  /** The last of his plates is home, and he is shut. */
  private recover(): void {
    const { fight, king, shield } = this.g;
    // Hit even once, he has learned to want more than one of them.
    if (shield.lesson && this.hp < this.hpMax) {
      shield.taught = true;
      this.snapped = 0;
    }
    // After the first fight it is never the same one twice running.
    if (fight) shield.nth++;
    this.reshield(0);
    king.guard();
  }

  /** How many there are of them now. He was always so proud of it; by the end he has stopped saying. */
  private count(): void {
    const { fight, speech, melody } = this.g;
    if (fight && (fight !== 3 || this.counted)) return;
    this.counted = fight === 3;
    speech.say(`${NUMBER[melody.ward.n]}.`, 1.3, 64, 215);
  }

  /** Put his shield up, whole or nearly, and hang the bells that will take it apart. */
  private reshield(delay: number): void {
    const { melody, arena, fight, shield } = this.g;
    const { mood, hp } = FIGHTS[fight];
    shield.open = 0;
    shield.solid = 1;
    const { ward } = shield;
    melody.start(ward, mood, ward === melody.ward);
    arena.hang(rack(ward, mood), false, delay);
    shield.ready();
    audio.shield.close(ward.n, this.snapped === 0, this.hp <= hp);
    melody.updateBand();
  }

  /** The light of a bell has got to him, and to the plate that is tuned to it. */
  chip(i: number, x: number, y: number): void {
    const { king, melody, lights, scene, shield } = this.g;
    if (scene !== "fight" || shield.exposed || !melody.lit.includes(i)) return;
    const a = Math.atan2(king.y - y, king.x - x);
    if (shield.breaking) {
      this.shed(i);
      if (!lights.bound) this.breach();
      return;
    }
    shield.answer(i);
    king.struck(Math.cos(a), Math.sin(a), 0.5);
    const next = melody.wanted.sort((p, q) => Math.hypot(p.x - king.x, p.y - king.y) - Math.hypot(q.x - king.x, q.y - king.y))[0];
    if (next) king.face.glanceAt(next, 0.9);
  }

  /** Plate `i` has rung itself off him. */
  shed(i: number): void {
    const { king, fx, melody, shield } = this.g;
    if (!shield.plates[i]?.on) return;
    const [x, y] = shield.at(i);
    shield.knock(i);
    fx.burst(x, y, 7, melody.ward.hue, 340, Math.atan2(y - king.y, x - king.x), 0.9);
    fx.ring(x, y, 8, 60, BONE, 5, 0.22);
    audio.shield.losePlate();
  }

  /** Every plate but one, knocked off him by something that wasn't you. The last is still yours to do. */
  bare(): void {
    const { player: p, king, arena, melody, scene, shield } = this.g;
    if (scene !== "fight" || shield.exposed) return;
    const left = arena.bells.filter((b) => !b.going && b.marks.some((i) => !melody.lit.includes(i)));
    // The nearest, but not one that he is lying on.
    const far = (b: Bell) => Math.hypot(b.x - p.x, b.y - p.y) + (Math.hypot(b.x - king.x, b.y - king.y) < 200 ? 600 : 0);
    const last = left.sort((a, b) => a.nth - b.nth || far(a) - far(b))[0]?.marks.slice(-1)[0];
    melody.lightAllBut(last, (i) => this.chip(i, ...shield.at(i)));
    for (const b of left) if (b.beadsFull) b.beads = b.marks.filter((i) => !melody.lit.includes(i)).length;
  }

  /** The last plate. For a few seconds he is only a king. */
  private breach(): void {
    const { g } = this;
    const { fx, king, player: p, melody, instruments, clock, shield } = g;
    const { ward } = melody;
    const { text } = g.backdrop.theme;
    // Any that were still answering go with it.
    melody.lit.forEach((i) => this.shed(i));
    shield.breach();
    this.openings++;
    p.pose.cheer();
    audio.shield.shatter();
    melody.updateBand();
    instruments.flash();
    fx.flash = 0.45;
    fx.ring(king.x, king.y, king.r * 1.4, 460, ward.hue, 16, 0.6);
    fx.ring(king.x, king.y, king.r, 260, text, 8, 0.4);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU;
      const [x, y] = [king.x + Math.cos(a) * king.r * 1.5, king.y + Math.sin(a) * king.r * 1.5];
      fx.chunk(x, y, a, 420 + Math.random() * 300, 24 + Math.random() * 22, 18, i % 3 ? ward.hue : text);
    }
    fx.shake(14);
    instruments.quake(king.x, 0.9);
    // Stopped only long enough to feel it: the pieces have to be seen going.
    clock.freeze(0.07);
    clock.slow(0.45, 0.22);
    this.clearShots();
    king.stagger(FIGHT.reel);
    if (melody.chain >= ward.n && !melody.cameDown) g.speech.mutter("aloft", 25);
    // Something back for your trouble; and all of it, if you are new to this, or have had enough of it already.
    let healed = p.heal();
    while ((!g.fight || g.falls.here >= MERCY_WHOLE) && p.heal()) healed = true;
    if (healed) audio.player.heal();
  }

  /** He has been hit, with nothing in the way. */
  wound(d: number, out: number): void {
    const { fx, king, fight, shield } = this.g;
    const bar = FIGHTS[fight].hp;
    const { lesson } = shield;
    // His first shield is worth a scratch. The real ones come after.
    const least = lesson ? this.hpMax - FIGHT.lesson.most : (Math.ceil(this.hp / bar) - 1) * bar;
    // A bar should be a battle, not a siege. He is softer every time he has to be opened again for the same one,
    // and once more for somebody who keeps falling.
    const soft = Math.max(1, this.openings) + (this.g.falls.here >= MERCY_WHOLE ? 1 : 0);
    this.hp = Math.max(least, this.hp - d * soft);
    shield.patience = 0;
    audio.king.wound(d > 1);
    fx.burst(king.x, king.y, 4 + d * 2, king.body.scrapColor(0), 520, out, 0.8);
    fx.burst(king.x, king.y, 2 + d, king.body.scrapColor(1), 520, out, 0.9);
    if (this.hp > least) return;
    if (!this.hp) {
      this.complete();
      return;
    }
    if (lesson) shield.taught = true;
    else {
      shield.nth++;
      // It is losing that makes him hurry, not how long you take about it.
      king.tempo += FIGHT.haste;
    }
    this.snap(out);
  }

  /**
   * A whole section of him gone, and that is the end of it: he is shut again before you could have swung. He
   * goes up like a paper bag, and you go with it, to somewhere you can stand.
   */
  private snap(out: number): void {
    const { g } = this;
    const { fx, king, player: p, clock } = g;
    this.snapped = 0;
    this.openings = 0;
    // All of you, so that each bar is a battle of its own.
    let healed = false;
    while (p.heal()) healed = true;
    if (healed) audio.player.heal();
    this.clearShots();
    this.reshield(0.5);
    if (!FIGHTS[g.fight + 1] && this.hp <= FIGHTS[g.fight].hp) g.solids.hypercube.dare();
    king.roar(out + Math.PI);
    audio.king.roar();
    g.freed.cower(1.4);
    audio.king.slam();
    // Out from under him sooner than up through him.
    p.blow(...this.refuge(), p.y > king.y + 30 ? 560 : PLAYER.jump);
    fx.flash = 0.3;
    fx.shock(king.x, king.y, king.r, 620);
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * TAU + Math.random() * 0.2;
      const [x, y] = [king.x + Math.cos(a) * king.r, king.y + Math.sin(a) * king.r];
      fx.scrap(x, y, a, 500 + Math.random() * 700, 8 + Math.random() * 16, king.body.scrapColor(i));
    }
    // Air, away from him, on every side.
    for (let i = 0; i < 6; i++) {
      const [c, s] = [Math.cos((i / 6) * TAU), Math.sin((i / 6) * TAU)];
      g.wind.push(king.x + c * 210, king.y + s * 210, c * 1500, s * 1500, 330);
    }
    fx.shake(16);
    g.instruments.quake(king.x, 1.1);
    clock.freeze(0.07);
    clock.slow(0.5, 0.16);
  }

  /** The nearest thing to stand on that isn't underneath him. */
  private refuge(): [number, number] {
    const { player: p, king, arena } = this.g;
    const way = Math.sign(p.x - king.x) || -p.face;
    const places = arena.slabs
      .filter((s) => s.of === "here" && !s.leaving)
      .map((s): [number, number] => {
        const pad = Math.min(44, s.w / 2);
        return [Math.max(s.x + pad, Math.min(s.x + s.w - pad, king.x + way * 330)), s.y];
      });
    const cost = ([x, y]: [number, number]) => Math.abs(x - p.x) + Math.abs(y - p.y) * 0.5 + Math.max(0, 280 - (x - king.x) * way) * 3;
    return places.sort((a, b) => cost(a) - cost(b))[0] ?? [p.x, p.y];
  }

  /** He has had enough. Whatever this place was, it is over. */
  private complete(): void {
    const { g } = this;
    const { fx, king, player: p, melody, clock, shield } = g;
    const { corner: here } = FIGHTS[g.fight];
    // The very last one holds longer, on the way into the ending.
    const last = !FIGHTS[g.fight + 1];
    audio.king.beaten(last);
    shield.open = shield.solid = 0;
    melody.lit = Array.from({ length: melody.ward.n }, (_, i) => i);
    // The rest of him went with a bang. This just stops.
    fx.flash = 0.22;
    fx.ring(king.x, king.y, king.r * 1.2, 300, g.backdrop.theme.text, 3, 0.9);
    clock.freeze(last ? 0.3 : 0.08);
    clock.slow(last ? 0.16 : 0.4, last ? 0.5 : 0.35);
    king.stop();
    g.instruments.flash();
    g.lights.toKing();
    king.live = false;
    king.quiet();
    this.clearShots();
    g.court.dismiss();
    p.invuln = 9;
    while (p.heal());
    g.companions.win(king.x, king.y);
    g.falls.here = g.falls.kept = 0;
    const next = FIGHTS[++g.fight];
    g.play("turn", !next ? collapse(g) : next.corner === here ? nextFight(g) : flee(g));
  }

  /** One of his own points, sent home. */
  returned(s: Shot): void {
    const { king, fx, clock, backdrop, shield } = this.g;
    const { text, player } = backdrop.theme;
    const a = Math.atan2(s.vy, s.vx);
    fx.burst(s.x, s.y, 18, player, 620, a + Math.PI, 1);
    if (!king.live) {
      // Nobody to give it back to but the light.
      backdrop.feed();
      fx.ring(s.x, s.y, 30, 260, text, 6, 0.5);
      return;
    }
    king.struck(Math.cos(a), Math.sin(a), 5);
    king.stagger();
    fx.shake(12, Math.cos(a), Math.sin(a));
    fx.ring(king.x, king.y, king.r * 0.6, king.r * 2.6, player, 9, 0.35);
    clock.freeze(0.09);
    audio.king.pointReturned();
    // Behind a shield it only makes him see stars, which is as good a time as any to ring something.
    if (shield.exposed) this.wound(FIGHT.point, a);
  }

  /** Everything of his that is in the air. */
  private clearShots(): void {
    const { shots, fx, solids, king } = this.g;
    for (const s of shots) fx.burst(s.x, s.y, 2, RED, 200);
    shots.length = 0;
    solids.dismiss();
    king.body.recallLimbs();
  }
}
