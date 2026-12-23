/**
 * How often would somebody get through each stretch of road? Three modelled pairs of hands try every one;
 * see hand.js for what they can and can't do, and routes.js for what they mean to do.
 *
 *   npm run build && npm run qa:hands        [--road up,right] [--tries 60]
 *
 * Fails if a stretch falls below what a first-timer, or somebody practised, should manage.
 */
import path from "path";
import { fileURLToPath } from "url";
import { arg, open } from "./browser.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const FLOOR = { first: 40, good: 80 };
const SIDES = ["up", "right", "down"];
const LEGS = { up: 7, right: 5, down: 4 };
const only = arg("road", "");
const tries = Number(arg("tries", "60"));

const { page, errors, close } = await open();
const jobs = SIDES.filter((r) => !only || only.split(",").includes(r)).flatMap((road) =>
  Array.from({ length: LEGS[road] }, (_, leg) => ({ road, leg }))
);
const rows = await Promise.all(
  jobs.map(async ({ road, leg }) => {
    const p = await page();
    for (const f of ["hand.js", "routes.js"]) await p.addScriptTag({ path: path.join(here, f) });
    return p.evaluate(
      ([side, road, leg, tries]) => {
        const row = { road, leg };
        for (const skill of ["first", "warm", "good"]) {
          const r = window.hand({ side, leg, route: window.ROUTES[road][leg], skill, tries });
          row[skill] = r.rate;
          row[`${skill} s`] = r.seconds;
        }
        return row;
      },
      [SIDES.indexOf(road), road, leg, tries]
    );
  })
);
await close();
console.table(rows);
const low = rows.filter((r) => r.first < FLOOR.first || r.good < FLOOR.good);
for (const r of low) console.log(`${r.road} ${r.leg} is too hard: first-timer ${r.first}%, practised ${r.good}%`);
if (errors.length) console.log([...new Set(errors)].join("\n"));
if (low.length || errors.length) process.exit(1);
console.log("Every stretch is within reach.");
