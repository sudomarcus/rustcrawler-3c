// =============================================================================
// config.js — Central tuning constants.
//
// All authoritative gameplay values from DESIGN.md live here so they are easy to
// audit against the spec and tweak in one place. Units are Phaser Arcade pixels
// and milliseconds unless noted.
// =============================================================================

// --- Display / world ---------------------------------------------------------
export const GAME_WIDTH = 640;
export const GAME_HEIGHT = 360;
export const ZOOM = 2; // 640x360 internal, rendered at 2x => 1280x720 window
export const TILE = 16; // tile / sprite size in px

// Tilesheet geometry (both PNGs are 320x320 => 20x20 grid of 16px tiles).
export const SHEET_FRAME_W = 16;
export const SHEET_FRAME_H = 16;

// --- Asset keys --------------------------------------------------------------
export const KEYS = {
  // images / spritesheets
  tilesImage: 'tiles_image', // plain image used for the tilemap tileset
  sprites: 'sprites', // transparent sheet loaded as 16x16 spritesheet
  map: 'threshold', // tiled JSON key
  // audio
  sfxJump: 'sfx_jump',
  sfxDash: 'sfx_dash',
  sfxPickup: 'sfx_pickup',
  sfxHit: 'sfx_hit',
  sfxLand: 'sfx_land',
  // generated textures
  texParticle: 'tex_particle',
  texParticleGray: 'tex_particle_gray',
  texBgFar: 'tex_bg_far',
  texBgNear: 'tex_bg_near',
};

// --- Spritesheet frame indices (0-based, from DESIGN.md §15) ------------------
export const FRAMES = {
  playerIdle: 260,
  playerRunA: 261,
  playerRunB: 262,
  playerJump: 263, // also used for airborne / dash
  coin: 1,
  gem: 102,
  key: 96,
  doorLocked: 56,
  doorOpen: 58,
  spike: 122,
  enemyWalk: [340, 341, 342, 343, 344],
  flyer: [383, 384, 385],
  heart: 42,
  platLeft: 250,
  platMid: 251,
  platRight: 252,
};

// --- Horizontal movement (DESIGN.md §5) --------------------------------------
export const MOVE = {
  groundAccel: 1400,
  groundDecel: 2000,
  airAccel: 900,
  airDecel: 600,
  maxRunSpeed: 200,
};

// --- Jump & gravity ----------------------------------------------------------
export const JUMP = {
  gravity: 1100,
  velocity: -440, // initial upward jump impulse
  cutVelocity: -140, // clamp on early release (variable jump height)
  coyoteMs: 90, // grace period to still jump after leaving ground
  bufferMs: 110, // early press still triggers on landing
  maxFallSpeed: 800, // vertical velocity cap
};

// --- Dash --------------------------------------------------------------------
export const DASH = {
  speed: 480, // horizontal burst speed, in facing direction
  durationMs: 220,
  cooldownMs: 900, // measured AFTER the dash ends
  exitSpeed: 0.6 * MOVE.maxRunSpeed, // 120 px/s in facing direction after dash
};

// --- Health & damage ---------------------------------------------------------
export const HEALTH = {
  max: 3,
  iframesMs: 1200,
  knockbackX: 220, // away from damage source
  knockbackY: -260, // upward
};

// --- Player physics body (smaller than 16x16 sprite, centered origin) --------
export const PLAYER_BODY = { w: 10, h: 14, offX: 3, offY: 2 };

// --- Camera (DESIGN.md §6) ---------------------------------------------------
export const CAMERA = {
  lerp: 0.12,
  deadzoneW: 160,
  deadzoneH: 90,
  lookAheadMax: 40, // max horizontal look-ahead at full speed
  shakeHitMs: 120,
  shakeHitIntensity: 0.006,
  shakeDeathMs: 220,
  shakeDeathIntensity: 0.012,
  fadeDeathMs: 500,
  fadeWinMs: 400,
};

// --- Collectible point values ------------------------------------------------
export const POINTS = { coin: 10, gem: 100 };

// --- Enemies -----------------------------------------------------------------
export const CRAWLER = {
  speed: 50,
  gravity: 800,
  defaultPatrol: 64,
};
export const FLYER = {
  speed: 60,
  defaultPatrol: 48,
};

// --- Fall-out threshold (px below world bounds) ------------------------------
export const FALLOUT_MARGIN = 32;

// --- Audio volumes -----------------------------------------------------------
export const VOLUMES = {
  jump: 0.5,
  dash: 0.5,
  pickup: 0.5,
  hit: 0.6,
  land: 0.5,
};

// --- Scene keys --------------------------------------------------------------
export const SCENES = {
  boot: 'BootScene',
  title: 'TitleScene',
  game: 'ThresholdScene',
  gameOver: 'GameOverScene',
  win: 'WinScene',
};
