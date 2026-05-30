// =============================================================================
// WinScene — "LEVEL COMPLETE / THRESHOLD" + final score + falling confetti +
// blinking "PRESS R TO PLAY AGAIN". R/Space -> restart; Esc -> Title.
// (DESIGN.md §12.5)
// =============================================================================

import { SCENES, KEYS } from '../config.js';
import { makeText } from '../ui.js';

export class WinScene extends Phaser.Scene {
  constructor() {
    super(SCENES.win);
  }

  init(data) {
    this.finalScore = data?.score ?? 0;
  }

  create() {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor('#000000');
    this.cameras.main.fadeIn(300, 0, 0, 0);

    this.createConfetti(width);

    makeText(this, width / 2, 100, 'LEVEL COMPLETE', 14, '#7ec96b').setOrigin(0.5);
    makeText(this, width / 2, 130, 'THRESHOLD', 10, '#9a9a9a').setOrigin(0.5);
    makeText(this, width / 2, 175, `SCORE ${this.finalScore}`, 10, '#ffffff').setOrigin(0.5);

    const prompt = makeText(this, width / 2, 240, 'PRESS R TO PLAY AGAIN', 10, '#ffffff').setOrigin(0.5);
    this.tweens.add({ targets: prompt, alpha: 0.15, duration: 600, yoyo: true, repeat: -1 });
    makeText(this, width / 2, 270, 'ESC FOR TITLE', 8, '#8a8a8a').setOrigin(0.5);

    this.input.keyboard.once('keydown-R', () => this.scene.start(SCENES.game));
    this.input.keyboard.once('keydown-SPACE', () => this.scene.start(SCENES.game));
    this.input.keyboard.once('keydown-ESC', () => this.scene.start(SCENES.title));
  }

  // Continuous falling particles across the top of the screen (DESIGN.md §14).
  createConfetti(width) {
    const colors = [KEYS.texParticle, KEYS.texParticleGray];
    colors.forEach((tex) => {
      this.add.particles(0, 0, tex, {
        x: { min: 0, max: width },
        y: -10,
        lifespan: 4000,
        speedY: { min: 40, max: 120 },
        speedX: { min: -20, max: 20 },
        scale: { start: 1.4, end: 1.4 },
        alpha: { start: 1, end: 0.6 },
        rotate: { min: 0, max: 360 },
        frequency: 90,
        quantity: 1,
      });
    });
  }
}
