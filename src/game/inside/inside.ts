import { audio } from "@/audio/audio";
import { wait, type Script } from "@/engine/script";
import type { Box } from "@/engine/shapes";
import { DT } from "@/engine/time";
import type { Game } from "@/game/game";
import { INSIDE } from "@/game/palette";
import { PLAYER, SIZE, THROUGH } from "@/game/tuning";
import { pace } from "@/game/world/clock";
import { Bout } from "./bout";
import type { Boss, BossId } from "./bosses/boss";
import { FACES, roomPlan, type DenPlan, type FaceId } from "./faces";
import { Door } from "./door";
import { Out } from "./out";
import { Page } from "./page";
import type { Boxed } from "@/game/save";
import { progress } from "./progress";
import { Room, type Exit, type Spot } from "./room";
import { on, type Side } from "./side";
import { Stack } from "./stack";
import { Prize } from "./things/prize";
import { biteBack, biteInside, turnAside } from "./strike";
import { Carried, WORN, wearing } from "./worn";

/** Where somebody is put back to. */
interface Home {
  x: number;
  y: number;
  side: Side;
}

/**
 * The inside of the box: which room you are in, and everything about being in it that isn't the same as it is outside.
 * While it is `on`, the king, his bells and his roads are all put away, and this has the tick to itself.
 */
export class Inside {
  on = false;
  room: Room | null = null;
  readonly page: Page;
  readonly bout: Bout;
  /** The way in. */
  readonly door: Door;
  /** All of them, one after another. */
  readonly stack: Stack;
  /** And the way out. */
  readonly out: Out;
  home: Home = { x: 500, y: 500, side: "front" };
  /** How many brads have been given a note. */
  sung = 0;
  /** What you have brought through with you. */
  readonly carried = new Carried();
  /** Falls since you last got somewhere new. */
  slips = 0;
  /** What you had to take off, to put on what you have just won. It goes back up on the wall when you get there. */
  shed: FaceId | null = null;

  constructor(private readonly g: Game) {
    this.page = new Page(g);
    this.bout = new Bout(g, this);
    this.door = new Door(g);
    this.out = new Out(g);
    this.stack = new Stack(g);
  }

  get boss(): Boss | null {
    return this.bout.boss;
  }

  clear(): void {
    this.on = false;
    this.room = this.shed = null;
    this.sung = this.slips = 0;
    this.carried.take(null);
    this.crossing = false;
    this.was = null;
    this.page.clear();
    this.bout.clear();
    this.door.clear();
    this.out.clear();
    this.stack.clear();
  }

  // --- getting about ----------------------------------------------------------------------------------------------

  /**
   * Be in this room, having come from that one; or put back `at` a place in it where you have stood before. At once: whoever calls
   * this has the shutters down.
   */
  arrive(id: string, from?: string, at: Boxed["at"] = null): void {
    const { g } = this;
    const plan = roomPlan(id);
    this.on = true;
    this.bout.clear();
    this.sung = this.slips = 0;
    this.foot = null;
    const room = (this.room = new Room(plan, g, from));
    this.page.open(room);
    g.arena.bells = [];
    g.arena.saws = [];
    Object.assign(g.bounds, { l: 0, r: room.wide, t: 0, bed: Infinity, thorny: 9999, rise: 0 });
    g.fx.clear();
    g.lights.clear();
    g.backdrop.set(plan.theme);
    // Rooms may have changed since that was written down, so there has to be something there to stand on.
    const stood = at && (room.anchors.find((a) => Math.hypot(a.x - at[0], a.y - at[1]) < 6) ?? this.floorAt(at));
    this.home = stood ? { x: stood.x, y: stood.y, side: at[2] } : { ...room.start(from), side: "front" };
    if (this.home.side === "back") this.page.show("back");
    g.player.renew(this.home.x, this.home.y);
    g.input.carryOver();
    this.carried.take(null);
    this.was = null;
    g.cam.foot = this.home.y;
    g.cam.jump();
    this.timeSeam(id, from);
    if (!this.stack.on) progress.reach(id, this.home);
    progress.news = false;
    if ("who" in plan) {
      const boss = (plan as DenPlan).who(g, room);
      audio.band.still();
      g.play("turn", this.bout.begin(boss));
      if (this.stack.on) {
        this.stack.carryIn();
        this.bout.then = () => this.stack.next();
      }
      return;
    }
    audio.band.enter(plan.mood);
    g.go("inside");
  }

  /** Is there still a floor there? Only card that stays where it is counts. */
  private floorAt([x, y, side]: NonNullable<Boxed["at"]>): Spot | null {
    const { things, leaves } = this.page;
    const under = leaves.some((s) => on(s.side, side) && x > s.x && x < s.x + s.w && Math.abs(s.y - y - PLAYER.half) < 3);
    return under && !things.some((t) => t.leaves?.some((s) => x > s.x && x < s.x + s.w && Math.abs(s.y - y) < 40)) ? { x, y } : null;
  }
  /** The last place that you had your feet on, for as long as you are in this room. */
  private foot: Boxed["at"] = null;

  /** The seam is timed from the bottom of it, whether or not all of it is climbed at one sitting. */
  private timeSeam(id: string, from?: string): void {
    const { now } = progress;
    if (id === "seam-1" && from === "bottom") now.climb = 0;
    this.climbed = null;
    if (id === "seam-top" && now.climb) progress.climbed((this.climbed = now.climb));
    if (roomPlan(id).theme !== INSIDE.seam) now.climb = null;
  }
  /** How long that has just taken you, all the way up. */
  climbed: number | null = null;

  // --- and of going when you like ---------------------------------------------------------------------------------------

  /** Once somebody is beaten there is something to come that nobody ought to walk out on. */
  private get settled(): boolean {
    return this.on && !this.out.on && !(this.boss && this.boss.hp <= 0) && !this.stack.table;
  }

  /** Can you go back to the bottom of the box from here? */
  get canLeave(): boolean {
    return this.settled && this.room?.plan.id !== "bottom";
  }

  /** And is there a fight here to be begun again? */
  get canRestart(): boolean {
    return this.settled && this.g.scene === "bout" && !this.stack.on;
  }

  /** Back to the bottom, from anywhere. What you have done is done, but nobody goes on with the stack from the middle. */
  goBack(): void {
    if (!this.canLeave) return;
    this.boss?.quiet();
    this.stack.clear();
    audio.band.still();
    this.g.play("turn", this.changeRooms("bottom", "again"));
  }

  restart(): void {
    if (this.canRestart) this.bout.restart();
  }

  /** Off to another room, behind the shutters. */
  leave(to: string, from = this.room?.plan.id, at: Boxed["at"] = null): void {
    const { g } = this;
    g.play("turn", this.changeRooms(to, from, at));
  }

  private *changeRooms(to: string, from?: string, at: Boxed["at"] = null): Script {
    const { falls } = this.g;
    if (falls.shutter < 1) yield* falls.shut(true, 0.22);
    this.arrive(to, from, at);
    // `arrive` may have begun something of its own, and that goes on instead of this.
    this.opening = 0.24;
  }

  /** Seconds left of the shutters going up, while something else is already happening. */
  private opening = 0;

  /** This dash bites, and hasn't yet. */
  private bites = false;
  /** This one has gone through, and nothing has come of it yet; and which side that was from. */
  private crossing = false;
  left: Side = "front";
  /** Where you were when you went, for as long as you would still have been there, and whether there are teeth in it. */
  private was: { x: number; y: number; t: number; teeth: boolean } | null = null;

  /** Through the page, because you have dashed. */
  through(): void {
    const { g, page } = this;
    const had = wearing(g);
    this.left = page.side;
    this.bites = had === "corrugate";
    this.crossing = false;
    this.shut();
    const { x, y } = g.player;
    // They don't open while they are being thrown about: again before they have, and it is as long again.
    if (this.bites && this.carried.chew) this.carried.chew = WORN.chew;
    if (!page.turn()) {
      audio.inside.knock(g.player.x - g.cam.x);
      g.fx.shake(3);
      g.player.pose.wince = 0.1;
      return;
    }
    this.crossing = true;
    this.was = { x, y, t: 0, teeth: this.bites && !this.carried.chew && g.scene === "bout" };
    if (g.scene === "bout") this.bout.through++;
    this.carried.take(had);
    g.player.pose.turnOver();
    audio.inside.through(page.side === "back");
    audio.band.turn(page.side === "back");
  }

  /** Or because the page has been turned over under you. That is nothing to do with your blade, or with what you have on. */
  turnedOver(): void {
    const { g, page } = this;
    if (!page.turn()) return;
    g.player.pose.turnOver();
    audio.inside.through(page.side === "back");
    audio.band.turn(page.side === "back");
  }

  /**
   * Going through is one thing over empty floor, and another when there is a wall there, or a blow that would have had you: past it
   * by the thickness of the page. That is worth holding still for.
   */
  private slip(): void {
    const { g, page, boss, left } = this;
    const { player: p, fx } = g;
    const h = PLAYER.hurtHalf;
    const b: Box = { x0: p.x - h, x1: p.x + h, y0: p.y - h, y1: p.y + h };
    const wall = page.within(p.x, p.y, left, h);
    if (!wall && !boss?.touch(b, left)) return;
    page.mark("you", p.x, p.y, p.pose.lean);
    fx.shake(2.4, Math.sign(p.vx), 0);
    const { theme } = g.backdrop;
    for (let i = 0; i < 4; i++) fx.scrap(p.x, p.y, (i / 4) * 6.3 + 0.8, 300, 11, wall ? theme.slab : theme.text);
    this.slipped(p.x, p.y, !wall);
  }

  /**
   * And somebody who saw it coming, and went a little before it came. It lands where they were, on a shape of them that isn't there
   * any more: which is the same thing, only better.
   */
  private missed(): void {
    const { g, was, boss, left } = this;
    if (!was || !boss) return;
    was.t += DT;
    const h = PLAYER.hurtHalf;
    const { x, y } = was;
    const it = g.scene === "bout" ? boss.touch({ x0: x - h, x1: x + h, y0: y - h, y1: y + h }, left) : null;
    if (!it) {
      if (was.t > THROUGH.ago) this.shut();
      return;
    }
    const a = Math.hypot(x - it.x, y - it.y) > 4 ? Math.atan2(y - it.y, x - it.x) : Math.PI / 2;
    this.page.mark("halves", x, y, a);
    g.fx.shake(4, Math.cos(a), Math.sin(a));
    for (const d of [-1, 1]) g.fx.scrap(x, y, a + (d * Math.PI) / 2, 340, 13, g.backdrop.theme.player);
    this.slipped(x, y, true);
  }

  /** The moment itself. There is one to a crossing. */
  private slipped(x: number, y: number, blow: boolean): void {
    const { g, was, carried } = this;
    this.crossing = false;
    this.was = null;
    g.clock.freeze(0.05);
    audio.inside.slip(g.player.x - g.cam.x, this.left === "front");
    if (!was?.teeth) return;
    carried.chew = WORN.chew;
    if (blow) biteBack(g, x, y);
  }

  /** Nothing came of it. If there were teeth in it, they have shut on nothing. */
  private shut(): void {
    if (this.was?.teeth) this.carried.chew = WORN.chew;
    this.was = null;
  }

  /** How much of the band is playing. */
  stir(): void {
    audio.band.setChain(Math.min(8, this.g.melody.chain));
  }

  // --- being hurt -------------------------------------------------------------------------------------------------

  /** An edge has gone, in a fight; or on a climb, the last few seconds. */
  hurt(): void {
    const { g } = this;
    if (g.scene === "bout") {
      if (!g.player.edgeCount) this.bout.fallen();
      return;
    }
    if (g.scene !== "inside") return;
    this.slips++;
    progress.fell();
    g.falls.shatter(true);
    g.play("dead", this.putBack());
  }

  private *putBack(): Script {
    const { g, home, page } = this;
    yield* wait(0.22);
    yield* g.falls.shut(true, 0.13);
    page.rewind();
    page.show(home.side);
    audio.band.turn(home.side === "back");
    page.since = 99;
    g.fx.clear();
    g.player.renew(home.x, home.y);
    g.input.carryOver();
    g.player.invuln = 0.4;
    g.cam.foot = home.y;
    g.cam.jump();
    g.go("inside");
    yield* g.falls.shut(false, 0.13);
  }

  /** The room as it was when the fight began. */
  renew(): void {
    const { g } = this;
    const room = (this.room = new Room(this.room!.plan, g));
    this.page.open(room);
    this.home = { ...room.start(), side: "front" };
    g.player.renew(this.home.x, this.home.y);
    g.input.carryOver();
  }

  /** The fight is over: nothing in the room moves any more. */
  tidy(): void {
    this.page.things = [];
  }

  /** One of the faces is yours. It comes down off whoever had it, and on to you. */
  *gain(id: BossId, x: number, y: number): Script {
    const face = FACES.find((f) => f.boss === id)!;
    const prize = new Prize(this.g, face.id, x, y);
    this.page.things = [prize];
    yield* prize.come();
    this.shed = progress.putOn(face.id, this.page.side);
    audio.inside.face(progress.now.won.length);
    yield* wait(1.5);
    // The lid has only just come loose, and that is a long way up: somebody ought to see it.
    const up = progress.opens(FACES[FACES.length - 1].rooms[0].id) && !progress.has("lid");
    yield* this.changeRooms("bottom", up ? undefined : "again");
  }

  // --- a tick at a time ---------------------------------------------------------------------------------------------

  tick(): void {
    const { g, page } = this;
    const { player: p, scene } = g;
    // Everything else is folded up while the cards are being dealt.
    if (this.stack.table) {
      this.stack.table.update();
      // The next of them comes in while the room is still opening out.
      if (this.stack.table && !this.stack.table.opening) {
        g.fx.update(DT);
        g.backdrop.update();
        return;
      }
    }
    this.carried.update();
    if (this.opening > 0) {
      this.opening = Math.max(0, this.opening - DT);
      g.falls.shutter = this.opening / 0.24;
    }
    page.update(DT, pace(page.t));
    this.boss?.update(DT);
    // Before you move, or you would have been put out at the side of it already, into whatever is there.
    const crushed = page.squeeze();
    p.update(DT);
    if (p.dashing && !p.dead) g.fx.ghosts.push({ x: p.x, y: p.y, sx: p.pose.sx, sy: p.pose.sy, life: 1 });
    if (!p.dashing) this.crossing = false;
    else if (this.crossing && scene !== "dead") this.slip();
    this.missed();
    if (!p.dashing) this.bites = false;
    else if (this.bites && scene !== "dead" && biteInside(g)) this.bites = false;
    if (scene === "inside" || scene === "bout") {
      progress.spend(DT);
      if (this.stack.on) this.stack.time += DT;
      if (crushed) this.flatten();
      this.contacts();
    }
    if (g.scene === "inside") this.look();
    g.cam.update();
    g.fx.update(DT);
    g.backdrop.update();
    g.speech.update();
    if (p.dashing) for (const s of g.fx.streaks) Object.assign(s, { x1: p.x, y1: p.y, life: 1 });
  }

  /** Everything that hurts, on your side of the page. The first that does is the only one that does. */
  private contacts(): void {
    const { g, page, boss } = this;
    const { player: p, arena } = g;
    if (p.dead) return;
    const h = PLAYER.hurtHalf;
    const b: Box = { x0: p.x - h, x1: p.x + h, y0: p.y - h, y1: p.y + h };
    if (p.y > this.room!.high + 80) {
      this.fallOut();
      return;
    }
    // What is under the ink is blunt.
    const thorn = arena.pricks(p.x - 17, p.y - 17, p.x + 17, Math.min(p.y + 17, page.wet(p.x)), 10);
    if (thorn) {
      const [x, y] = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] }[thorn.way];
      // Knocked into them, in a fight: that has been paid for already.
      if (g.scene === "bout" && thorn.way === "u" && p.ground && p.invuln > 0 && p.blown <= 0 && !p.dashing) {
        this.tossOut();
        return;
      }
      // Only what is coming at them. Brushing past on the way out is free.
      if (p.vx * x + p.vy * y <= 0 && p.hurt(p.x - x * 40, p.y - y * 60)) {
        if (g.scene === "bout" && thorn.way === "u") this.tossOut();
        return;
      }
    }
    const bite = boss?.touch(b, page.side);
    if (bite && !p.invuln && !p.dashing && turnAside(g, bite)) return;
    if (bite && p.hurt(bite.x, bite.y)) return;
    for (const t of page.things) {
      const it = t.touch?.(b, page.side);
      if (it && p.hurt(it.x, it.y)) return;
    }
  }

  /** Up off the thorns, in a fight, and down on the middle of whatever floor there is nearest to there. Once is enough. */
  private tossOut(): void {
    const { player: p, arena } = this.g;
    const at = p.y;
    this.boss?.under?.(p.x);
    // Something long is as good at any part of it that isn't the edge.
    const near = (s: { x: number; w: number }) => {
      const edge = Math.min(s.w / 2, 60);
      return Math.max(s.x + edge, Math.min(s.x + s.w - edge, p.x));
    };
    const [s] = arena.slabs
      .filter((q) => q.w > 70 && q.y < at && q.y > at - 400)
      .sort((a, b) => Math.abs(near(a) - p.x) - Math.abs(near(b) - p.x));
    if (s) p.blow(near(s), s.y, 940);
  }

  /** Something came down on you and there was nowhere to go. Neither luck nor a dash is any help with that. */
  private flatten(): void {
    const { player: p } = this.g;
    p.dash.stop();
    if (this.g.scene === "inside") p.invuln = 0;
    p.hurt(p.x, p.y - 40);
  }

  /** Out of the bottom of the room. In a fight you are put back on your feet, with an edge less. */
  private fallOut(): void {
    const { g } = this;
    const { player: p } = g;
    p.invuln = 0;
    p.dash.stop();
    if (!p.hurt(p.x, p.y + 60) || g.scene !== "bout") return;
    p.place(this.home.x, this.home.y - 200);
    p.invuln = PLAYER.invulnerable;
  }

  /** Where you have got to: somewhere to be put back to, or a way out. */
  private look(): void {
    const { player: p } = this.g;
    const room = this.room!;
    if (p.ground) {
      const a = room.anchors.find((q) => Math.abs(q.x - p.x) < 60 && Math.abs(q.y - p.y) < 24);
      if (a) for (const t of this.page.things) t.keep?.();
      if (a && (a.x !== this.home.x || a.y !== this.home.y)) {
        this.home = { x: a.x, y: a.y, side: this.page.side };
        this.slips = 0;
        progress.reach(room.plan.id, this.home);
      }
    }
    const out = room.exits.find((e) => p.x > e.x0 && p.x < e.x1 && p.y > e.y0 && p.y < e.y1);
    if (!out && p.ground) this.foot = [Math.round(p.x), Math.round(p.y), this.page.side];
    if (!out || !this.lets(out)) return;
    // Out of the door with it is as good as anywhere.
    for (const t of this.page.things) t.keep?.();
    if (room.plan.id !== "bottom") {
      if (this.foot && this.floorAt(this.foot)) progress.outside(out.to, this.foot);
      this.leave(out.to);
      return;
    }
    const { room: to, from, at } = progress.into(out.to);
    this.leave(to, from, at);
  }

  /** Is that way open yet? */
  lets(e: Exit): boolean {
    return progress.opens(e.to);
  }

  /** Where the window goes. It holds on whatever you last stood on or bounced off, and never on anything outside the room. */
  aim(): { x: number; y: number } {
    const { player: p, cam } = this.g;
    const room = this.room!;
    if (this.boss) return { x: 0, y: 0 };
    const lead = Math.max(-90, Math.min(90, p.vx * 0.22));
    const x = p.x - SIZE / 2 + lead;
    const y = Math.max(p.y - 720, Math.min(p.y - 300, cam.foot - 620));
    return { x: Math.max(0, Math.min(room.wide - SIZE, x)), y: Math.max(0, Math.min(room.high - SIZE, y)) };
  }
}
