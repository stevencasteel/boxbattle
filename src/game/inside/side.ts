import type { Side } from "./bosses/poses";

/** Which side of the page. Everything in the box is cut out of one, so everything has one, or is right through it. */
export type { Side };
export type Where = Side | "both";

export const other = (s: Side): Side => (s === "front" ? "back" : "front");
/** Can somebody on this side touch what is there? */
export const on = (w: Where, s: Side): boolean => w === "both" || w === s;

/** Anything, and the side of the page it is cut out of. */
export type Sided<T> = T & { side: Where };
