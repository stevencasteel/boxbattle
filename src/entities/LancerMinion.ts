import { BaseMinion } from "./BaseMinion";
import { HealthComponent, DamagePayload } from "@/entities/components/HealthComponent";
import { IWorld } from "@/core/Interfaces";
import { LancerPatrolState } from "./MinionStates";
import { TrigLUT } from "@/core/TrigLUT";
import { VisualProfile } from "@/core/visuals/ShapeRenderer";

const LANCER_PROFILE: VisualProfile = {
  shapeFamily: "kite",
  danger: 0.5,
  weight: 0.45,
  corruption: 0.2,
  hueRole: "minion-logic",
  strokePx: 2,
  spinRate: 0,
  wobbleAmp: 0,
  cornerRadius: 0,
  phaseOffset: 0
};

export class LancerMinion extends BaseMinion {
  public lanceExtended = false;

  public getExtendedHitbox() {
    if (!this.lanceExtended) return null;
    return {
      x: this.position.x + this.facingDirection * 44,
      y: this.position.y - 9.6,
      width: 72,
      height: 14.4
    };
  }

  constructor(id: string, startPos: { x: number; y: number }, world: IWorld) {
    super(id, startPos, world);
    this.size = { width: 32, height: 44 };
    this.health = this.addComponent(HealthComponent, new HealthComponent(), {
      maxHealth: 6,
      invincibilityDuration: 0.15,
      onDamaged: ({ amount, currentHealth, maxHealth, sourceX, sourceY, intensity }: DamagePayload) => {
        this.world.events.publish("MINION_HURT", { id: this.id, amount, currentHealth, maxHealth, sourceX, sourceY, intensity });
      },
    });
    this.squashPivot = "feet";
    this.bodyColorValue = "hsl(222, 72%, 52%)";
    this.dissolveColorValue = "hsl(214, 90%, 70%)";
    this.initState(new LancerPatrolState(this));
  }

  /** Deep blue kite (violet is reserved for heal/resolve). */
  get minionColor(): string {
    return "hsl(222, 72%, 52%)";
  }

  public getVisualProfile(): VisualProfile {
    return LANCER_PROFILE;
  }

  protected updateNonTelegraphRotation(): void {
    if (this.attackState === "ATTACK") {
      this.targetRotation = this.facingDirection * 0.21;
      return;
    }
    super.updateNonTelegraphRotation();
  }

  protected updateExhaust(): void {
    if (Math.abs(this.velocity.x) > 0 && this.physics.isGrounded) {
      const isTelegraph = this.attackState === "TELEGRAPH";
      this.exhaustTimer = isTelegraph ? 0.05 : 0.15;
      const scrapeColor = isTelegraph ? "hsl(45, 100%, 60%)" : "rgba(255, 255, 255, 0.4)";
      this.world.events.publishSpark(
        this.position.x - this.facingDirection * (this.size.width / 2),
        this.position.y + this.size.height / 2,
        TrigLUT.atan2(0.5, -this.facingDirection) + (TrigLUT.random() * 0.3 - 0.15),
        scrapeColor,
        false,
        isTelegraph ? 3 : 1
      );
    }
  }
}
