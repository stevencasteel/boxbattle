import { attempt } from "@/game/court/hypercube";
import type { Attack } from "./attack";

/** What comes after a cube. He tries it once, as soon as he has only one bar left at the very end. */
export const HYPERCUBE = [{ name: "hypercube", due: (g) => g.solids.grand.due, run: attempt }] as const satisfies readonly Attack[];
