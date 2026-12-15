import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { RotateCcw, Home } from "lucide-react";
import { eventBroker } from "@/core/eventBroker";
import { soundSynth } from "@/core/SoundSynth";
import { UNITS } from "@/core/Units";
import { BOSS_NAME, ROMAN } from "@/hooks/useBattleStatus";
import { epitaphFor, formatClock, runStats, type RunRecord, type RunSnapshot } from "@/hooks/useRunStats";
import "./ResultsCard.css";

interface ResultsCardProps {
  victory: boolean;
  /** The live arena canvas; its last frame is frozen (once) behind the card so the result sits over the fight. */
  arenaSource?: () => HTMLCanvasElement | null;
  menuIndex: number;
  playHoverTick: () => void;
  setMenuIndex: (index: number) => void;
  onRetry: () => void;
  onMenu: () => void;
}

/** Reveal beats (ms after the result fires). Everything has landed by ~2.3s. */
const BEATS = { overlay: 100, title: 380, stats: 900, grade: 1500, record: 1900 };
const STAT_STAGGER_MS = 85;

interface Shard {
  dx: number;
  dy: number;
  rot: number;
  len: number;
  delay: number;
  dur: number;
  color: string;
}

const BURST_W = 720;
const BURST_H = 560;
/** Burst origin inside the canvas (the title sits here). */
const BURST_OX = BURST_W / 2;
const BURST_OY = 230;

/** Deterministic, bounded celebration: thin shards (never squares) flung once from the title, then gone. */
function makeShards(count: number, victory: boolean): Shard[] {
  let seed = victory ? 1337 : 7331;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const palette = victory ? ["#22c55e", "#86efac", "#ffffff"] : ["#ef4444", "#fca5a5", "#ef4444"];
  const out: Shard[] = [];
  for (let i = 0; i < count; i++) {
    const color = palette[i % 5 === 0 ? 2 : i % 2];
    if (victory) {
      const a = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.35;
      const dist = 150 + rand() * 190;
      out.push({
        dx: Math.cos(a) * dist,
        dy: Math.sin(a) * dist * 0.72 + 40,
        rot: (rand() - 0.5) * 12,
        len: 9 + rand() * 12,
        delay: rand() * 0.09,
        dur: 0.85 + rand() * 0.35,
        color,
      });
    } else {
      out.push({
        dx: (rand() - 0.5) * 520,
        dy: 300 + rand() * 180,
        rot: (rand() - 0.5) * 2.8,
        len: 10 + rand() * 16,
        delay: rand() * 0.45,
        dur: 1.1 + rand() * 0.4,
        color,
      });
    }
  }
  return out;
}

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * One canvas layer for the whole celebration (rings + shards). A single raster layer composites far
 * cheaper than dozens of animated DOM layers, and the loop stops itself when the burst is spent.
 */
function BurstCanvas({ victory }: { victory: boolean }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const shards = makeShards(victory ? 22 : 14, victory);
    const ringColor = victory ? "34, 197, 94" : "239, 68, 68";
    const total = victory ? 1.3 : 2.0;
    const start = performance.now();
    let frame = 0;

    const draw = (now: number) => {
      const t = (now - start) / 1000;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, BURST_W, BURST_H);
      if (t >= total) return;

      if (victory) {
        for (let r = 0; r < 2; r++) {
          const rt = (t - r * 0.16) / 0.85;
          if (rt <= 0 || rt >= 1) continue;
          const radius = 14 + easeOut(rt) * 250;
          ctx.strokeStyle = `rgba(${ringColor}, ${(0.9 * (1 - rt)).toFixed(3)})`;
          ctx.lineWidth = r === 0 ? 3 : 1.5;
          ctx.beginPath();
          ctx.arc(BURST_OX, BURST_OY, radius, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      for (const sh of shards) {
        const st = (t - sh.delay) / sh.dur;
        if (st <= 0 || st >= 1) continue;
        const k = victory ? easeOut(st) : st * st;
        const x = BURST_OX + sh.dx * k;
        const y = (victory ? BURST_OY : BURST_OY - 230) + sh.dy * k;
        const rot = sh.rot * st;
        ctx.globalAlpha = st < 0.7 ? 1 : 1 - (st - 0.7) / 0.3;
        ctx.fillStyle = sh.color;
        const c = Math.cos(rot),
          sn = Math.sin(rot);
        ctx.setTransform(c, sn, -sn, c, x, y);
        ctx.fillRect(-1.5, -sh.len / 2, 3, sh.len * (victory ? 0.4 + 0.6 * st : 1));
      }
      ctx.globalAlpha = 1;
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [victory]);

  return <canvas ref={ref} className="results-burst" width={BURST_W} height={BURST_H} aria-hidden />;
}

/** Frozen backdrop resolution: matches the ~705px viewport, so one blit + one filter pass, never per frame. */
const FROZEN_RES = 720;

/**
 * The fight's final frame, captured once at the moment the result fires: desaturated, dimmed and softly
 * blurred so the arena reads as "where it ended" while the card stays fully legible. Static raster, so
 * compositing the overlay costs the same as the old opaque backdrop.
 */
function FrozenArena({ source, victory, jolt }: { source?: () => HTMLCanvasElement | null; victory: boolean; jolt: boolean }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const doneRef = useRef(false);

  // Captured exactly once per result (the card remounts per run), even if the parent re-renders.
  // Layout effect: the capture lands before the first paint of the overlay (no flash of an empty backdrop).
  // If there is no source the canvas simply stays transparent over the overlay's own dark base.
  useLayoutEffect(() => {
    const canvas = ref.current;
    const src = source?.();
    const ctx = canvas?.getContext("2d");
    if (doneRef.current || !canvas || !ctx || !src || src.width === 0 || src.height === 0) return;
    doneRef.current = true;
    ctx.fillStyle = "#07080b";
    ctx.fillRect(0, 0, FROZEN_RES, FROZEN_RES);
    ctx.filter = victory
      ? "blur(1px) saturate(0.6) brightness(0.78)"
      : "blur(1px) saturate(0.35) brightness(0.62)";
    ctx.drawImage(src, 0, 0, src.width, src.height, 0, 0, FROZEN_RES, FROZEN_RES);
    ctx.filter = "none";
  }, [source, victory]);

  return (
    <canvas
      ref={ref}
      className={`results-frozen ${jolt ? "is-jolt" : ""}`}
      width={FROZEN_RES}
      height={FROZEN_RES}
      aria-hidden
    />
  );
}

function StatCell({
  label,
  value,
  index,
  accent,
}: {
  label: string;
  value: string;
  index: number;
  accent?: "green" | "red";
}) {
  return (
    <div className="results-stat" style={{ animationDelay: `${index * STAT_STAGGER_MS}ms` }}>
      <span className="results-stat-label">{label}</span>
      <span className={`results-stat-value ${accent ? `is-${accent}` : ""}`}>{value}</span>
    </div>
  );
}

export function ResultsCard({
  victory,
  arenaSource,
  menuIndex,
  playHoverTick,
  setMenuIndex,
  onRetry,
  onMenu,
}: ResultsCardProps) {
  const [stage, setStage] = useState(0);
  // The run is frozen the moment the result fires; the record is read when its row is revealed.
  const [snap] = useState<RunSnapshot>(() => runStats.snapshot());
  const [record, setRecord] = useState<RunRecord>(() => runStats.record());

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms));

    at(BEATS.overlay, () => {
      setStage(1);
      soundSynth.playMenuConfirm();
    });
    at(BEATS.title, () => {
      setStage(2);
      eventBroker.publish("CAMERA_SHAKE", { amplitude: 10, duration: 0.2 });
      if (victory) {
        soundSynth.playHealComplete();
        soundSynth.playCrowdVictory();
      } else {
        soundSynth.playHealCancel();
        soundSynth.playCrowdDefeat();
      }
    });
    at(BEATS.stats, () => setStage(3));
    for (let i = 0; i < 4; i++) at(BEATS.stats + 60 + i * STAT_STAGGER_MS, () => soundSynth.playSelectTick());
    at(BEATS.grade, () => {
      setStage(4);
      soundSynth.playDashRecharge();
      eventBroker.publish("CAMERA_SHAKE", { amplitude: 6, duration: 0.15 });
    });
    at(BEATS.record, () => {
      setRecord(runStats.record());
      setStage(5);
    });

    return () => timers.forEach(clearTimeout);
  }, [victory]);

  const tone = victory ? "is-victory" : "is-defeat";
  const bossDamage = 100 - snap.bossPct;
  const epitaph = epitaphFor(victory, snap);

  const button = (index: number, label: string, icon: ReactNode, onClick: () => void) => {
    const focused = menuIndex === index;
    return (
      <button
        onClick={onClick}
        onMouseEnter={() => {
          playHoverTick();
          setMenuIndex(index);
        }}
        className={`neo-btn results-btn ${focused ? "neo-btn-focused is-focused" : ""}`}
      >
        <span className="results-btn-arrow" style={{ visibility: focused ? "visible" : "hidden" }}>
          ▶
        </span>
        {icon}
        {label}
        <span className="results-btn-arrow" style={{ visibility: focused ? "visible" : "hidden" }}>
          ◀
        </span>
      </button>
    );
  };

  return (
    <div className={`results-overlay ${tone}`}>
      <FrozenArena source={arenaSource} victory={victory} jolt={stage >= 2} />
      <div className="results-scrim" aria-hidden />
      <div className="results-freeze-tag" aria-hidden>
        <span className="results-freeze-led" />
        FINAL FRAME · T {formatClock(snap.clearSeconds)}
      </div>
      {stage >= 2 && <BurstCanvas victory={victory} />}
      {stage >= 1 && (
        <div className="results-card">
          <div className="results-kicker">
            <span>
              {victory ? "RUN COMPLETE" : "RUN FAILED"} · PHASE {ROMAN[snap.phaseReached]} / III
            </span>
            <span className="results-kicker-slot">{record.label}</span>
          </div>

          <div className={`results-title-block ${stage >= 2 ? "is-in" : ""}`}>
            <h1 className="results-title">{victory ? "VICTORY" : "DEFEAT"}</h1>
            <p className="results-sub">{victory ? `${BOSS_NAME} HAS FALLEN` : "YOUR SHAPE COLLAPSED"}</p>
          </div>

          <div className={`results-body ${stage >= 3 ? "is-in" : ""}`}>
            <div className="results-stats">
              <StatCell
                index={0}
                label={victory ? "CLEAR TIME" : "TIME SURVIVED"}
                value={formatClock(snap.clearSeconds)}
              />
              <StatCell
                index={1}
                label="HITS TAKEN"
                value={String(snap.hitsTaken)}
                accent={snap.hitsTaken === 0 ? "green" : undefined}
              />
              <StatCell index={2} label="MAX COMBO" value={`×${snap.maxCombo}`} />
              {victory ? (
                <StatCell
                  index={3}
                  label="INTEGRITY"
                  value={`${snap.playerHP}/${UNITS.PLAYER_MAX_HP}`}
                  accent="green"
                />
              ) : (
                <StatCell index={3} label="BOSS DAMAGE" value={`${bossDamage}%`} accent="red" />
              )}
            </div>

            <div className={`results-grade ${stage >= 4 ? "is-stamped" : ""}`}>
              <span className="results-grade-ring" />
              <span className={`results-grade-letter ${victory ? "" : "is-roman"}`}>
                {victory ? snap.grade : ROMAN[snap.phaseReached]}
              </span>
              <span className="results-grade-label">{victory ? "RANK" : "PHASE"}</span>
            </div>
          </div>

          <div className={`results-footer ${stage >= 5 ? "is-in" : ""}`}>
            <div className="results-epitaph">
              <span className="results-epitaph-label">EPITAPH</span>
              <p>{epitaph}</p>
            </div>

            <div className="results-record">
              <span>{record.label} RECORD</span>
              <span className="results-record-nums">
                <b className="is-green">WINS {record.wins}</b>
                <b className="is-red">LOSSES {record.losses}</b>
              </span>
            </div>

            <div className="results-buttons">
              {button(0, "RETRY", <RotateCcw size={15} style={{ flexShrink: 0 }} />, onRetry)}
              {button(1, "MENU", <Home size={15} style={{ flexShrink: 0 }} />, onMenu)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
