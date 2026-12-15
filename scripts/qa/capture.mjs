/**
 * Gauntlet capture harness.
 *
 * Boots the production build (vite preview) with ?qa=1, drives the deterministic QA bridge through
 * every key scenario and writes numbered full-viewport screenshots plus telemetry.json.
 *
 * Usage:
 *   npm run build && node scripts/qa/capture.mjs --out qa/round-1
 *   node scripts/qa/capture.mjs --out qa/dev --url http://localhost:6502/
 *
 * Playwright is resolved from the local install or NODE_PATH; it is not a project dependency.
 */
import { createRequire } from "module";
import { spawn } from "child_process";
import fs from "fs";
import path from "path";

const require = createRequire(import.meta.url);

function loadPlaywright() {
  const candidates = ["playwright", ...(process.env.NODE_PATH || "").split(path.delimiter).filter(Boolean).map((p) => path.join(p, "playwright"))];
  for (const c of candidates) {
    try {
      return require(c);
    } catch {
      /* try next */
    }
  }
  throw new Error("Playwright not found. Install it globally or set NODE_PATH.");
}

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i !== -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

const outDir = path.resolve(arg("out", "qa/latest"));
const externalUrl = arg("url", null);
const width = Number(arg("width", 1600));
const height = Number(arg("height", 1200));
const port = Number(arg("port", 4173));

const SHOTS = [
  { file: "00_title.png", scenario: null, note: "Title screen / main menu (cabinet frame, HUD, dialogue console)" },
  { file: "01_opening.png", scenario: "opening", note: "Arena opening: first wave spawn cages, player and boss at start" },
  { file: "02_combat.png", scenario: "combat", note: "Minion wave with the player mid melee slash" },
  { file: "02b_boss_hit.png", scenario: "bossHit", note: "Player slash connecting with the boss: hit flash, hit-stop, impact" },
  { file: "03_telegraph.png", scenario: "telegraph", note: "Boss wind-up: telegraph visible, attack not yet committed" },
  { file: "04_attack_peak.png", scenario: "attackPeak", note: "Boss attack committed: projectiles mid-flight, player dashing" },
  { file: "05_phase_break.png", scenario: "phaseBreak", note: "Phase 1->2 break: projectile wipe and arena mid-morph" },
  { file: "05b_phase2_combat.png", scenario: "phase2Combat", note: "Phase 2 in play: redoubt layout, phase-2 roster, column attack around the player" },
  { file: "06_climax.png", scenario: "climax", note: "Phase 3 climax: final arena layout, densest pattern at peak" },
  { file: "07_boss_death.png", scenario: "killBoss", prelude: "reachPhase3", preludeWaitMs: 3300, note: "Killing blow in phase 3: boss death cinematic at its peak" },
  { file: "08_victory.png", scenario: "victory", note: "Victory result overlay after the death cinematic" },
];

async function waitForServer(url, timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Server did not come up at ${url}`);
}

async function main() {
  fs.mkdirSync(outDir, { recursive: true });
  for (const f of fs.readdirSync(outDir)) {
    if (f.endsWith(".png") || f === "telemetry.json") fs.unlinkSync(path.join(outDir, f));
  }

  let server = null;
  let baseUrl = externalUrl;
  if (!baseUrl) {
    if (!fs.existsSync(path.resolve("dist/index.html"))) throw new Error("dist/ missing: run `npm run build` first or pass --url");
    server = spawn("npx", ["vite", "preview", "--port", String(port), "--strictPort"], { stdio: "ignore", detached: true });
    baseUrl = `http://localhost:${port}/`;
    await waitForServer(baseUrl);
  }
  const url = baseUrl + (baseUrl.includes("?") ? "&" : "?") + "qa=1";

  const { chromium } = loadPlaywright();
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });

  let phase = "boot";
  const consoleErrors = [];
  const consoleWarnings = [];
  const pageErrors = [];
  const failedRequests = [];
  page.on("console", (m) => {
    if (m.type() === "error") consoleErrors.push(`[${phase}] ${m.text().slice(0, 300)}`);
    else if (m.type() === "warning") consoleWarnings.push(`[${phase}] ${m.text().slice(0, 300)}`);
  });
  page.on("pageerror", (e) => pageErrors.push(`[${phase}] ${String(e.message).slice(0, 300)}`));
  page.on("requestfailed", (r) => failedRequests.push(`${r.url()} :: ${r.failure()?.errorText}`));
  page.on("response", (r) => {
    if (r.status() >= 400) failedRequests.push(`${r.url()} :: HTTP ${r.status()}`);
  });

  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForFunction(() => window.__QA__ && window.__QA__.isReady(), null, { timeout: 20000 });
  await page.waitForTimeout(2200);

  const shots = [];
  let realtime = null;

  for (const shot of SHOTS) {
    phase = shot.file;
    let telemetry;
    if (shot.scenario === null) {
      telemetry = await page.evaluate(() => window.__QA__.telemetry());
    } else {
      if (shot.scenario === "opening") {
        // First gameplay entry: sample real-time frame pacing, then freeze for deterministic stepping.
        await page.evaluate(() => {
          window.__QA__.enterGame();
          window.__QA__.unfreeze();
        });
        await page.waitForTimeout(2500);
        realtime = await page.evaluate(() => window.__QA__.telemetry().frameTimeMs);
        await page.evaluate(() => window.__QA__.freeze());
        await page.waitForTimeout(150);
      }
      if (shot.prelude) {
        // Real-time HUD banners from the prelude must expire before the captured moment.
        await page.evaluate((name) => window.__QA__.scenario(name), shot.prelude);
        await page.waitForTimeout(shot.preludeWaitMs ?? 0);
      }
      telemetry = await page.evaluate((name) => window.__QA__.scenario(name), shot.scenario);
      // Let React flush HUD/dialogue updates (engine stays frozen on the captured frame).
      await page.waitForTimeout(shot.scenario === "victory" ? 4200 : 450);
      telemetry = await page.evaluate(() => window.__QA__.telemetry());
    }
    await page.screenshot({ path: path.join(outDir, shot.file) });
    let liveFrameTimeMs = null;
    if (shot.scenario !== null) {
      // Honest per-scene cost: run this exact scene live in real time for 1.2s and sample frame pacing.
      await page.evaluate(() => {
        window.__QA__.resetFrameStats();
        window.__QA__.unfreeze();
      });
      await page.waitForTimeout(1200);
      liveFrameTimeMs = await page.evaluate(() => {
        const t = window.__QA__.telemetry().frameTimeMs;
        window.__QA__.freeze();
        return t;
      });
      telemetry = { ...telemetry, frameTimeMs: liveFrameTimeMs };
    }
    shots.push({ file: shot.file, scenario: shot.scenario, intent: shot.note, telemetry });
    console.log(`captured ${shot.file}`);
  }

  const inPage = await page.evaluate(() => window.__QA__.errors());
  const report = {
    generatedAt: new Date().toISOString(),
    url,
    viewport: { width, height, deviceScaleFactor: 1 },
    summary: {
      consoleErrors: consoleErrors.length,
      pageErrors: pageErrors.length,
      failedRequests: failedRequests.length,
      consoleWarnings: consoleWarnings.length,
      realtimeFrameTimeMs: realtime,
    },
    consoleErrors,
    pageErrors,
    failedRequests,
    consoleWarnings: Array.from(new Set(consoleWarnings)).slice(0, 20),
    inPageErrorLog: { consoleErrors: inPage.consoleErrors.length, pageErrors: inPage.pageErrors.length },
    shots,
  };
  fs.writeFileSync(path.join(outDir, "telemetry.json"), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report.summary));

  await browser.close();
  if (server) {
    try {
      process.kill(-server.pid);
    } catch {
      /* already gone */
    }
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
