import { DOWN } from "./down";
import { HOME } from "./home";
import type { RoadPlan } from "./plan";
import { RIGHT } from "./right";
import { UP } from "./up";

/** The four sides of the world, in the order you go round them. */
export const ROADS: readonly RoadPlan[] = [UP, RIGHT, DOWN, HOME];
