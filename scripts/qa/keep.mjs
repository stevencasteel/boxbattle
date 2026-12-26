/**
 * What is kept in the browser, and the few things in the menus that could lose it: beginning again where you left
 * off, two tabs at once, starting over, Unbreakable and the times, and a source viewer that can't be fetched.
 *
 *   npm run build && npm run qa:keep
 */
import { open } from "./browser.mjs";

const { page, errors, close } = await open();
const wrong = [];
const is = (what, got, want) => {
  const [a, b] = [JSON.stringify(got), JSON.stringify(want)];
  if (a !== b) wrong.push(`${what}: ${a}, and not ${b}`);
};
const kept = (p) => p.evaluate(() => JSON.parse(localStorage.getItem("box-battle") ?? "{}").kept ?? null);
const begin = (p) =>
  p.evaluate(() => {
    const { game: g, step } = window.__BOX__;
    step(1);
    g.begin();
    step(150);
    return [g.scene, g.road ? g.road.side : g.fight, g.road?.leg ?? 0];
  });
const again = async (p) => {
  await p.reload();
  await p.waitForFunction(() => window.__BOX__);
};
/** Another page that keeps its things in the same place. */
const beside = async (p) => {
  const q = await p.context().newPage();
  await q.goto(p.url());
  await q.waitForFunction(() => window.__BOX__);
  return q;
};

// Where you left off.
const fights = async () => {
  const p = await page();
  for (const fight of [1, 3, 5]) {
    await p.evaluate((i) => {
      const { game: g, step } = window.__BOX__;
      g.debugFight(i);
      step(30);
    }, fight);
    await again(p);
    is(`fight ${fight + 1}, resumed`, await begin(p), ["fight", fight, 0]);
    await p.evaluate(() => window.__BOX__.game.toTitle());
  }
};

const roads = async (sides) => {
  const p = await page();
  for (const side of sides)
    for (const leg of [0, 2]) {
      await p.evaluate(
        ([s, l]) => {
          const { game: g, step } = window.__BOX__;
          g.debugRoad(s, l);
          step(30);
        },
        [side, leg]
      );
      await again(p);
      is(`road ${side + 1}, ledge ${leg}, resumed`, await begin(p), ["road", side, leg]);
      const stood = await p.evaluate(() => {
        const { game: g, step } = window.__BOX__;
        step(120);
        return [g.scene, !!g.player.ground];
      });
      is(`road ${side + 1}, ledge ${leg}, on your feet`, stood, ["road", true]);
      await p.evaluate(() => window.__BOX__.game.toTitle());
    }
  if (!sides.includes(2)) return;
  // From before ledges were written down.
  await p.evaluate(() => {
    const s = JSON.parse(localStorage.getItem("box-battle"));
    delete s.kept.leg;
    delete s.kept.spared;
    localStorage.setItem("box-battle", JSON.stringify(s));
  });
  await again(p);
  is("an older save", await begin(p), ["road", 2, 0]);
};

const tabs = async () => {
  const a = await page();
  const b = await beside(a);
  const run = (p, i) =>
    p.evaluate((n) => {
      const { game: g, step } = window.__BOX__;
      g.debugFight(n);
      step(60);
    }, i);
  await run(a, 1);
  await run(b, 4);
  await a.evaluate(() => window.dispatchEvent(new Event("pagehide")));
  await a.evaluate(() => window.__BOX__.game.setPaused(true));
  const { wins, best } = await b.evaluate(() => {
    const { game: g } = window.__BOX__;
    g.run.time = 300;
    g.run.finish();
    const s = JSON.parse(localStorage.getItem("box-battle"));
    return { wins: s.wins, best: s.bestTime };
  });
  is("a win in one tab", [wins, best], [1, 300]);
  await a.evaluate(() => {
    const { game: g, step } = window.__BOX__;
    g.setPaused(false);
    step(60);
    g.toTitle();
  });
  is(
    "is still there after the other is played",
    await a.evaluate(() => {
      const s = JSON.parse(localStorage.getItem("box-battle"));
      return [s.wins, s.bestTime];
    }),
    [1, 300]
  );
  const c = await beside(a);
  await run(b, 3);
  is("a title left open knows how far the other got", await begin(c), ["fight", 3, 0]);
};

const over = async () => {
  const p = await page();
  await p.evaluate(() => {
    const { game: g, step } = window.__BOX__;
    g.debugFight(2);
    step(60);
    g.toTitle();
    step(5);
  });
  await p.getByRole("button", { name: "Options" }).click();
  const button = p.locator(".line.quit");
  await button.dblclick();
  is("starting over, by accident", !!(await kept(p)), true);
  await button.blur();
  is("having thought better of it", await button.innerText(), "Start over");
  await button.click();
  await p.waitForTimeout(600);
  await button.click();
  is("starting over, on purpose", await kept(p), null);
};

const unbreakable = async () => {
  const p = await page();
  const ended = (hit) =>
    p.evaluate((h) => {
      const { game: g, step } = window.__BOX__;
      g.toTitle();
      g.debugFight(2);
      step(60);
      if (h) {
        g.player.invuln = g.player.grace = 0;
        g.player.hurt(g.player.x + 10, g.player.y);
      }
      step(400);
      g.run.time = 200;
      const { record, best } = g.run.finish();
      return [record, best];
    }, hit);
  await p.getByRole("button", { name: "Options" }).click();
  await p.getByRole("switch", { name: /Unbreakable/ }).click();
  await p.keyboard.press("Escape");
  is("spared an edge", await ended(true), [false, null]);
};

const source = async () => {
  const p = await page();
  await p.route("**/assets/Source-*.js", (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: "throw new Error()" }));
  const asked = p.waitForRequest("**/assets/Source-*.js");
  await p.getByRole("button", { name: "Source" }).click();
  await asked;
  await p
    .locator(".links button")
    .nth(2)
    .waitFor({ timeout: 10000 })
    .catch(() => {});
  is("a source viewer that never came", [await p.locator("canvas").count(), await p.locator(".links button").count()], [1, 3]);
};

/** Inside the box: put back where you had got to, whichever room that was; and he counts what you bring him, once. */
const inside = async () => {
  const p = await page();
  const far = await p.evaluate(() => {
    const { game: g, step, rooms, faces } = window.__BOX__;
    const dens = faces.map((f) => f.den.id);
    const wrong = [];
    for (const { id } of rooms().filter((r) => !dens.includes(r.id) && r.id !== "bottom")) {
      g.debugInside(id);
      const places = g.inside.room.anchors.map((a) => ({ ...a }));
      for (const a of places) {
        g.debugInside(id);
        g.player.renew(a.x, a.y);
        step(12, [], false);
        g.toTitle();
        g.inside.door.go();
        const at = g.inside.room.plan.id;
        const d = Math.hypot(g.player.x - a.x, g.player.y - a.y);
        if (at !== id || d > 60) wrong.push(`${id} ${Math.round(a.x)} ${Math.round(a.y)}: ${at}, ${Math.round(d)} away`);
      }
    }
    return wrong;
  });
  is("places in the box to be put back to", far, []);
  // And after the window has been shut on it.
  const stood = await p.evaluate(() => {
    const { game: g, step } = window.__BOX__;
    g.debugInside("corrugate-3");
    const a = g.inside.room.anchors.at(-1);
    g.player.renew(a.x, a.y);
    step(12, [], false);
    return [Math.round(a.x), Math.round(a.y)];
  });
  await again(p);
  is(
    "the box, opened again",
    await p.evaluate(() => {
      const { game: g } = window.__BOX__;
      g.inside.door.go();
      return [g.inside.room.plan.id, Math.round(g.inside.home.x), Math.round(g.inside.home.y)];
    }),
    ["corrugate-3", ...stood]
  );
  // Each face has its own place in it, and one that you have met somebody in begins outside their door.
  const doors = await p.evaluate(() => {
    const { game: g, step, faces, progress } = window.__BOX__;
    progress.now.places = {};
    const [, two, three] = faces;
    const go = (to) => {
      const { exits } = g.inside.room;
      const e = exits.find((q) => q.to === to);
      g.player.renew((e.x0 + e.x1) / 2, (e.y0 + e.y1) / 2);
      let n = 0;
      for (; n < 900 && g.inside.room.plan.id === "bottom"; n++) step(1, [], false);
      for (; n < 900 && g.scene !== "inside"; n++) step(1, [], false);
      return [g.inside.room.plan.id, Math.round(g.player.x), n];
    };
    const won = [faces[0].id];
    g.debugInside(three.rooms[1].id, won);
    const a = g.inside.room.anchors.at(-1);
    g.player.renew(a.x, a.y);
    step(12, [], false);
    g.inside.goBack();
    step(120, [], false);
    // Off to somebody else, as far as their den, and back down.
    const last = two.rooms.at(-1).id;
    g.debugInside(last, won);
    const door = g.inside.room.exits.find((q) => q.to === two.den.id);
    // From the nearest floor there is to it, and through.
    const [x0, y0] = [(door.x0 + door.x1) / 2, (door.y0 + door.y1) / 2];
    const { page } = g.inside;
    const moving = new Set(page.things.flatMap((t) => t.leaves ?? []));
    const spots = page.leaves
      .filter((s) => s.side !== "back" && !moving.has(s))
      .map((s) => ({ x: Math.max(s.x + 24, Math.min(s.x + s.w - 24, x0)), y: s.y - 20 }))
      .filter((q) => !page.within(q.x, q.y, "front", 18) && !(Math.abs(q.x - x0) < 60 && Math.abs(q.y - y0) < 60))
      .sort((q, r) => Math.hypot(q.x - x0, q.y - y0) - Math.hypot(r.x - x0, r.y - y0));
    g.player.renew(spots[0].x, spots[0].y);
    step(4, [], false);
    g.player.renew(x0, y0);
    step(1, [], false);
    for (let i = 0; i < 900 && g.scene !== "bout"; i++) step(1, [], false);
    g.inside.goBack();
    step(120, [], false);
    const wrong = [];
    const [room, , n] = go(two.rooms[0].id);
    if (room !== two.rooms.at(-1).id) wrong.push(`${two.id}: ${room}`);
    if (n > 240) wrong.push(`${two.id}: ${n} ticks`);
    const e = g.inside.room.exits.find((q) => q.to === two.den.id);
    if (Math.hypot(g.player.x - (e.x0 + e.x1) / 2, g.player.y - (e.y0 + e.y1) / 2) > 320) wrong.push(`${two.id}: a long way from the door`);
    g.inside.goBack();
    step(120, [], false);
    const [other, x] = go(three.rooms[0].id);
    if (other !== three.rooms[1].id || Math.abs(x - a.x) > 60) wrong.push(`${three.id}: ${other} at ${x}`);
    return wrong;
  });
  is("where each face begins again", doors, []);
  const said = await p.evaluate(() => {
    const { game: g, step, faces, progress } = window.__BOX__;
    localStorage.removeItem("box-battle");
    g.debugInside("bottom", [], [null, null]);
    Object.assign(progress.now, { counted: 0, told: [], cuts: [], lost: {}, falls: 0, last: null, out: false });
    const all = [];
    const visit = () => {
      const lines = new Set();
      for (let i = 0; i < 900; i++) {
        step(1, [], false);
        if (g.speech.word && !g.speech.word.title) lines.add(g.speech.word.text);
      }
      all.push(...lines);
    };
    const bout = () => {
      for (let i = 0; i < 900 && g.scene !== "bout"; i++) step(1, [], false);
    };
    // An offcut out of each of them, and six falls to whoever lives there before they are beaten.
    for (const f of faces.slice(0, -1)) {
      g.debugInside("bottom", [...progress.now.won], [progress.worn.front, progress.worn.back]);
      progress.now.cuts.push(`${f.id}.0`);
      g.inside.leave("bottom", "again");
      visit();
      g.debugInside(f.den.id, [...progress.now.won], [progress.worn.front, progress.worn.back]);
      for (let k = 0; k < 6; k++) {
        bout();
        for (let i = 0; i < 600 && g.scene === "bout"; i++) {
          g.player.invuln = g.player.grace = 0;
          g.player.hurt(g.player.x + 10, g.player.y);
          step(1, [], false);
        }
      }
      bout();
      const { boss } = g.inside;
      for (let i = 0; i < 99 && boss?.hp > 0; i++) g.inside.bout.wound(50, 1, 0);
      if (!boss) progress.win(f.id);
      for (let i = 0; i < 1500 && g.inside.room.plan.id !== "bottom"; i++) step(1, [], false);
      if (!boss) g.inside.leave("bottom", "again");
      visit();
    }
    return { all, counted: progress.now.counted, won: progress.now.won.length };
  });
  is("what he says, more than once", said.all.length - new Set(said.all).size, 0);
  is(
    "numbers he says",
    said.all.filter((t) => /^(One|Two|Three|Four|Five|Six)[.]$/.test(t)),
    []
  );
  if (said.all.length < 4) wrong.push(`he only says ${said.all.join(" / ")}`);
  is("what is on the wall over him", said.counted, said.won);
  // Shut in the middle of the ride home, with the lid already won: he hasn't been out until he has been out.
  await p.evaluate(() => {
    const { game: g, step, faces, progress } = window.__BOX__;
    const { den } = faces.at(-1);
    g.debugInside(
      den.id,
      faces.slice(0, -1).map((f) => f.id),
      [null, null]
    );
    for (let i = 0; i < 900 && g.scene !== "bout"; i++) step(1, [], false);
    for (let i = 0; i < 99 && g.inside.boss?.hp > 0; i++) g.inside.bout.wound(50, 1, 0);
    for (let i = 0; i < 3000 && !(progress.now.won.includes("lid") && g.inside.out.on); i++) step(1, [], false);
    step(60, [], false);
  });
  const riding = () =>
    p.evaluate(() => {
      const { game: g, step, progress } = window.__BOX__;
      const before = progress.now.out;
      g.inside.door.go();
      step(5, [], false);
      const riding = g.inside.out.on;
      const lines = new Set();
      for (let i = 0; i < 9000 && !progress.now.out; i++) {
        step(1, [], false);
        if (g.speech.word && !g.speech.word.title) lines.add(g.speech.word.text);
      }
      return [before, riding, progress.now.out, lines.has("You came back.")];
    });
  await again(p);
  is("out of the box, begun again", await riding(), [false, true, true, false]);
  await again(p);
  is("and only the once", (await riding()).slice(0, 2), [true, false]);
  const falls = await p.evaluate(() => {
    const { game: g, step, progress } = window.__BOX__;
    g.debugInside("punch");
    const was = progress.now.falls;
    for (let i = 0; i < 900 && g.scene !== "bout"; i++) step(1, [], false);
    for (let i = 0; i < 400 && g.scene === "bout"; i++) {
      g.player.invuln = g.player.grace = 0;
      g.player.hurt(g.player.x + 10, g.player.y);
      step(1, [], false);
    }
    const one = progress.now.falls - was;
    for (let i = 0; i < 900 && g.scene !== "bout"; i++) step(1, [], false);
    // Asking for it doesn't count as one.
    g.inside.restart();
    step(200, [], false);
    return [one, progress.now.falls - was];
  });
  is("falls in a fight, counted", falls, [1, 1]);
};

/** What there is to press, on the sheet, in the box: a way back, and a fight to begin again. */
const ways = async () => {
  const p = await page();
  const names = async (room) => {
    await p.evaluate((id) => {
      const { game: g, step } = window.__BOX__;
      g.debugInside(id);
      for (let i = 0; i < 900 && !["bout", "inside"].includes(g.scene); i++) step(1, [], false);
    }, room);
    await p.keyboard.press("Escape");
    return p.locator(".ways button").allInnerTexts();
  };
  const [again, down, quit] = ["Begin again", "Back to the bottom", "Quit to title"];
  is("ways out of the bottom", await names("bottom"), [quit]);
  await p.keyboard.press("Escape");
  is("ways out of a room", await names("corrugate-2"), [down, quit]);
  await p.keyboard.press("Escape");
  is("ways out of a fight", await names("punch"), [again, down, quit]);
  await p.getByRole("button", { name: down }).click();
  is(
    "and back at the bottom",
    await p.evaluate(() => {
      const { game: g, step } = window.__BOX__;
      step(120, [], false);
      return [g.scene, g.inside.room.plan.id, g.paused];
    }),
    ["inside", "bottom", false]
  );
};

try {
  await Promise.all([inside(), ways(), fights(), roads([0]), roads([1]), roads([2]), tabs(), over(), unbreakable(), source()]);
} catch (e) {
  wrong.push(e.message);
} finally {
  await close();
}
if (errors.length) wrong.push(...errors);
console.log(wrong.length ? `FAILED\n  ${wrong.join("\n  ")}` : "Whatever ought to be kept is kept.");
process.exit(wrong.length ? 1 : 0);
