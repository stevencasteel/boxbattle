# Box Battle — Gauntlet Loop summary

Adversarial loop: parallel builders with strictly disjoint file ownership → one unified gate
(`tsc` + `eslint` + production build) → deterministic capture of the **production** build → a
fresh, zero-context Blind Critic scoring against [`RUBRIC.md`](RUBRIC.md).

**Stop condition used:** pass (≥85 total, every dimension ≥70%, 0 errors) **or 5 rounds.**
The loop stopped at the round limit: **43 → 81 / 100, not passed.** Every dimension now sits at 80–87%; only the total bar misses.

![Round 0 vs Round 5](before_after.webp)

## Score progression

| Round | Silhouette /20 | Telegraph /15 | Juice /20 | UI /15 | Pacing /15 | Technical /15 | **Total** | Errors |
|---|---|---|---|---|---|---|---|---|
| 0 (baseline) | 11 | 7 | 6 | 6 | 7 | 6 | **43** | 0 |
| 1 | 13 | 11 | 14 | 11 | 11 | 12 | **72** | 0 |
| 2 | 15 | 11 | 14 | 12 | 11 | 10 | **73** | 0 |
| 3 | 15 | 12 | 15 | 13 | 12 | 12 | **79** | 0 |
| 4 | 16 | 12 | 15 | 13 | 12 | 13 | **81** | 0 |
| 5 | 16 | 12 | 16 | 12 | 12 | 13 | **81** | 0 |

Each round's verdict: `rounds/round-N/CRITIC.md`; evidence (WebP copies of the PNG captures +
`telemetry.json`): `rounds/round-N/`.

## Notable real bugs found and fixed along the way
- **Production-only boss logic bug:** boss state identity came from `constructor.name`, which
  minification mangles. LUNGE/MELEE contact damage, lunge tracking and the wind-up strobe silently
  broke in the deployed build. States now carry an explicit `stateName`.
- **`TrigLUT.atan2` was wrong:** it indexed `atan(|y|/(|x|+|y|))`, so 45° read as 26.6° and straight
  up/down wrapped to 0°, skewing every aim (dash, fireball, minions, gap rings). Now exact.
- Window blur un-paused an already paused game (fake `KeyP` toggle); keys stuck after focus loss;
  a WEIGHT_TRANSFER slam could land unwarned after a phase break; retries made the boss 25% faster;
  a stale dialogue timer hid new lines; Tone.js created an AudioContext before any gesture; the
  minion geometry cache grew forever; the projectile pool was discarded on every retry.

## Harness (reusable)
- `?qa=1` (or dev) exposes `window.__QA__`: `enterGame`, `restoreState`, `freeze/unfreeze`,
  `stepSim(seconds)` (fixed 60Hz ticks), `scenario(name)`, `forceBossAttack(id)`, `telemetry()`.
- `npm run build && npm run qa:capture -- --out <dir>` boots `vite preview`, captures
  `00_title … 08_victory` (+ `02b_boss_hit`, `05b_phase2_combat`) and `telemetry.json`. Each scene is
  then run live for 1.2s to sample honest frame pacing (avg/p95/p99/max).

## Remaining defects (round-5 critic, ranked) — next round's brief
1. **Phase 3 is not a finale:** reveal a void/sky backdrop on entering P3 (matching "SKY-CIRCUIT"),
   floating platforms, a second simultaneous telegraphed pattern family reaching the walls.
2. **Phases hard to tell apart:** stronger per-phase grade and backdrop changes, a distinct boss
   silhouette per phase, an escalating background element.
3. **Minion readability:** 48–64px minions with per-type silhouette and value, real silhouettes in
   spawn cages, dash state white core + green rim (not mint).
4. **Telegraph grammar:** gap brackets must vanish/convert on commit; telegraph the outward spray;
   white, short muzzle rings; one consistent platform-cover rule for column bullets.
5. **Death/victory payoff:** visible killing-blow contact + slow-mo, additive beams, no frame spike at
   the peak; a results capture from a full-length run (the scripted run's 0:06 clear reads as skipped).

Critic variance note: rounds 4 and 5 gave conflicting direction on dash afterimages (round 4: not
solid squares; round 5: should be squares) — treat that item with judgement.
