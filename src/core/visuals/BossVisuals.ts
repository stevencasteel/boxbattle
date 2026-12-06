import { Boss } from "@/entities/Boss";
import { Software3DRenderer } from "./Software3DRenderer";

const BOSS_RED = "hsl(350, 82%, 58%)";
const TELEGRAPH_YELLOW = "hsl(45, 100%, 60%)";

export class BossVisuals {
  static draw(ctx: CanvasRenderingContext2D, boss: Boss, alpha: number): void {
    if (boss.isDead) return;

    const alphaVal = alpha !== undefined ? alpha : 1.0;
    const drawX = boss.previousPosition.x + (boss.position.x - boss.previousPosition.x) * alphaVal;
    const drawY = boss.previousPosition.y + (boss.position.y - boss.previousPosition.y) * alphaVal;

    const activeState = boss.activeStateName;
    const nowTime = performance.now();
    const time = nowTime / 1000;

    // Wind-ups read in the telegraph colour: the body strobes red/yellow, faster as commit nears.
    const windingUp =
      activeState === "TELEGRAPH" ||
      (activeState === "ATTACK" && boss.attackState.isWindingUp) ||
      (activeState === "MELEE" && boss.meleeState.isWindingUp);

    let baseColor = BOSS_RED;
    if (boss.health.isFlashing()) {
      baseColor = "hsl(0, 0%, 100%)";
    } else if (windingUp) {
      baseColor = Math.sin(time * Math.PI * 2 * 9) > -0.2 ? TELEGRAPH_YELLOW : BOSS_RED;
    }

    const feetY = drawY + boss.size.height / 2;

    ctx.save();
    ctx.translate(drawX, feetY);
    ctx.rotate(boss.previousRotation + (boss.rotation - boss.previousRotation) * alphaVal);

    const geometry = Software3DRenderer.getTransformedBossGeometry(boss.currentPhase, time);

    const yaw = 0.15 * boss.facingDirection + (boss.velocity.x / boss.lungeSpeed) * 0.45;
    const pitch = 0.08 + (boss.velocity.y / 1200) * 0.25;

    Software3DRenderer.drawGeometry(
      ctx, geometry, 0, 0,
      boss.size.width, boss.size.height,
      boss.visualScale.x, boss.visualScale.y,
      yaw, pitch, 0, baseColor, 1.0, "feet", 0
    );

    const w = boss.size.width * boss.visualScale.x;
    const h = boss.size.height * boss.visualScale.y;
    const toLocal = (x: number, y: number) => ({ x: x * w, y: (y - 0.5) * h });

    // Molten seam inside the fracture from phase 2 onward.
    if (boss.currentPhase >= 2 && !boss.health.isFlashing()) {
      const f = Software3DRenderer.BOSS_FRACTURE;
      const a = toLocal(f.x1, f.y1);
      const b = toLocal(f.x2, f.y2);
      const pulse = 0.55 + 0.45 * Math.sin(time * (boss.currentPhase === 3 ? 11 : 6));
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";
      ctx.shadowColor = "hsl(15, 100%, 60%)";
      ctx.shadowBlur = 10 + pulse * 8;
      ctx.strokeStyle = `hsla(28, 100%, 70%, ${0.45 + pulse * 0.45})`;
      ctx.lineWidth = boss.currentPhase === 3 ? 3 : 2;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      // A slight zig-zag keeps the crack organic.
      ctx.lineTo(a.x + (b.x - a.x) * 0.35 + 3, a.y + (b.y - a.y) * 0.35);
      ctx.lineTo(a.x + (b.x - a.x) * 0.62 - 3, a.y + (b.y - a.y) * 0.62);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.restore();
    }

    // Eyes: two dark slits that track facing.
    ctx.save();
    const localY = -boss.size.height / 2;
    ctx.globalAlpha = boss.health.isFlashing() ? 0.25 : 0.9;
    ctx.fillStyle = "rgba(4, 5, 8, 0.82)";
    ctx.fillRect(boss.facingDirection * 7 - 3, localY - 7, 6, 5);
    ctx.fillRect(-boss.facingDirection * 8 - 2, localY - 5, 4, 4);
    ctx.restore();

    ctx.restore();
  }
}
