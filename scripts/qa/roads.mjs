/**
 * Proves that every stretch of every road can be finished without being touched, starting from the ledge
 * before it, by finding a way to do it: once as fast as it can, and once with slow hands and no dash.
 *
 *   npm run build && npm run qa:roads
 */
import path from "path";
import { fileURLToPath } from "url";
import { open } from "./browser.mjs";

const solver = path.join(path.dirname(fileURLToPath(import.meta.url)), "solver.js");
const { page, errors, close } = await open();
let failed = true;
try {
  const jobs = [[0, 4], [1, 3], [2, 3]].flatMap(([side, legs]) => Array.from({ length: legs }, (_, leg) => [side, leg]));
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
          const fast = window.solve();
          const slow = window.solve({ hold: 12, dash: false, beam: 160, limit: 200 });
          return { leg, best: fast.seconds, notes: fast.pogos, unhurried: slow.seconds, "unhurried notes": slow.pogos, stuck: fast.ok && slow.ok ? "" : `${fast.farthest}, ${slow.farthest}` };
        },
        [side, leg],
      );
      return { road: ["up", "right", "down"][side], ...r };
    }),
  );
  console.table(found);
  failed = found.some((r) => r.stuck) || errors.length > 0;
  if (errors.length) console.error(errors.join("\n"));
} finally {
  await close();
}
console.log(failed ? "FAILED" : "There is a way through all of it.");
process.exit(failed ? 1 : 0);
