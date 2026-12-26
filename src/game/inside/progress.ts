import { persist, save, type Boxed } from "@/game/save";
import { FACES, isRoom, type FaceId } from "./faces";

/** How far you have got inside the box, and which of its ways are open to you because of it. It is written down as it happens. */

const fresh = (): Boxed => ({
  won: [],
  worn: { front: null, back: null },
  cuts: [],
  room: null,
  time: 0,
  falls: 0,
  stack: null,
  seam: null,
});

/** Seconds and falls that haven't been written down yet. */
let owed = 0;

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

  /** The last one was won a moment ago, and nobody has said anything about it yet. */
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

  /** You are in this room now, and that is where you will begin next time. */
  reach(room: string): void {
    this.now.room = room;
    this.write();
  },

  /** All the way up the seam, in this long. */
  climbed(time: number): void {
    if (this.now.seam === null || time < this.now.seam) this.now.seam = time;
    this.write();
  },

  win(face: FaceId): void {
    this.news = !this.has(face);
    if (this.news) {
      this.now.won.push(face);
      // Straight on to you, if there is a side of you with nothing on it.
      const { worn } = this;
      if (!worn.front) worn.front = face;
      else if (!worn.back) worn.back = face;
    }
    this.now.room = "bottom";
    this.write();
  },

  fell(): void {
    this.now.falls++;
  },

  spend(s: number): void {
    owed += s;
  },

  write(): void {
    this.now.time += owed;
    owed = 0;
    persist();
  },
};
