/**
 * Fetches Design Kit into kits/design-kit, or brings the copy there up to date. The kit is not part of the game and is
 * never committed. Anything unexpected about the copy is reported and left exactly as it is.
 *
 *   npm run kit
 *
 * Fails only if there is no copy that can be trusted.
 */
import { spawnSync } from "child_process";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const URL = "https://github.com/stevencasteel/design-kit.git";
const root = fs.realpathSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."));
const kits = path.join(root, "kits");
const kit = path.join(kits, "design-kit");

const run = (cwd, ...args) => {
  const r = spawnSync("git", args, { cwd, encoding: "utf8", env: { ...process.env, GIT_TERMINAL_PROMPT: "0" } });
  return { ok: r.status === 0, out: (r.stdout ?? "").trim(), err: (r.stderr || r.error?.message || "").trim() };
};
const git = (...args) => run(kit, ...args);
const stop = (why) => {
  console.error(`Design Kit: ${why}`);
  process.exit(1);
};
const done = (how) => {
  if (!fs.existsSync(path.join(kit, "START.md"))) stop("there is no START.md in kits/design-kit.");
  console.log(`Design Kit: ${how} At ${git("rev-parse", "HEAD").out}.`);
  process.exit(0);
};
const there = (p) => fs.lstatSync(p, { throwIfNoEntry: false });

for (const p of [kits, kit]) if (there(p)?.isSymbolicLink()) stop(`${path.relative(root, p)} is a symbolic link. Left alone.`);

if (!there(kit)) {
  const { ok, err } = run(root, "clone", "--quiet", "--branch", "main", "--single-branch", URL, "kits/design-kit");
  if (!ok) stop(`not available. ${err}`);
  done("fetched.");
}

// A folder of its own, and not only a part of this repository.
if (!there(path.join(kit, ".git"))?.isDirectory()) stop("kits/design-kit is not a checkout of its own. Left alone.");
const from = git("config", "--get", "remote.origin.url").out;
if (!/^(https:\/\/|git@|ssh:\/\/git@)github\.com[/:]stevencasteel\/design-kit(\.git)?\/?$/i.test(from))
  stop("kits/design-kit comes from somewhere else. Left alone.");
const branch = git("symbolic-ref", "--short", "HEAD").out;
if (branch !== "main") stop(`kits/design-kit is not on main (${branch || "no branch"}). Left alone.`);
const state = git("status", "--porcelain");
if (!state.ok || state.out) stop("somebody has been working in kits/design-kit. Left alone.");

if (!git("fetch", "--quiet", "origin", "main").ok) done("could not reach GitHub, so this may not be the latest.");
if (!git("merge-base", "--is-ancestor", "HEAD", "FETCH_HEAD").ok)
  stop("kits/design-kit has commits of its own that GitHub does not. Left alone.");
const merged = git("merge", "--quiet", "--ff-only", "FETCH_HEAD");
if (!merged.ok) stop(`could not be brought up to date. ${merged.err}`);
done("up to date.");
