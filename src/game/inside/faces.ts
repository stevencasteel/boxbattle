import type { Game } from "@/game/game";
import type { Boss, BossId } from "./bosses/boss";
import type { Room, RoomPlan } from "./room";
import { board } from "./rooms/board";
import { bottom } from "./rooms/bottom";
import { corrugate } from "./rooms/corrugate";
import { lid } from "./rooms/lid";
import { SEAM } from "./rooms/seam";
import { workbasket } from "./rooms/workbasket";
import { spill } from "./rooms/spill";

/** The six faces of the box, in the order they lie when it is opened out: which rooms each has, and who is at the end of it. */

export type FaceId = "corrugate" | "workbasket" | "board" | "spill" | "post" | "lid";

/** A room with somebody in it. One window's worth, and it never moves. */
export interface DenPlan extends RoomPlan {
  who: (g: Game, room: Room) => Boss;
}

export interface Face {
  id: FaceId;
  boss: BossId;
  /** In order. The way out of the last of them is the way in to the den. */
  rooms: readonly RoomPlan[];
  den: DenPlan;
}

export const FACES: readonly Face[] = [corrugate, workbasket, board, spill, lid];

const ROOMS = new Map<string, RoomPlan>([bottom, ...SEAM, ...FACES.flatMap((f) => [...f.rooms, f.den])].map((r) => [r.id, r]));

export { SEAM };

/** The one with that name. A name nobody knows is somewhere that isn't there any more, and you come in at the bottom. */
export const roomPlan = (id: string): RoomPlan => ROOMS.get(id) ?? bottom;
export const isRoom = (id: string): boolean => ROOMS.has(id);
export const everyRoom = (): RoomPlan[] => [...ROOMS.values()];
