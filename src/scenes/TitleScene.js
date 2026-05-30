// =============================================================================
// TitleScene — "RUSTCRAWLER / THRESHOLD" with controls, objective, and a
// blinking "PRESS SPACE TO START". Space/Enter -> gameplay. (DESIGN.md §12.2)
// =============================================================================

import { SCENES } from '../config.js';
import { makeText } from '../ui.js';

export class TitleScene extends Phaser.Scene {
  constructor() {
    super(SCENES.title);
  }

  create() {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor('#000000');

    makeText(this, width / 2, 60, 'RUSTCRAWLER', 16, '#ffffff').setOrigin(0.5);
    makeText(this, width / 2, 90, 'THRESHOLD', 12, '#9a9a9a').setOrigin(0.5);

    makeText(this, width / 2, 150, 'FIND THE KEY, REACH THE DOOR', 8, '#cfcfcf').setOrigin(0.5);

    const controls = [
      'MOVE: ARROWS / A D',
      'JUMP: SPACE / W / UP',
      'DASH: SHIFT / X (IN AIR)',
    ];
    controls.forEach((line, i) => {
      makeText(this, width / 2, 185 + i * 16, line, 8, '#8a8a8a').setOrigin(0.5);
    });

    // Blinking prompt.
    const prompt = makeText(this, width / 2, 290, 'PRESS SPACE TO START', 10, '#ffffff').setOrigin(0.5);
    this.tweens.add({ targets: prompt, alpha: 0.15, duration: 600, yoyo: true, repeat: -1 });

    // Input: Space or Enter starts the game.
    this.input.keyboard.once('keydown-SPACE', () => this.start());
    this.input.keyboard.once('keydown-ENTER', () => this.start());
  }

  start() {
    this.scene.start(SCENES.game);
  }
}
