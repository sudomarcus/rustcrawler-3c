// =============================================================================
// BootScene — loads all assets, generates runtime textures, defines animations,
// waits for the web font, then hands off to the Title screen. (DESIGN.md §12.1)
// =============================================================================

import { KEYS, FRAMES, SCENES, SHEET_FRAME_W, SHEET_FRAME_H } from '../config.js';
import { generateParticleTextures, generateBackgroundTextures } from '../textures.js';

export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENES.boot);
  }

  preload() {
    // Simple loading text (default font; the pixel font may not be ready yet).
    const { width, height } = this.scale;
    this.add
      .text(width / 2, height / 2, 'LOADING...', { fontFamily: 'monospace', fontSize: '16px', color: '#ffffff' })
      .setOrigin(0.5);

    // Tilemap tileset image (the NON-transparent / non-padded sheet).
    this.load.image(KEYS.tilesImage, 'assets/tiles/monochrome_tilemap_packed.png');

    // Transparent sheet as a 16x16 spritesheet for all sprites.
    this.load.spritesheet(KEYS.sprites, 'assets/tiles/monochrome_tilemap_transparent_packed.png', {
      frameWidth: SHEET_FRAME_W,
      frameHeight: SHEET_FRAME_H,
    });

    // Tiled JSON map.
    this.load.tilemapTiledJSON(KEYS.map, 'assets/maps/threshold.json');

    // Audio (short one-shot .ogg effects).
    this.load.audio(KEYS.sfxJump, 'assets/audio/jump.ogg');
    this.load.audio(KEYS.sfxDash, 'assets/audio/dash.ogg');
    this.load.audio(KEYS.sfxPickup, 'assets/audio/pickup.ogg');
    this.load.audio(KEYS.sfxHit, 'assets/audio/hit.ogg');
    this.load.audio(KEYS.sfxLand, 'assets/audio/land.ogg');
  }

  create() {
    generateParticleTextures(this);
    generateBackgroundTextures(this);
    this.defineAnimations();

    // Wait for "Press Start 2P" before showing UI text, so the first frame of the
    // Title isn't drawn with a fallback font. document.fonts is supported in all
    // evergreen browsers; we fall back to a short timer if it's missing.
    this.waitForFont(() => this.scene.start(SCENES.title));
  }

  // Register sprite animations once for the whole game.
  defineAnimations() {
    const sheet = KEYS.sprites;

    if (!this.anims.exists('player-run')) {
      this.anims.create({
        key: 'player-run',
        frames: [{ key: sheet, frame: FRAMES.playerRunA }, { key: sheet, frame: FRAMES.playerRunB }],
        frameRate: 10,
        repeat: -1,
      });
    }

    if (!this.anims.exists('enemy-walk')) {
      this.anims.create({
        key: 'enemy-walk',
        frames: FRAMES.enemyWalk.map((f) => ({ key: sheet, frame: f })),
        frameRate: 8,
        repeat: -1,
      });
    }

    if (!this.anims.exists('flyer-fly')) {
      this.anims.create({
        key: 'flyer-fly',
        frames: FRAMES.flyer.map((f) => ({ key: sheet, frame: f })),
        frameRate: 6,
        repeat: -1,
      });
    }
  }

  waitForFont(done) {
    const family = 'Press Start 2P';
    if (document.fonts && document.fonts.load) {
      // Load the font at the sizes we use, then continue regardless of outcome.
      Promise.all([document.fonts.load(`16px "${family}"`), document.fonts.load(`8px "${family}"`)])
        .then(() => document.fonts.ready)
        .then(done)
        .catch(done);
    } else {
      this.time.delayedCall(300, done);
    }
  }
}
