# Round 4 — Blind Critic verdict

**TOTAL: 81 / 100 — FAIL** (+2 vs round 3). Only the total bar fails (81 < 85); every dimension ≥ 75%. Error bar met: 0 console / 0 page errors / 0 failed requests.

| Dimension | Score | Max | % |
|---|---|---|---|
| 1. Silhouette & Colour Readability | 16 | 20 | 80% |
| 2. Telegraph Clarity & Combat Fairness | 12 | 15 | 80% |
| 3. Juice, VFX & Kinetic Energy | 15 | 20 | 75% |
| 4. World / UI Cohesion & HUD | 13 | 15 | 87% |
| 5. Pacing, Escalation & Climax Spectacle | 12 | 15 | 80% |
| 6. Technical Stability & Polish | 13 | 15 | 87% |

## Top 5 highest-leverage defects
1. **Climax safe answer unreadable (06)** — yellow lanes and the wasp's tether/reticle cross the ring's gap; boss plates and petal trails merge into one red mass. Fix: never schedule lanes inside the active gap wedge; delay the wasp tether until the ring passes; bright bracket caps on the gap edges; petal trails ~30% alpha; boss plates behind the ring.
2. **Climax not a set piece; arena gets lighter (06)** — mean luminance rises 30→40 from grey light shafts; one ring + lanes is the only escalation. Fix: darken the P3 field with an arena-edge pulse, 2–3 simultaneous designed layers reaching the walls, one arena-collapse beat.
3. **Flat projectiles, no attack-commit punch (04, 05b)** — little bloom/trail; no core flash on commit. Fix: additive glow ~2.5× radius ~35%, 3–4-copy fading streak, white→red commit ring + 1–2 frame core flash, wall-hit sparks.
4. **Opaque full-size green afterimage squares (04, 05b)** — six identical squares in 05b; trail lingers after the dash. Fix: hollow/outlined mint additive ghosts, 100→60% scale, alpha 0.5→0 in ≤120ms; kill the trail when the dash ends.
5. **Background orrery noisy and off-grammar (02, 02b, 04, 05b)** — pale-blue rings and ~15px filled "planet" dots read as orbs/bullets and overlap the cyan minion role. Fix: grey at ~35–40% opacity behind a darkening layer, hollow ticks instead of dots, brighten only as a reaction.

## Other notable defects
1. Death plates flat dark maroon, single thin ring; player not part of the killing blow (harness now stages a real slash).
2. Victory "CLEAR TIME 0:06.73" reads as a skip (it is the scripted QA run).
3. PHASE II callout covers the upper third during live play.
4. Telegraph safe cone faint grey-white; no visible countdown.
5. Phase-1 wave only 2 minions; P1 boss ~15% of arena height.
6. Turret clipped by the right wall during morph/shake.
7. p99 33ms in heavy VFX scenes; `cinematicActive:true` under the results card (telemetry now reports engineMode RESULTS_HOLD); trail while `dashing:false`.
8. VICTORY wordmark offset reads as misregistration; "FINAL FRAME" tag on the wall corner; green shard rain is decorative use of the player's colour.
