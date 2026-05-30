// =============================================================================
// textures.js — Runtime-generated textures (no image assets for these).
//
//  - Tiny white / gray squares used by all particle emitters.
//  - Two 256x256 procedural cave parallax layers (stalactites + stalagmites).
//
// Generating these in code keeps the asset list small and matches DESIGN.md §2/§14.
// =============================================================================

import { KEYS } from './config.js';

// Create the small particle squares once. Called from BootScene.
export function generateParticleTextures(scene) {
  makeSquare(scene, KEYS.texParticle, 0xffffff, 3); // white 3x3
  makeSquare(scene, KEYS.texParticleGray, 0xb0b0b0, 3); // gray 3x3
}

function makeSquare(scene, key, color, size) {
  if (scene.textures.exists(key)) return;
  const g = scene.add.graphics();
  g.fillStyle(color, 1);
  g.fillRect(0, 0, size, size);
  g.generateTexture(key, size, size);
  g.destroy();
}

// Create the two parallax cave layers as 256x256 tileable textures.
// Far layer is darker, near layer lighter. Each draws a row of stalagmites along
// the bottom and stalactites along the top so the seam tiles reasonably.
export function generateBackgroundTextures(scene) {
  makeCaveLayer(scene, KEYS.texBgFar, 0x1c1c1c, 7);
  makeCaveLayer(scene, KEYS.texBgNear, 0x383838, 5);
}

function makeCaveLayer(scene, key, color, count) {
  if (scene.textures.exists(key)) return;
  const W = 256;
  const H = 256;
  const g = scene.add.graphics();
  g.fillStyle(color, 1);

  const step = W / count;
  for (let i = 0; i < count; i++) {
    const cx = i * step + step * 0.5;
    // Pseudo-random but deterministic heights so the texture looks organic.
    const topH = 40 + ((i * 53) % 60);
    const botH = 50 + ((i * 97) % 70);
    const halfW = step * 0.45;

    // Stalactite hanging from the top edge (triangle pointing down).
    g.fillTriangle(cx - halfW, 0, cx + halfW, 0, cx, topH);
    // Stalagmite rising from the bottom edge (triangle pointing up).
    g.fillTriangle(cx - halfW, H, cx + halfW, H, cx, H - botH);
  }

  g.generateTexture(key, W, H);
  g.destroy();
}
