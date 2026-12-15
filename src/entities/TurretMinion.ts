import { BaseMinion } from "./BaseMinion";
import { HealthComponent, DamagePayload } from "@/entities/components/HealthComponent";
import { IWorld } from "@/core/Interfaces";
import { TurretPatrolState } from "./MinionStates";
import { TrigLUT } from "@/core/TrigLUT";
import { VisualProfile } from "@/core/visuals/ShapeRenderer";

const TURRET_PROFILE: VisualProfile = {
  shapeFamily: "hex",
  danger: 0.2,
  weight: 0.5,
  corruption: 0.1,
  hueRole: "minion-logic",
  strokePx: 2,
  spinRate: 0.2,
  wobbleAmp: 0,
  cornerRadius: 0,
  phaseOffset: 0
};

export class TurretMinion extends BaseMinion {
  constructor(id: string, startPos: { x: number; y: number }, world: IWorld) {
    super(id, startPos, world);
    this.size = { width: 40, height: 40 };
    this.health = this.addComponent(HealthComponent, new HealthComponent(), {
      maxHealth: 5,
      invincibilityDuration: 0.15,
      onDamaged: ({ amount, currentHealth, maxHealth, sourceX, sourceY, intensity }: DamagePayload) => {
        this.world.events.publish("MINION_HURT", { id: this.id, amount, currentHealth, maxHealth, sourceX, sourceY, intensity });
      },
    });
    this.physics.gravity = 0;
    this.squashPivot = "feet";
    this.canFallIntoHazards = false;
    this.bodyColorValue = "hsl(198, 64%, 58%)";
    this.dissolveColorValue = "hsl(190, 90%, 66%)";
    this.initState(new TurretPatrolState(this));
  }

  /** Bright steel-cyan hex with a hot rim and a dark outline band: pops off the stone, never sinks into it. */
  get minionColor(): string {
    return "hsl(198, 64%, 58%)";
  }

  public getVisualProfile(): VisualProfile {
    return TURRET_PROFILE;
  }

  protected updateExhaust(): void {
    if (this.attackState === "TELEGRAPH") {
      this.exhaustTimer = 0.06;
      this.world.events.publishSpark(
        this.position.x + (TrigLUT.random() * 16 - 8),
        this.position.y - this.size.height / 2,
        -Math.PI / 2 + (TrigLUT.random() * 0.2 - 0.1),
        "hsl(0, 100%, 65%)",
        false,
        2
      );
    }
  }
}
