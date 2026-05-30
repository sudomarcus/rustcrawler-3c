// =============================================================================
// MovingPlatform.js — a horizontal strip of width/16 tiles that oscillates
// between its start and start+(dx,dy) using smooth ease-in-out (cosine) motion.
// (DESIGN.md §10)
//
// Special collision: ONE-WAY / TOP-ONLY. The player can pass up through it from
// below and from the sides, but lands and stands on top. We implement this with
// a Phaser arcade collider whose processCallback rejects any contact that isn't
// the rider landing on the top surface.
//
// The platform is an immovable, gravity-disabled body whose position is driven
// manually each frame. As a best-judgement improvement over the shipped caveat,
// we carry riders by applying the platform's per-frame delta to anything resting
// on top, so vertical (and horizontal) platforms don't slide the player off.
// =============================================================================

import { FRAMES, KEYS, TILE } from '../config.js';

export class MovingPlatform extends Phaser.Physics.Arcade.Sprite {
  // x, y = center of the leftmost tile's start position (already converted by scene).
  constructor(scene, centerX, centerY, widthPx, dx, dy, duration) {
    super(scene, centerX, centerY, KEYS.sprites, FRAMES.platMid);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.startX = centerX;
    this.startY = centerY;
    this.dx = dx;
    this.dy = dy;
    this.duration = Math.max(1, duration); // one-way time in ms
    this.elapsed = 0;

    const tiles = Math.max(1, Math.round(widthPx / TILE));
    this.widthPx = tiles * TILE;

    // Immovable, gravity-free body sized to the full strip.
    // We keep the host sprite at scale 1 (so source px == world px) and just grow
    // the body to span the whole strip. setSize centers the body on the sprite by
    // default, which is exactly what we want for a centered-origin strip.
    this.body.setAllowGravity(false);
    this.body.setImmovable(true);
    this.body.setSize(this.widthPx, TILE, true); // true => recenter body on sprite

    // Visual: render the actual tile art (left / mid* / right) as separate sprites
    // so the strip looks right. This host sprite carries the wide physics body but
    // is itself invisible.
    this.setVisible(false);
    this.tileSprites = this.buildTileArt(scene, tiles);

    // Track last position so we can compute the per-frame delta for riders.
    this.lastX = centerX;
    this.lastY = centerY;
    this.riders = new Set();
  }

  buildTileArt(scene, tiles) {
    const sprites = [];
    const leftEdge = this.startX - this.widthPx / 2;
    for (let i = 0; i < tiles; i++) {
      let frame = FRAMES.platMid;
      if (tiles > 1 && i === 0) frame = FRAMES.platLeft;
      else if (tiles > 1 && i === tiles - 1) frame = FRAMES.platRight;
      const sx = leftEdge + i * TILE + TILE / 2;
      const s = scene.add.sprite(sx, this.startY, KEYS.sprites, frame);
      sprites.push(s);
    }
    return sprites;
  }

  // Cosine ease-in-out oscillation. A full there-and-back cycle = 2 * duration.
  update(dtMs) {
    this.elapsed += dtMs;
    const cycle = this.duration * 2;
    const t = (this.elapsed % cycle) / cycle; // 0..1 over a full cycle
    // 0 -> 1 -> 0 smoothly via (1 - cos(2*pi*t)) / 2.
    const k = (1 - Math.cos(2 * Math.PI * t)) / 2;

    const nx = this.startX + this.dx * k;
    const ny = this.startY + this.dy * k;

    const moveX = nx - this.x;
    const moveY = ny - this.y;

    // Drive the body manually.
    this.x = nx;
    this.y = ny;
    this.body.updateFromGameObject();

    // Keep the visible tile art aligned with the body.
    for (let i = 0; i < this.tileSprites.length; i++) {
      this.tileSprites[i].x += moveX;
      this.tileSprites[i].y += moveY;
    }

    // Carry riders that are currently resting on top.
    if (this.riders.size > 0) {
      for (const r of this.riders) {
        r.x += moveX;
        r.y += moveY;
        if (r.body) r.body.updateFromGameObject?.();
      }
      this.riders.clear(); // refreshed each frame by the collider
    }
  }

  // Register a rider (called from the collider when something lands on top).
  addRider(obj) {
    this.riders.add(obj);
  }
}
