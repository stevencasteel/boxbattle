/**
 * Plays whole runs, from the first strike to the last word, faster than real time, and reports how long
 * they took and what did the damage. Fails if a run cannot be finished or anything throws.
 *
 *   npm run build && npm run qa:play
 */
import path from "path";
import { fileURLToPath } from "url";
import { open } from "./browser.mjs";

const bot = path.join(path.dirname(fileURLToPath(import.meta.url)), "bot.js");
const { page, errors, close } = await open();
let failed = false;
try {
  const jobs = [0.5, 1, 2].flatMap((skill) => [1, 2, 3, 4].map((seed) => ({ skill, seed })));
  const runs = await Promise.all(
    jobs.map(async (job) => {
      const p = await page();
      await p.addScriptTag({ path: bot });
      return p.evaluate(({ skill, seed }) => {
        const box = window.__BOX__;
        const g = box.game;
        g.reseed(seed);
        box.step(1);
        g.begin();
        const play = window.makeBot(skill);
        const phases = [];
        let from = 0;
        let phase = 0;
        const limit = 60 * 60 * 12;
        let i = 0;
        for (; i < limit && g.scene !== "done"; i++) {
          const walk = g.core ? (Math.abs(g.core.x - g.player.x) > 55 ? [g.core.x > g.player.x ? "right" : "left"] : []) : null;
          box.step(1, walk ?? play(), false);
          if (g.king.phase !== phase || (g.scene === "ending" && phases.length === phase)) {
            phases.push(Math.round(g.run - from));
            from = g.run;
            phase = g.king.phase;
          }
        }
        return { skill, seed, finished: g.scene === "done", seconds: Math.round(g.run), phases: phases.slice(0, 3).join("/"), deaths: g.deaths, melody: g.longest };
      }, job);
    }),
  );
  console.table(runs);
  failed = runs.some((r) => !r.finished) || errors.length > 0;
  if (errors.length) console.error(errors.join("\n"));
} finally {
  await close();
}
console.log(failed ? "FAILED" : "Every run reached the end, with no errors.");
process.exit(failed ? 1 : 0);
