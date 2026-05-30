// =============================================================================
// hud.js — screen-fixed HUD: hearts (top-left), score (top-right), key icon
// (top-right, below score, hidden until collected). (DESIGN.md §11)
//
// Everything here has scrollFactor 0 and a high depth so it floats above the
// world and the parallax.
// =============================================================================

import { FRAMES, HEALTH, KEYS } from './config.js';
import { makeText } from './ui.js';

const HUD_DEPTH = 1000;

export class HUD {
  constructor(scene) {
    this.scene = scene;
    const w = scene.scale.width;

    // Hearts, top-left.
    this.hearts = [];
    for (let i = 0; i < HEALTH.max; i++) {
      const h = scene.add
        .image(10 + i * 16, 12, KEYS.sprites, FRAMES.heart)
        .setScrollFactor(0)
        .setDepth(HUD_DEPTH)
        .setScale(1);
      this.hearts.push(h);
    }

    // Score, top-right.
    this.scoreText = makeText(scene, w - 8, 8, 'SCORE 0', 8, '#ffffff')
      .setOrigin(1, 0)
      .setScrollFactor(0)
      .setDepth(HUD_DEPTH);

    // Key icon, below score, hidden until collected.
    this.keyIcon = scene.add
      .image(w - 8, 28, KEYS.sprites, FRAMES.key)
      .setOrigin(1, 0)
      .setScrollFactor(0)
      .setDepth(HUD_DEPTH)
      .setVisible(false);
  }

  setHealth(n) {
    for (let i = 0; i < this.hearts.length; i++) {
      this.hearts[i].setVisible(i < n);
    }
  }

  setScore(n) {
    this.scoreText.setText(`SCORE ${n}`);
  }

  showKey() {
    this.keyIcon.setVisible(true);
  }
}
