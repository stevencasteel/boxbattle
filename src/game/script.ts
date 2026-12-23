import { DT } from "./tuning";

/** Anything that takes time, written down in the order it happens. One step of it is one tick. */
export type Script = Generator<void, void, void>;

export function* wait(s: number): Script {
  for (let t = 0; t < s; t += DT) yield;
}
