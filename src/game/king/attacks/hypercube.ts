import { attempt } from "@/game/court/solids/hypercube";
import type { Attack } from "./attack";

/** What comes after a cube. He tries it once, as soon as he has only one bar left at the very end. */
export const HYPERCUBE = [{ name: "hypercube", due: (g) => g.solids.hypercube.due, run: attempt }] as const satisfies readonly Attack[];
