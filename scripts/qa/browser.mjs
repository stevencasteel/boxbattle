import { createRequire } from "module";
import { spawn } from "child_process";
import path from "path";

const require = createRequire(import.meta.url);

/** Playwright comes from a global install or NODE_PATH; it is deliberately not a dependency of the game. */
function playwright() {
  const roots = (process.env.NODE_PATH ?? "").split(path.delimiter).filter(Boolean);
  for (const id of ["playwright", ...roots.map((r) => path.join(r, "playwright"))]) {
    try {
      return require(id);
    } catch {
      // Try the next place.
    }
  }
  throw new Error("Playwright not found. Install it globally, or point NODE_PATH at it.");
}

export const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};

/** A browser with nothing in it. */
export const launch = () => playwright().chromium.launch();

/** Serves the production build (or uses --url) and hands back a browser plus a page opener that collects errors. */
export async function open() {
  let base = arg("url", null);
  let server = null;
  if (!base) {
    const port = arg("port", "4173");
    server = spawn("npx", ["vite", "preview", "--port", port, "--strictPort"], { stdio: "ignore", detached: true });
    base = `http://localhost:${port}/`;
    for (let i = 0; ; i++) {
      if (
        await fetch(base).then(
          (r) => r.ok,
          () => false
        )
      )
        break;
      if (i > 60) throw new Error("The preview server did not start. Has `npm run build` been run?");
      await new Promise((r) => setTimeout(r, 150));
    }
  }
  const browser = await launch();
  const errors = [];
  /** `first` is something to do in the page before anything of its own. */
  const page = async (options = { viewport: { width: 1200, height: 900 } }, first = null) => {
    const p = await (await browser.newContext(options)).newPage();
    if (first) await p.addInitScript(first);
    p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("requestfailed", (r) => errors.push(`${r.url()} ${r.failure()?.errorText}`));
    try {
      await p.goto(`${base}?qa=1`);
    } catch (e) {
      // Nobody else is going to stop them.
      await close();
      throw e;
    }
    await p.waitForFunction(() => window.__BOX__);
    await p.evaluate(() => document.fonts.ready);
    return p;
  };
  const close = async () => {
    await browser.close();
    if (server) process.kill(-server.pid);
  };
  return { page, errors, close };
}
