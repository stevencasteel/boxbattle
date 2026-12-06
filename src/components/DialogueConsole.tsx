import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { DialogueState } from "@/hooks/useGameDialogue";
import { eventBroker } from "@/core/eventBroker";
import { Software3DRenderer } from "@/core/visuals/Software3DRenderer";

interface DialogueConsoleProps { playerDialogue: DialogueState; bossDialogue: DialogueState; isTouchDevice: boolean; }

const PORTRAIT_RES = 96;

/** Draws Prime Aphelion's monolith as a live portrait: fracture widens with the boss phase, seam and eyes pulse with speech. */
function drawBossPortrait(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, phase: number, typing: boolean) {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "hsl(348, 40%, 10%)");
    bg.addColorStop(1, "hsl(230, 14%, 5%)");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Speech cadence: a fast syllable flutter layered on a slower phrase swell.
    const speech = typing ? 0.55 + 0.45 * Math.abs(Math.sin(t * 17)) * (0.6 + 0.4 * Math.sin(t * 3.1)) : 0.25 + 0.1 * Math.sin(t * 1.6);
    const breathe = 1 + Math.sin(t * 1.8) * 0.015 + (typing ? Math.sin(t * 17) * 0.012 : 0);

    const scale = w * 0.62 * breathe;
    const cx = w / 2;
    const cy = h * 0.54;
    const outline = Software3DRenderer.BOSS_OUTLINE;
    const f = Software3DRenderer.BOSS_FRACTURE;
    // Exaggerated vs. the in-arena model so the split reads at portrait size.
    const gap = phase >= 3 ? 0.12 : phase === 2 ? 0.06 : 0;

    const fdx = f.x2 - f.x1;
    const fdy = f.y2 - f.y1;
    const flen = Math.hypot(fdx, fdy);
    const nx = -fdy / flen;
    const ny = fdx / flen;

    const body = ctx.createLinearGradient(-scale / 2, -scale / 2, scale / 2, scale / 2);
    body.addColorStop(0, "hsl(350, 82%, 64%)");
    body.addColorStop(1, "hsl(348, 70%, 34%)");

    // sign 0 = whole body; +1 / -1 = the half on that side of the fracture, pushed apart by `gap`.
    const drawHalf = (sign: number) => {
        ctx.save();
        ctx.translate(cx + nx * gap * scale * sign, cy + ny * gap * scale * sign);
        if (sign !== 0) {
            const far = 3 * scale;
            const ax = f.x1 * scale - fdx / flen * far, ay = f.y1 * scale - fdy / flen * far;
            const bx = f.x2 * scale + fdx / flen * far, by = f.y2 * scale + fdy / flen * far;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.lineTo(bx + nx * sign * far, by + ny * sign * far);
            ctx.lineTo(ax + nx * sign * far, ay + ny * sign * far);
            ctx.closePath();
            ctx.clip();
        }
        ctx.beginPath();
        ctx.moveTo(outline[0].x * scale, outline[0].y * scale);
        for (let i = 1; i < outline.length; i++) ctx.lineTo(outline[i].x * scale, outline[i].y * scale);
        ctx.closePath();
        ctx.fillStyle = body;
        ctx.fill();
        ctx.strokeStyle = "hsla(0, 100%, 80%, 0.35)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
    };

    if (gap > 0) {
        drawHalf(1);
        drawHalf(-1);
    } else {
        drawHalf(0);
    }

    // Molten seam: always faintly visible, blazing while speaking, wider with each phase.
    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    ctx.shadowColor = "hsl(20, 100%, 60%)";
    ctx.shadowBlur = 6 + speech * 14;
    ctx.strokeStyle = `hsla(28, 100%, 70%, ${(phase >= 2 ? 0.45 : 0.18) + speech * 0.5})`;
    ctx.lineWidth = 1 + phase * 0.4 + speech * 1.2;
    ctx.beginPath();
    ctx.moveTo(f.x1 * scale, f.y1 * scale);
    ctx.lineTo((f.x1 + fdx * 0.35) * scale + 3, (f.y1 + fdy * 0.35) * scale);
    ctx.lineTo((f.x1 + fdx * 0.62) * scale - 3, (f.y1 + fdy * 0.62) * scale);
    ctx.lineTo(f.x2 * scale, f.y2 * scale);
    ctx.stroke();
    ctx.restore();

    // Eyes flare on each syllable.
    ctx.save();
    ctx.translate(cx, cy);
    const eyeGlow = 0.35 + speech * 0.65;
    ctx.shadowColor = "hsl(45, 100%, 70%)";
    ctx.shadowBlur = 4 + speech * 10;
    ctx.fillStyle = `hsla(45, 100%, 82%, ${eyeGlow})`;
    ctx.fillRect(-scale * 0.26, -scale * 0.2, scale * 0.14, scale * 0.06);
    ctx.fillRect(scale * 0.2, -scale * 0.16, scale * 0.12, scale * 0.05);
    ctx.restore();

    // CRT scanlines + signal roll.
    ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
    for (let y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1);
    const roll = ((t * 40) % (h + 20)) - 10;
    ctx.fillStyle = "rgba(255, 255, 255, 0.04)";
    ctx.fillRect(0, roll, w, 8);
}

function drawPlayerPortrait(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, typing: boolean) {
    ctx.fillStyle = "hsl(142, 72%, 56%)";
    ctx.fillRect(0, 0, w, h);
    if (typing) {
        const size = 24 + Math.sin(t * (Math.PI * 2 / 0.045)) * 8;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.roundRect(w / 2 - size / 2, h / 2 - size / 2, size, size, 6);
        ctx.fill();
    }
    ctx.fillStyle = "rgba(0, 0, 0, 0.12)";
    for (let y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1);
}

function PortraitCanvas({ speaker, typing }: { speaker: "player" | "boss"; typing: boolean }) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const phaseRef = useRef(1);

    useEffect(() => {
        if (speaker !== "boss") return;
        const unsubs = [
            eventBroker.subscribe("BOSS_PHASE_SHIFT", () => { phaseRef.current = Math.min(3, phaseRef.current + 1); }),
            eventBroker.subscribe("SESSION_RESET", () => { phaseRef.current = 1; }),
        ];
        return () => unsubs.forEach((u) => u());
    }, [speaker]);

    useEffect(() => {
        const canvas = canvasRef.current; if (!canvas) return;
        const ctx = canvas.getContext("2d"); if (!ctx) return;
        let frameId: number;
        const render = () => {
            const w = canvas.width, h = canvas.height, t = performance.now() / 1000;
            ctx.clearRect(0, 0, w, h);
            if (speaker === "player") drawPlayerPortrait(ctx, w, h, t, typing);
            else drawBossPortrait(ctx, w, h, t, phaseRef.current, typing);
            frameId = requestAnimationFrame(render);
        };
        render();
        return () => cancelAnimationFrame(frameId);
    }, [speaker, typing]);
    return <canvas ref={canvasRef} width={PORTRAIT_RES} height={PORTRAIT_RES} style={{ width: "100%", height: "100%", display: "block", borderRadius: "5px" }} />;
}

export function DialogueConsole({ playerDialogue, bossDialogue, isTouchDevice }: DialogueConsoleProps) {
    const mobileClass = isTouchDevice ? "is-mobile" : "";
    const leftState = playerDialogue.active ? "active" : bossDialogue.active ? "inactive" : "idle";
    const rightState = bossDialogue.active ? "active" : playerDialogue.active ? "inactive" : "idle";
    const bossName = "PRIME APHELION";

    const getVariants = (speaker: "player" | "boss") => ({
        active: { scale: 1.02, opacity: 1, borderColor: speaker === "player" ? "rgba(34, 197, 94, 0.45)" : "rgba(239, 68, 68, 0.45)", boxShadow: speaker === "player" ? "inset -2px -2px 6px rgba(255, 255, 255, 0.01), inset 3px 3px 10px rgba(0, 0, 0, 0.9), 0 0 16px rgba(34, 197, 94, 0.15)" : "inset -2px -2px 6px rgba(255, 255, 255, 0.01), inset 3px 3px 10px rgba(0, 0, 0, 0.9), 0 0 16px rgba(239, 68, 68, 0.15)" },
        inactive: { scale: 0.96, opacity: 0.15, borderColor: "rgba(0, 0, 0, 0.3)", boxShadow: "inset -2px -2px 6px rgba(255, 255, 255, 0.01), inset 3px 3px 10px rgba(0, 0, 0, 0.9)" },
        idle: { scale: 0.98, opacity: 0.35, borderColor: "rgba(0, 0, 0, 0.3)", boxShadow: "inset -2px -2px 6px rgba(255, 255, 255, 0.01), inset 3px 3px 10px rgba(0, 0, 0, 0.9)" }
    });

    return (
        <div className={`dialogue-console ${mobileClass}`}>
            <motion.div animate={leftState} variants={getVariants("player")} transition={{ type: "spring", stiffness: 220, damping: 25 }} className={`dialogue-box-left neo-pressed ${mobileClass}`}>
                <div className={`portrait-square led-green ${playerDialogue.isTyping ? "portrait-rumble" : ""} ${mobileClass}`} style={{ overflow: "hidden", display: "flex", padding: 0 }}>
                    <PortraitCanvas speaker="player" typing={playerDialogue.isTyping} />
                </div>
                <div className="dialogue-text-container">
                    <div className={`dialogue-speaker-label ${mobileClass}`}>PLAYER</div>
                    <div className={`dialogue-body-text ${mobileClass}`}>{playerDialogue.active ? playerDialogue.displayed : "[ NO SIGNAL ]"}</div>
                </div>
            </motion.div>
            <motion.div animate={rightState} variants={getVariants("boss")} transition={{ type: "spring", stiffness: 220, damping: 25 }} className={`dialogue-box-right neo-pressed ${mobileClass}`}>
                <div className="dialogue-text-container" style={{ textAlign: "right" }}>
                    <div className={`dialogue-speaker-label ${mobileClass}`} style={{ color: "var(--signal-red)" }}>{bossName}</div>
                    <div className={`dialogue-body-text ${mobileClass}`}>{bossDialogue.active ? bossDialogue.displayed : "[ NO SIGNAL ]"}</div>
                </div>
                <div className={`portrait-square led-red ${bossDialogue.isTyping ? "portrait-rumble" : ""} ${mobileClass}`} style={{ overflow: "hidden", display: "flex", padding: 0 }}>
                    <PortraitCanvas speaker="boss" typing={bossDialogue.isTyping} />
                </div>
            </motion.div>
        </div>
    );
}
