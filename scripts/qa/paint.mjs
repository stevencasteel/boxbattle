/**
 * Draws the whole game, from the first strike to the results, and fails if anything throws while it is being drawn.
 * The other bots only play it, and a picture that can't be drawn doesn't stop a game from being won. Every tick of
 * the scenes between is drawn, and every third of the fights and the roads.
 *
 * And every room and every fight in the box, on both sides of the page.
 *
 *   npm run build && npm run qa:paint      [--only fight3,home,corrugate-2,punch]
 */
import path from "path";
import { fileURLToPath } from "url";
import { arg, open } from "./browser.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
/** Each begins where the one before it leaves off, so that they can be done side by side. The long ones go first. */
const PARTS = ["fight6", "right", "down", "up", "fight5", "fight4", "fight3", "fight2", "opening", "home", "again", "door"];
let jobs = arg("only", "") ? arg("only", "").split(",") : null;

const draw = (part) => {
  const box = window.__BOX__;
  const g = box.game;
  const faults = {};
  const seen = {};
  let ticks = 0;
  const where = () => (g.road ? `${g.scene} on road ${g.road.side + 1}` : `${g.scene}, fight ${g.fight + 1}`);
  const paint = () => {
    const w = where();
    seen[w] = (seen[w] ?? 0) + 1;
    if ((g.scene === "fight" || g.scene === "road") && ticks++ % 3) return;
    try {
      g.redraw();
    } catch (e) {
      const k = `${w}: ${e.message}`;
      faults[k] = (faults[k] ?? 0) + 1;
    }
  };
  const step = (held = []) => {
    box.step(1, held, false);
    paint();
  };

  g.reseed(1);
  step();
  const sides = { up: 0, right: 1, down: 2, home: 3 };
  if (part in sides && part !== "home") g.debugRoad(sides[part]);
  else if (part.startsWith("fight")) g.debugFight(Number(part[5]) - 1);
  else if (part === "home") {
    // The last thing on the way down is the way into it.
    g.debugRoad(2, 99);
  } else {
    if (part === "again" || part === "door") g.run.finish();
    g.toTitle();
    for (let i = 0; i < 120; i++) step();
    // The second time, everything leads into the box, unless it was by way of _Once more, then?_
    g.again = part === "again";
    g.begin();
  }
  const first = where();
  const play = window.makeBot(2);
  let was = "";
  let since = 0;
  let left = false;
  // Until the next fight or the next road has properly begun.
  for (let i = 0; i < 60 * 60 * 6; i++) {
    const w = where();
    if (w !== was) [was, since] = [w, 0];
    since++;
    if (
      w !== first &&
      (g.scene === "fight" || g.scene === "road") &&
      ![0, 3].includes(g.road?.side ?? -1) &&
      since > 60 &&
      part !== "opening" &&
      part !== "again" &&
      part !== "home"
    )
      return { faults, seen, stuck: "" };
    if ((part === "opening" || part === "again") && g.road && since > 60) return { faults, seen, stuck: "" };
    if (part === "door" && g.scene === "inside" && since > 200) return { faults, seen, stuck: "" };
    if (g.scene === "done" && since > 240) return { faults, seen, stuck: "" };
    const p = g.player;
    if (g.scene === "fight") {
      // One fall, to see it; and after a good while of it he is helped along.
      if (since === 400 && !left) {
        left = true;
        p.invuln = 0;
        p.edges = [true, false, false, false];
        p.hurt(p.x + 10, p.y);
      } else p.invuln = Math.max(p.invuln, 0.5);
      if (since > 3000 && since % 200 === 0) {
        if (g.shield.exposed) g.duel.wound(999, 0);
        else g.duel.breach();
      }
      step(play());
    } else if (g.scene === "road") {
      if (g.road.leg && p.ground && !left) {
        left = true;
        p.invuln = 0;
        p.hurt(p.x + 10, p.y);
        step();
      } else if (p.ground || p.string || !g.road.leg) {
        const { ok, keys, farthest } = window.solve({ hold: 9, beam: 60 });
        if (!ok) return { faults, seen, stuck: `${w} at ${farthest}` };
        const { road } = g;
        way: for (const [move, n, hold] of keys)
          for (let k = 0; k < n; k++) {
            for (const a of ["left", "right", "up", "down", "jump", "slash", "dash"])
              g.input.script(a, move.includes(a) && (k < hold - 1 || a === "left" || a === "right"));
            g.input.poll();
            g.tick();
            g.clock.hold = 0;
            paint();
            if (g.road !== road) break way;
          }
      } else step();
    } else if (g.scene === "home") step(since % 90 < 60 ? ["left"] : ["left", "jump"]);
    else if (g.core && Math.abs(g.core.x - p.x) > 60) step([g.core.x > p.x ? "right" : "left"]);
    else step();
  }
  return { faults, seen, stuck: `out of time in ${where()}` };
};

/** One room in the box: all of it from end to end, going through now and then. Or one fight, all the way, and then lost. */
const inside = (room) => {
  const { game: g, step } = window.__BOX__;
  const faults = {};
  let n = 0;
  const paint = () => {
    n++;
    try {
      g.redraw();
    } catch (e) {
      const k = `${room}, ${g.scene}: ${e.message}`;
      faults[k] = (faults[k] ?? 0) + 1;
    }
  };
  g.reseed(1);
  g.debugInside(room);
  if (g.inside.boss) {
    const hand = window.makeHand(2);
    let last = null;
    for (let i = 0; i < 60 * 150 && g.scene !== "done"; i++) {
      last = g.inside.boss ?? last;
      step(1, g.scene === "bout" ? hand() : [], false);
      if (i % 2) paint();
      if (!g.inside.boss && last && !g.inside.out.on) break;
    }
    g.debugInside(room);
    for (let i = 0; i < 400 && g.scene !== "bout"; i++) step(1, [], false);
    for (let i = 0; i < 4; i++) {
      g.player.invuln = 0;
      g.player.hurt(g.player.x + 10, g.player.y);
      for (let k = 0; k < 100; k++) {
        step(1, [], false);
        paint();
      }
    }
  } else {
    const { wide, high } = g.inside.room;
    for (let y = 300; y <= high - 200; y += 500)
      for (let x = 200; x <= wide - 100; x += 500) {
        if (g.inside.room?.plan.id !== room) g.debugInside(room);
        g.player.place(x, y);
        g.player.invuln = 9;
        for (let i = 0; i < 40; i++) {
          step(1, i === 12 ? ["right", "dash"] : i > 24 && i < 28 ? ["slash"] : [], false);
          if (i % 2) paint();
        }
      }
  }
  return { faults, seen: { [room]: n }, stuck: "" };
};

const { page, errors, close } = await open();
if (!jobs) {
  const p = await page();
  jobs = [...PARTS, ...(await p.evaluate(() => window.__BOX__.rooms().map((r) => r.id)))];
  await p.context().close();
}
const total = jobs.length;
const drawn = {};
const wrong = [];
const one = async () => {
  while (jobs.length) {
    const part = jobs.shift();
    const p = await page({ viewport: { width: 520, height: 420 } });
    await p.addScriptTag({ path: path.join(here, "bot.js") });
    await p.addScriptTag({ path: path.join(here, "solver.js") });
    await p.addScriptTag({ path: path.join(here, "hand-inside.js") });
    const known = PARTS.includes(part) || /^fight\d$/.test(part);
    const { faults, seen, stuck } = await p.evaluate(known ? draw : inside, part);
    for (const [k, n] of Object.entries(seen)) drawn[k] = (drawn[k] ?? 0) + n;
    for (const [k, n] of Object.entries(faults)) wrong.push(`${part}: ${k} (${n} times)`);
    if (stuck) wrong.push(`${part}: got no further. ${stuck}`);
    await p.context().close();
  }
};
await Promise.all(Array.from({ length: Math.min(4, total) }, one));
await close();

console.table(drawn);
if (errors.length) wrong.push(...errors);
console.log(wrong.length ? `FAILED\n  ${wrong.join("\n  ")}` : "All of it can be drawn.");
process.exit(wrong.length ? 1 : 0);
