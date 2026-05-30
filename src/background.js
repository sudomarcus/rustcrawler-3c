// =============================================================================
// background.js — two-depth parallax cave backdrop using the runtime-generated
// 256x256 textures, tiled across the whole level. (DESIGN.md §2)
// =============================================================================

import { KEYS } from './config.js';

export function createParallax(scene, worldWidth, worldHeight) {
  // TileSprites cover the visible camera area and repeat the texture; their
  // scrollFactor creates the parallax. We make them as wide as the screen and
  // pin them to the camera via scrollFactor < 1 plus a follow in update — but
  // simplest robust approach: cover the full world with a tiled sprite and let
  // scrollFactor do the parallax.
  const w = scene.scale.width;
  const h = scene.scale.height;

  const far = scene.add
    .tileSprite(0, 0, w, h, KEYS.texBgFar)
    .setOrigin(0, 0)
    .setScrollFactor(0) // pinned to camera; we scroll the texture manually
    .setDepth(-20);

  const near = scene.add
    .tileSprite(0, 0, w, h, KEYS.texBgNear)
    .setOrigin(0, 0)
    .setScrollFactor(0)
    .setDepth(-10);

  return {
    far,
    near,
    // Scroll texture offsets by camera scroll * parallax factor for a clean,
    // seamless parallax that works regardless of world size.
    update(cam) {
      far.tilePositionX = cam.scrollX * 0.15;
      far.tilePositionY = cam.scrollY * 0.15;
      near.tilePositionX = cam.scrollX * 0.4;
      near.tilePositionY = cam.scrollY * 0.4;
    },
  };
}
