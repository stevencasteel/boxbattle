import { wait, type Script } from "@/engine/script";
import { DT } from "@/engine/time";
import { audio } from "@/audio/audio";
import type { Shot } from "@/game/court/shots";
import type { King } from "@/game/king/king";
import type { Attack } from "./attack";
import { hold, throwLimb, throwPath, towardPlayer, warn } from "./common";

/** He throws parts of himself. They come back, and so can you make them. */
function* toss(k: King, count: number, rounds: number): Script {
  const { body } = k;
  for (let n = 0; n < rounds; n++) {
    const angles = new Array<number>(count).fill(0);
    const spin = body.spinSpeed;
    yield* warn(
      k,
      n === 0 ? 0.8 : 0.6,
      () => {
        const a = towardPlayer(k);
        for (let i = 0; i < count; i++) angles[i] = a + (i - (count - 1) / 2) * 0.6;
        return angles.map((b) => throwPath(k, b));
      },
      (t, locked, pose) => {
        if (locked) hold(k);
        body.stretchAxis = (angles[0] + angles[count - 1]) / 2;
        body.stretchTo = -0.2 * pose;
        body.spinSpeed = -3 * t * Math.sign(spin);
        // The ones that are going, out in front; the rest of him tucked in behind.
        const out = new Set<number>();
        for (const b of angles) {
          const i = body.limbToward(b, out);
          if (i >= 0) out.add(i);
        }
        body.limbsTo = 1 - 0.25 * pose;
        body.cock(out, pose);
        // And there he stays, so that they are the same ones when he lets go.
        if (locked) body.steer = 0;
      }
    );
    const taken = new Set<number>();
    const flung: Shot[] = [];
    for (const a of angles) {
      const i = body.limbToward(a, taken);
      if (i < 0) continue;
      taken.add(i);
      flung.push(throwLimb(k, i, a, 1250, "out"));
    }
    k.drifting = true;
    body.cock();
    body.steer = null;
    body.limbsTo = 1;
    body.stretchTo = null;
    body.stretch = 0.28;
    body.spinSpeed = 9 * Math.sign(spin);
    body.sizeV += 3;
    audio.king.throwPoint();
    const { surprised } = k.manner;
    if (surprised) k.face.awe = 0.45;
    let called = false;
    for (let t = 0; t < 3 && flung.some((s) => s.alive); t += DT) {
      body.spinSpeed += (0.35 * Math.sign(spin) - body.spinSpeed) * 3 * DT;
      if (!called && flung.some((s) => s.mode === "home")) {
        called = true;
        // He sends for them; or he sees that they are on their way, and he meant that all along.
        if (surprised) k.face.gloat = 0.7;
        else body.sizeV -= 3;
      }
      yield;
    }
    body.spinSpeed = spin;
    yield* wait(0.18 / k.tempo);
  }
}

/** His points at you, two at a time, twice. */
export const TOSS = [{ name: "toss", run: (k) => toss(k, 2, 2) }] as const satisfies readonly Attack[];
