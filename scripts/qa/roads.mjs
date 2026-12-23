/**
 * Proves that every stretch of every road can be finished without being touched, starting from the ledge
 * before it, by finding a way to do it: once as fast as it can, and once with slow hands and no dash.
 * Also that there is a bell to every shape, no more and no fewer, on every shield and every stretch.
 *
 *   npm run build && npm run qa:roads
 *   npm run qa:roads -- --road up     (or right, or down: a part of the work, to run side by side)
 */
import path from "path";
import { fileURLToPath } from "url";
import { arg, open } from "./browser.mjs";

const solver = path.join(path.dirname(fileURLToPath(import.meta.url)), "solver.js");
const { page, errors, close } = await open();
let failed = true;
try {
  const only = ["up", "right", "down"].indexOf(arg("road", ""));
  const jobs = [
    [0, 7],
    [1, 5],
    [2, 4],
  ]
    .filter(([side]) => only < 0 || side === only)
    .flatMap(([side, legs]) => Array.from({ length: legs }, (_, leg) => [side, leg]));
  const found = await Promise.all(
    jobs.map(async ([side, leg]) => {
      const p = await page();
      await p.addScriptTag({ path: solver });
      const r = await p.evaluate(
        ([side, leg]) => {
          const box = window.__BOX__;
          box.step(1, [], false);
          box.game.debugRoad(side, leg);
          box.step(20, [], false);
          // Everything on this stretch that can light anything, and what it lights.
          const g = box.game;
          const { n } = g.melody.ward;
          const { dx, dy } = g.road.plan;
          const ends = g.road.plan.locks.map((_, i) =>
            g.road.plan.rests[i] ? g.road.plan.rests[i].x * dx + g.road.plan.rests[i].y * dy : Infinity
          );
          const here = (q) => {
            const d = (q.x + (q.w ?? 0) / 2) * dx + q.y * dy;
            return d < ends[leg] && d > (leg ? ends[leg - 1] : -Infinity);
          };
          const marks = [
            ...g.arena.bells.filter((b) => b.of === "road"),
            ...g.arena.slabs.filter((s) => s.of === "road"),
            ...(g.road.plan.shed ?? []).map((q, i) => ({ ...q, marks: g.road.shedMarks[i] })),
          ]
            .filter((q) => q.marks.length && here(q))
            .flatMap((q) => q.marks);
          const paired = marks.length === n && new Set(marks).size === n;
          const fast = window.solve({ beam: 110 });
          const slow = window.solve({ hold: 12, dash: false, beam: 160, limit: 200 });
          return {
            leg,
            shapes: n,
            bells: marks.length,
            paired,
            best: fast.seconds,
            notes: fast.pogos,
            unhurried: slow.seconds,
            "unhurried notes": slow.pogos,
            stuck: fast.ok && slow.ok ? "" : `${fast.farthest}, ${slow.farthest}`,
          };
        },
        [side, leg]
      );
      return { road: ["up", "right", "down"][side], ...r };
    })
  );
  console.table(found);
  const p = await page();
  const shields = await p.evaluate(() => {
    const { game: g, step } = window.__BOX__;
    const out = [];
    for (let act = 0; act < 6; act++) {
      g.debugFight(act);
      for (let i = 0; i < 4; i++) {
        step(2, [], false);
        const marks = g.arena.bells.filter((b) => !b.going).flatMap((b) => b.marks);
        out.push({
          fight: act + 1,
          shield: i + 1,
          shapes: g.melody.ward.n,
          bells: marks.length,
          paired: marks.length === g.melody.ward.n && new Set(marks).size === g.melody.ward.n,
        });
        g.player.invuln = 9;
        g.shield.openFor = 1;
        g.shield.open = 0.02;
        step(4, [], false);
      }
    }
    return out;
  });
  const odd = [...found, ...shields].filter((r) => !r.paired);
  if (odd.length) console.table(odd);
  console.log(odd.length ? "There are not as many bells as shapes." : "A bell to every shape.");
  failed = found.some((r) => r.stuck) || odd.length > 0 || errors.length > 0;
  if (errors.length) console.error(errors.join("\n"));
} finally {
  await close();
}
console.log(failed ? "FAILED" : "There is a way through all of it.");
process.exit(failed ? 1 : 0);
