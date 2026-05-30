// =============================================================================
// Flyer.js — flying enemy. Moves vertically up/down around its spawn within
// ± patrolDist. No gravity, does not collide with terrain (free-floating).
// Contact damages the player. (DESIGN.md §9)
// =============================================================================

import { FLYER, KEYS, FRAMES } from '../config.js';

export class Flyer extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, patrolDist) {
    super(scene, x, y, KEYS.sprites, FRAMES.flyer[0]);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.spawnY = y;
    this.patrolDist = patrolDist ?? FLYER.defaultPatrol;
    this.dir = -1; // start moving up

    this.body.setAllowGravity(false); // free-floating
    this.body.setSize(12, 12).setOffset(2, 2);
    this.setVelocityY(this.dir * FLYER.speed);
    this.anims.play('flyer-fly', true);
  }

  update() {
    const top = this.spawnY - this.patrolDist;
    const bottom = this.spawnY + this.patrolDist;

    if (this.dir < 0 && this.y <= top) this.dir = 1;
    else if (this.dir > 0 && this.y >= bottom) this.dir = -1;

    this.setVelocityY(this.dir * FLYER.speed);
  }
}
