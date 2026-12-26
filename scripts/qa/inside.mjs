/**
 * Goes through the box: every room of every face, from the way in to the way out, without being touched. A room that this can't
 * find a way through may still have one; a room that it can does. Also that nothing in the picture of a room is a mistake.
 *
 *   npm run build && npm run qa:inside
 *   npm run qa:inside -- --face corrugate      (or --room corrugate-2)
 *   npm run qa:inside -- --slow                (as somebody unhurried would, as well)
 *   npm run qa:inside -- --without             (with everything that moves taken out. A room that can still be done never needed it)
 *   npm run qa:inside -- --flat                (as somebody who can't go through the page. Every room of corrugate ought to stop them)
 *   npm run qa:inside -- --room board-1 --without arm
 *                                              (from each place you are put back to, is there still a way on with none of those
 *                                               in the room? If a room is about something, there shouldn't be)
 */
import path from "path";
import { fileURLToPath } from "url";
import { arg, open } from "./browser.mjs";

/** The room without any of these in it: how far you get from each place in it. The last of them is by the way out. */
const bare = ([{ room, to }, kind]) => {
  const { game: g, step } = window.__BOX__;
  const rows = [];
  g.debugInside(room);
  const places = g.inside.room.anchors.map((a) => ({ ...a }));
  for (const a of places) {
    g.debugInside(room);
    const { page } = g.inside;
    const out = page.things.filter((t) => t.kind === kind);
    page.things = page.things.filter((t) => t.kind !== kind);
    page.leaves = page.leaves.filter((s) => !out.some((t) => t.leaves?.includes(s)));
    page.brads = page.brads.filter((b) => !out.some((t) => t.pins?.includes(b)));
    page.refresh();
    g.inside.home = { x: a.x, y: a.y, side: "front" };
    g.player.renew(a.x, a.y);
    step(20, [], false);
    const [l] = window.through(to, { replay: false, limit: 100 }).legs;
    rows.push({ room, from: `${Math.round(a.x)} ${Math.round(a.y)}`, "goes without": l.ok, seconds: l.seconds, "gets to": l.at });
  }
  return rows;
};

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
  // Without everything that moves, or without one kind of it.
  const at = process.argv.indexOf("--without");
  const kind = at < 0 || (process.argv[at + 1] ?? "--").startsWith("--") ? null : process.argv[at + 1];
  const without = at >= 0 && !kind;
  const flat = process.argv.includes("--flat");
  const queue = jobs.filter((j) => (!face || j.face === face) && (!room || j.room === room));
  const rows = [];
  await Promise.all(
    Array.from({ length: 3 }, async () => {
      for (let j; (j = queue.shift()); ) {
        const p = await page();
        await p.addScriptTag({ path: path.join(here, "through.js") });
        if (kind) {
          rows.push(...(await p.evaluate(bare, [j, kind])));
          await p.close();
          continue;
        }
        const r = await p.evaluate(
          ([{ room, to }, slow, without, flat]) => {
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
              if (flat) box.game.inside.page.turn = () => false;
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
          [j, slow, without, flat]
        );
        rows.push({ room: j.room, ...r });
        await p.close();
      }
    })
  );
  rows.sort((a, b) => jobs.findIndex((j) => j.room === a.room) - jobs.findIndex((j) => j.room === b.room));
  console.table(rows);
  failed = !kind && rows.some((r) => r.ok === (without || flat));
  // Two offcuts to a face, or what they are for is never made.
  const cuts = await p0.evaluate(() =>
    window.__BOX__.faces.map((f) => [f.id, f.rooms.reduce((n, r) => n + r.map.join("").split("c").length - 1, 0)])
  );
  const short = cuts.filter(([id, n]) => n !== 2 && !room && (!face || id === face));
  if (short.length) {
    console.error(`Offcuts: ${short.map(([id, n]) => `${n} in ${id}`).join(", ")}, and there ought to be 2`);
    failed = true;
  }
} finally {
  await close();
}
if (errors.length) console.error(errors);
process.exit(failed || errors.length ? 1 : 0);
