/** Stand-ins, until the real ones are written. */
import { player } from "./player";

const nothing = (..._: unknown[]): void => {};

export const inside = {
  through: nothing as (back: boolean) => void,
  knock: (): void => player.land(0.5),
  brad: (_k: number, x: number): void => player.strike("mote", x),
  thread: nothing as (x: number) => void,
  heavy: nothing as (x: number, hard: number) => void,
  bossHurt: (x: number): void => player.strike("king", x),
  stagger: nothing as () => void,
  breakSection: nothing as () => void,
  bossDown: nothing as () => void,
  face: nothing as () => void,
  lid: nothing as () => void,
};
