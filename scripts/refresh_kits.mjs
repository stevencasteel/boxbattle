/**
 * Fetches Design Kit and Agent Kit into kits/, or brings the copies there up to date, once a day at the most. They
 * are not part of the game and are never committed. Anything unexpected about a copy is reported and left exactly as
 * it is.
 *
 *   npm run kit
 *
 * Fails only if there is no copy of one that can be trusted.
 */
import { spawnSync } from "child_process";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const DAY = 24 * 60 * 60;
const root = fs.realpathSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."));
const kits = path.join(root, "kits");
const there = (p) => fs.lstatSync(p, { throwIfNoEntry: false });
const run = (cwd, ...args) => {
  const r = spawnSync("git", args, { cwd, encoding: "utf8", timeout: 60000, env: { ...process.env, GIT_TERMINAL_PROMPT: "0" } });
  return { ok: r.status === 0, out: (r.stdout ?? "").trim(), err: (r.stderr || r.error?.message || "").trim() };
};

/** How it went, in words. Throws if it can't be used. */
function refresh(name) {
  const kit = path.join(kits, name);
  const git = (...args) => run(kit, ...args);
  const meta = path.join(kit, ".git");
  const stamp = path.join(meta, `${name}-last-refresh`);
  const now = Math.floor(Date.now() / 1000);
  const stop = (why) => {
    throw new Error(why);
  };
  const done = (how, checked = true) => {
    if (!there(path.join(kit, "START.md"))) stop("there is no START.md in it.");
    if (checked) fs.writeFileSync(stamp, `${now}\n`);
    return `${how} At ${git("rev-parse", "HEAD").out}.`;
  };

  for (const p of [kits, kit, meta, stamp])
    if (there(p)?.isSymbolicLink()) stop(`${path.relative(root, p)} is a symbolic link. Left alone.`);
  if (!there(kit)) {
    const url = `https://github.com/stevencasteel/${name}.git`;
    const { ok, err } = run(root, "clone", "--quiet", "--branch", "main", "--single-branch", url, `kits/${name}`);
    return ok ? done("fetched.") : stop(`not available. ${err}`);
  }

  // A folder of its own, and not only a part of this repository.
  if (!there(meta)?.isDirectory()) stop("not a checkout of its own. Left alone.");
  const from = git("config", "--get", "remote.origin.url").out;
  const [, whose] = /^(?:https:\/\/|git@|ssh:\/\/git@)github\.com[/:](.+?)(?:\.git)?\/?$/i.exec(from) ?? [];
  if (whose?.toLowerCase() !== `stevencasteel/${name}`) stop("comes from somewhere else. Left alone.");
  const branch = git("symbolic-ref", "--short", "HEAD").out;
  if (branch !== "main") stop(`not on main (${branch || "no branch"}). Left alone.`);
  const state = git("status", "--porcelain");
  if (!state.ok || state.out) stop("somebody has been working in it. Left alone.");

  const age = now - (there(stamp) ? Number(fs.readFileSync(stamp, "utf8")) : NaN);
  if (age >= 0 && age < DAY) return done("looked at in the last day.", false);
  if (!git("fetch", "--quiet", "origin", "main").ok) return done("could not reach GitHub, so this may not be the latest.", false);
  if (!git("merge-base", "--is-ancestor", "HEAD", "FETCH_HEAD").ok) stop("has commits of its own that GitHub does not. Left alone.");
  const merged = git("merge", "--quiet", "--ff-only", "FETCH_HEAD");
  return merged.ok ? done("up to date.") : stop(`could not be brought up to date. ${merged.err}`);
}

for (const [name, title] of [
  ["design-kit", "Design Kit"],
  ["agent-kit", "Agent Kit"],
])
  try {
    console.log(`${title}: ${refresh(name)}`);
  } catch (e) {
    console.error(`${title}: ${e.message}`);
    process.exitCode = 1;
  }
