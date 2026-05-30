// =============================================================================
// Crawler.js — ground enemy. Walks back and forth around its spawn within
// ± patrolDist, affected by gravity, collides with terrain/platforms, and
// reverses at the patrol bounds OR when blocked by a wall. (DESIGN.md §9)
//
// Enemies are pure hazards: contact damages the player, and they are NOT
// defeatable (no stomp mechanic).
// =============================================================================

import { CRAWLER, FRAMES, KEYS } from '../config.js';

export class Crawler extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, patrolDist) {
    super(scene, x, y, KEYS.sprites, FRAMES.enemyWalk[0]);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.spawnX = x;
    this.patrolDist = patrolDist ?? CRAWLER.defaultPatrol;
    this.dir = -1; // start walking left

    this.setGravityY(CRAWLER.gravity);
    this.body.setSize(12, 12).setOffset(2, 4);
    this.setVelocityX(this.dir * CRAWLER.speed);
    this.anims.play('enemy-walk', true);
  }

  update() {
    const left = this.spawnX - this.patrolDist;
    const right = this.spawnX + this.patrolDist;

    // Reverse at the patrol bounds...
    if (this.dir < 0 && this.x <= left) this.dir = 1;
    else if (this.dir > 0 && this.x >= right) this.dir = -1;

    // ...or when blocked by a wall.
    if (this.body.blocked.left || this.body.touching.left) this.dir = 1;
    else if (this.body.blocked.right || this.body.touching.right) this.dir = -1;

    this.setVelocityX(this.dir * CRAWLER.speed);
    this.setFlipX(this.dir > 0); // base art faces left
  }
}
