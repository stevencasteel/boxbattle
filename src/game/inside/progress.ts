import { persist, save, type Boxed } from "@/game/save";
import { FACES, isRoom, type FaceId } from "./faces";
import { other, type Side } from "./side";

/** How far you have got inside the box, and which of its ways are open to you because of it. It is written down as it happens. */

const fresh = (): Boxed => ({
  won: [],
  worn: { front: null, back: null },
  cuts: [],
  room: null,
  at: null,
  places: {},
  out: false,
  time: 0,
  falls: 0,
  stack: null,
  bare: null,
  seam: null,
  climb: null,
  lost: {},
  last: null,
  told: [],
  counted: 0,
  hung: 0,
  seen: 0,
});

/** Seconds and falls that haven't been written down yet. */
let owed = 0;

/** Somewhere to be put back to. */
interface Place {
  x: number;
  y: number;
  side: Side;
}

export const progress = {
  get now(): Boxed {
    return (save.inside ??= fresh());
  },

  /** They have never been in. */
  get fresh(): boolean {
    return !save.inside?.room;
  },

  /** What is on each side of you. */
  get worn(): { front: FaceId | null; back: FaceId | null } {
    return this.now.worn as { front: FaceId | null; back: FaceId | null };
  },

  /** The last one was won a moment ago, and the way it opens hasn't been seen to open yet. */
  news: false,

  has(face: FaceId): boolean {
    return this.now.won.includes(face);
  },

  /** The first face teaches going through, so it comes first; the lid is only for somebody who has the other five. */
  opens(to: string): boolean {
    const face = FACES.find((f) => f.rooms[0].id === to);
    if (!face) return isRoom(to);
    if (face === FACES[0]) return true;
    if (face.id === "lid") return FACES.every((f) => f === face || this.has(f.id));
    return this.has(FACES[0].id);
  },

  /** You are in this room now, and this is where in it you will begin next time. */
  reach(room: string, { x, y, side }: Place): void {
    this.now.room = room;
    this.now.at = [x, y, side];
    this.mark(room);
    this.write();
  },

  /** As far as you have got in the face that this room is in, for the next time you go into it. Going back for something changes nothing. */
  mark(room: string): void {
    const { places, at } = this.now;
    const face = FACES.find((f) => f.den.id === room || f.rooms.some((r) => r.id === room));
    if (!face || this.has(face.id)) return;
    const far = (id: string) => (id === face.den.id ? face.rooms.length : face.rooms.findIndex((r) => r.id === id));
    const been = places[face.id];
    // Outside their door is as far as there is.
    if (!been || (!been.door && far(room) >= far(been.room))) places[face.id] = { room, at };
  },

  /** You are on your way in to whoever is at the end of it, from here: and here is where you will be put down, the next time. */
  outside(den: string, at: Boxed["at"]): void {
    const face = FACES.find((f) => f.den.id === den);
    if (!face || this.has(face.id)) return;
    this.now.places[face.id] = { room: face.rooms[face.rooms.length - 1].id, at, door: true };
    this.write();
  },

  /**
   * Where you come in, going into a face from the bottom of the box: where you had got to in it. If that was as far as whoever is
   * at the end of it, you are put down outside their door. Once it is won it begins at the beginning.
   */
  into(to: string): { room: string; from?: string; at: Boxed["at"] } {
    const face = FACES.find((f) => f.rooms[0].id === to);
    const been = face && this.now.places[face.id];
    if (!face || !been || !isRoom(been.room)) return { room: to, from: "bottom", at: null };
    if (been.room === face.den.id) return { room: face.rooms[face.rooms.length - 1].id, from: face.den.id, at: null };
    return { room: been.room, at: been.at };
  },

  /** All the way up the seam, in this long. */
  climbed(time: number): void {
    if (this.now.seam === null || time < this.now.seam) this.now.seam = time;
    this.write();
  },

  /** Has this been said, or done, before? It has now. */
  tell(what: string): boolean {
    if (this.now.told.includes(what)) return false;
    this.now.told.push(what);
    this.write();
    return true;
  },

  /** Beaten. It is yours from this moment, whatever happens to the page. */
  win(face: FaceId): void {
    this.news = !this.has(face);
    if (this.news) this.now.won.push(face);
    this.now.room = "bottom";
    this.now.at = null;
    delete this.now.places[face];
    this.write();
  },

  /**
   * Straight on to you: on whichever side of you has nothing on it, or else on this one, and what was there has to go. Returns
   * what that was.
   */
  putOn(face: FaceId, side: Side): FaceId | null {
    const { worn } = this;
    if (worn.front === face || worn.back === face) return null;
    const free = !worn[side] ? side : !worn[other(side)] ? other(side) : side;
    const was = worn[free];
    worn[free] = face;
    this.write();
    return was;
  },

  fell(who?: string): void {
    this.now.falls++;
    if (who) this.now.lost[who] = (this.now.lost[who] ?? 0) + 1;
  },

  spend(s: number): void {
    owed += s;
    if (this.now.climb !== null) this.now.climb += s;
  },

  write(): void {
    this.now.time += owed;
    owed = 0;
    persist();
  },
};
