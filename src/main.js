// =============================================================================
// main.js — Phaser.Game entry point. Wires display config and registers scenes.
//
// Loaded by index.html as an ES module (<script type="module" src="./src/main.js">).
// No bundler/build step: every import is a relative ES-module path.
// =============================================================================

import { GAME_WIDTH, GAME_HEIGHT, ZOOM } from './config.js';
import { BootScene } from './scenes/BootScene.js';
import { TitleScene } from './scenes/TitleScene.js';
import { ThresholdScene } from './scenes/ThresholdScene.js';
import { GameOverScene } from './scenes/GameOverScene.js';
import { WinScene } from './scenes/WinScene.js';

const config = {
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_WIDTH, // internal resolution 640x360
  height: GAME_HEIGHT,
  zoom: ZOOM, // rendered at 2x => 1280x720 window
  backgroundColor: '#000000',
  pixelArt: true, // nearest-neighbor, no smoothing
  roundPixels: true,
  physics: {
    default: 'arcade',
    arcade: {
      // Per-entity gravity is set on each body; no global gravity so flyers and
      // dashing players can opt out cleanly.
      gravity: { y: 0 },
      debug: false,
    },
  },
  scene: [BootScene, TitleScene, ThresholdScene, GameOverScene, WinScene],
};

// eslint-disable-next-line no-new
new Phaser.Game(config);
