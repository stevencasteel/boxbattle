/**
 * Plays whole runs, from the first strike to the last word, faster than real time, and reports how long
 * they took and what did the damage. Fails if a run cannot be finished or anything throws.
 *
 *   npm run build && npm run qa:play
 *   npm run qa:play -- --skill 1     (one of 0.5, 1, 2: a third of the work, to run side by side)
 */
import path from "path";
import { fileURLToPath } from "url";
import { arg, open } from "./browser.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const { page, errors, close } = await open();
let failed = false;
try {
  const only = Number(arg("skill", 0));
  const jobs = (only ? [only] : [0.5, 1, 2]).flatMap((skill) => [1, 2, 3].map((seed) => ({ skill, seed })));
  const runs = await Promise.all(
    jobs.map(async (job) => {
      const p = await page();
      await p.addScriptTag({ path: path.join(here, "bot.js") });
      await p.addScriptTag({ path: path.join(here, "solver.js") });
      return p.evaluate(({ skill, seed }) => {
        const box = window.__BOX__;
        const g = box.game;
        g.reseed(seed);
        box.step(1);
        g.begin();
        const play = window.makeBot(skill);
        const spent = {};
        const deaths = {};
        const limit = 60 * 60 * 15;
        let stuck = "";
        for (let i = 0; i < limit && g.scene !== "done" && !stuck; i++) {
          const at = g.road ? `${["up", "right", "down", "home"][g.road.side]}` : `act ${g.fight + 1}`;
          const [run, falls] = [g.run.time, g.run.falls];
          if (g.scene === "road" && (g.player.ground || g.player.string || !g.road.leg)) {
            const { ok, keys, farthest } = window.solve({ hold: 9, beam: 60 });
            if (ok) window.replay(keys);
            else stuck = `${at} ${g.road.leg} at ${farthest}`;
          } else if (g.scene === "home") box.step(1, i % 90 < 60 ? ["left"] : ["left", "jump"], false);
          else if (g.core) box.step(1, Math.abs(g.core.x - g.player.x) > 60 ? [g.core.x > g.player.x ? "right" : "left"] : [], false);
          else box.step(1, g.scene === "fight" ? play() : [], false);
          spent[at] = (spent[at] ?? 0) + g.run.time - run;
          deaths[at] = (deaths[at] ?? 0) + g.run.falls - falls;
        }
        const row = Object.fromEntries(
          Object.entries(spent)
            .filter(([k]) => k !== "home" && k !== "act 7")
            .map(([k, v]) => [k, `${Math.round(v)}s${deaths[k] ? ` x${deaths[k]}` : ""}`])
        );
        if (!stuck && g.scene !== "done") stuck = `out of time in ${g.scene}`;
        return {
          skill,
          seed,
          finished: g.scene === "done",
          stuck,
          seconds: Math.round(g.run.time),
          falls: g.run.falls,
          notes: g.run.notes,
          ...row,
        };
      }, job);
    })
  );
  console.table(runs);
  failed = runs.some((r) => !r.finished) || errors.length > 0;
  if (errors.length) console.error(errors.join("\n"));
} finally {
  await close();
}
console.log(failed ? "FAILED" : "Every run reached the end, with no errors.");
process.exit(failed ? 1 : 0);
