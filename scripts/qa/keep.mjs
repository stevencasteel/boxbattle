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

try {
  await Promise.all([fights(), roads([0]), roads([1]), roads([2]), tabs(), over(), unbreakable(), source()]);
} catch (e) {
  wrong.push(e.message);
} finally {
  await close();
}
if (errors.length) wrong.push(...errors);
console.log(wrong.length ? `FAILED\n  ${wrong.join("\n  ")}` : "Whatever ought to be kept is kept.");
process.exit(wrong.length ? 1 : 0);
