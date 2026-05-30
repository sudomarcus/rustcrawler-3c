// =============================================================================
// GameOverScene — "YOU DIED" + final score + blinking "PRESS R TO RETRY".
// R/Space -> restart level; Esc -> Title. (DESIGN.md §12.4)
// =============================================================================

import { SCENES } from '../config.js';
import { makeText } from '../ui.js';

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super(SCENES.gameOver);
  }

  init(data) {
    this.finalScore = data?.score ?? 0;
  }

  create() {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor('#000000');
    this.cameras.main.fadeIn(300, 0, 0, 0);

    makeText(this, width / 2, 110, 'YOU DIED', 16, '#d24b4b').setOrigin(0.5);
    makeText(this, width / 2, 160, `SCORE ${this.finalScore}`, 10, '#ffffff').setOrigin(0.5);

    const prompt = makeText(this, width / 2, 230, 'PRESS R TO RETRY', 10, '#ffffff').setOrigin(0.5);
    this.tweens.add({ targets: prompt, alpha: 0.15, duration: 600, yoyo: true, repeat: -1 });
    makeText(this, width / 2, 260, 'ESC FOR TITLE', 8, '#8a8a8a').setOrigin(0.5);

    this.input.keyboard.once('keydown-R', () => this.scene.start(SCENES.game));
    this.input.keyboard.once('keydown-SPACE', () => this.scene.start(SCENES.game));
    this.input.keyboard.once('keydown-ESC', () => this.scene.start(SCENES.title));
  }
}
