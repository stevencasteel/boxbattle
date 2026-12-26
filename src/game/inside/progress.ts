import { persist, save, type Boxed } from "@/game/save";
import { FACES, type FaceId } from "./faces";

/** How far you have got inside the box, and which of its ways are open to you because of it. It is written down as it happens. */

const fresh = (): Boxed => ({ won: [], room: null, time: 0, falls: 0, stack: null, seam: null });

/** Seconds and falls that haven't been written down yet. */
let owed = 0;

export const progress = {
  get now(): Boxed {
    return (save.inside ??= fresh());
  },

  has(face: FaceId): boolean {
    return this.now.won.includes(face);
  },

  /** The first face teaches going through, so it comes first; the lid is only for somebody who has the other five. */
  opens(to: string): boolean {
    const face = FACES.find((f) => f.id === to || f.rooms[0]?.id === to);
    if (!face) return true;
    if (face === FACES[0]) return true;
    if (face.id === "lid") return FACES.every((f) => f === face || this.has(f.id));
    return this.has(FACES[0].id);
  },

  /** You are in this room now, and that is where you will begin next time. */
  reach(room: string): void {
    this.now.room = room;
    this.write();
  },

  win(face: FaceId): void {
    if (!this.has(face)) this.now.won.push(face);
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
