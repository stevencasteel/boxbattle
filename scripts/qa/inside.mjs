/**
 * Goes through the box: every room of every face, from the way in to the way out, without being touched. A room that this can't
 * find a way through may still have one; a room that it can does. Also that nothing in the picture of a room is a mistake.
 *
 *   npm run build && npm run qa:inside
 *   npm run qa:inside -- --face corrugate      (or --room corrugate-2)
 *   npm run qa:inside -- --slow                (as somebody unhurried would, as well)
 *   npm run qa:inside -- --without             (with everything that moves taken out. A room that can still be done never needed it)
 */
import path from "path";
import { fileURLToPath } from "url";
import { arg, open } from "./browser.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const { page, errors, close } = await open();
let failed = true;
try {
  const p0 = await page();
  const jobs = await p0.evaluate(() => [
    ...window.__BOX__.faces.flatMap((f) => f.rooms.map((r, i) => ({ face: f.id, room: r.id, to: f.rooms[i + 1]?.id ?? f.den.id }))),
    ...window.__BOX__.seam.slice(0, -1).map((r, i, all) => ({ face: "seam", room: r.id, to: all[i + 1]?.id ?? "seam-top" })),
  ]);
  const [face, room, slow] = [arg("face", null), arg("room", null), process.argv.includes("--slow")];
  const without = process.argv.includes("--without");
  const queue = jobs.filter((j) => (!face || j.face === face) && (!room || j.room === room));
  const rows = [];
  await Promise.all(
    Array.from({ length: 3 }, async () => {
      for (let j; (j = queue.shift()); ) {
        const p = await page();
        await p.addScriptTag({ path: path.join(here, "through.js") });
        const r = await p.evaluate(
          ([{ room, to }, slow, without]) => {
            const box = window.__BOX__;
            const go = (how) => {
              box.game.debugInside(room);
              if (without) {
                const { page } = box.game.inside;
                const gone = new Set(page.things.flatMap((t) => t.leaves ?? []));
                page.things = [];
                page.leaves = page.leaves.filter((s) => !gone.has(s));
                page.refresh();
              }
              box.step(20, [], false);
              return window.through(to, how);
            };
            const tell = ({ ok, legs }) =>
              ok
                ? `${legs.length} legs, ${legs.reduce((a, l) => a + l.seconds, 0).toFixed(1)}s, ${legs.reduce((a, l) => a + l.dashes, 0)} through`
                : `STUCK after ${legs.length - 1}, ${legs.at(-1).farthest} away at ${legs.at(-1).at}`;
            const fast = go({});
            const unhurried = slow ? go({ hold: 11, beam: 140, limit: 160 }) : null;
            return { ok: fast.ok && (!unhurried || unhurried.ok), fast: tell(fast), ...(unhurried && { unhurried: tell(unhurried) }) };
          },
          [j, slow, without]
        );
        rows.push({ room: j.room, ...r });
        await p.close();
      }
    })
  );
  rows.sort((a, b) => jobs.findIndex((j) => j.room === a.room) - jobs.findIndex((j) => j.room === b.room));
  console.table(rows);
  failed = rows.some((r) => r.ok === without);
} finally {
  await close();
}
if (errors.length) console.error(errors);
process.exit(failed || errors.length ? 1 : 0);
