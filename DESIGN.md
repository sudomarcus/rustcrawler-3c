# Game Design Document — *Rustcrawler: "Threshold"*

A single-level, momentum-focused 2D action platformer with a "feel-good movement" core
(coyote time, jump buffering, variable jump height, and a mid-air dash). The player explores
a side-scrolling cave, collects treasure, finds a key, and escapes through a locked door while
avoiding patrolling enemies, flyers, spikes, and bottomless pits.

This document describes the **game design** (rules, systems, values, collision behavior, and the
art/level assets) in enough detail to re-implement the game in Phaser from the provided assets.
It intentionally avoids prescribing code structure.

---

## 1. High-Concept

- **Genre:** 2D action platformer (precision-movement flavored).
- **View:** side-on, pixel-art, camera follows the player.
- **Scope:** one playable level named **"Threshold."**
- **Goal:** collect the key, reach the door, leave. Optionally maximize score by collecting coins/gems.
- **Tone:** dark, cavey, monochrome pixel art with a retro arcade font.
- **Session length:** ~1–3 minutes per run.

## 2. Presentation & Display

- **Internal resolution:** 640 × 360, rendered at **2× zoom** (so a 1280 × 720 window).
- **Tile size:** 16 × 16 px.
- **Rendering:** pixel-art mode (nearest-neighbor, no smoothing). Background color black (`#000000`).
- **Font:** "Press Start 2P" (Google Fonts), used for all UI text, drawn at 2× resolution for crispness.
- **Parallax background:** two procedurally-generated cave layers of stalactites/stalagmites:
  - Far layer: dark gray (`#1c1c1c`) shapes, scroll factor **0.15**, depth `-20`.
  - Near layer: lighter gray (`#383838`) shapes, scroll factor **0.4**, depth `-10`.
  - These are generated at runtime as 256×256 textures and tiled across the level; they are not
    image assets. A re-implementation may substitute any subtle two-depth parallax cave backdrop.

## 3. Controls

| Action | Keys |
|---|---|
| Move left | Left Arrow **or** A |
| Move right | Right Arrow **or** D |
| Jump | Space **or** W **or** Up |
| Dash | Shift **or** X (mid-air only) |
| Retry / Continue (menus) | R or Space |
| Back to title (menus) | Esc |

- Jump is **variable height**: releasing the jump key early cuts the jump short (see §5).
- Dash only works while airborne and on a cooldown (see §5).

## 4. Core Loop & Win/Lose

1. Player spawns at the level's Spawn point.
2. Explore left-to-right (the level is wide: 150 tiles), collecting coins and gems.
3. Find and touch the **Key** → all doors visually unlock.
4. Touch the **Door** while holding the key → level complete → **Win** screen.
5. **Death** occurs by: losing all 3 hearts, touching a pit, or falling below the world.
   Death → **Game Over** screen.
- There is **no timer** and **no checkpoint**; death restarts the level from the beginning.
- Score persists into the Win/Game Over screen for display only (no high-score storage).

## 5. Player Avatar — Movement Tuning (authoritative values)

These values define the avatar's feel and should be reproduced for parity. Units are Phaser
Arcade pixels and milliseconds.

### Horizontal movement
| Parameter | Value |
|---|---|
| Ground acceleration | 1400 px/s² |
| Ground deceleration (no input) | 2000 px/s² |
| Air acceleration | 900 px/s² |
| Air deceleration (no input) | 600 px/s² |
| Max horizontal run speed | 200 px/s |

Movement is integrated by acceleration toward a clamped max speed; with no horizontal input the
velocity decays toward zero by the deceleration value. (Ground vs. air uses the respective pair.)

### Jump & gravity
| Parameter | Value |
|---|---|
| Gravity (applied to player) | 1100 px/s² |
| Jump velocity (initial, upward) | -440 px/s |
| Jump-cut velocity (on early release) | -140 px/s |
| Coyote time (jump allowed after leaving ground) | 90 ms |
| Jump buffer (early press still triggers on landing) | 110 ms |
| Max fall speed (vertical velocity cap) | 800 px/s |

- **Variable jump height:** if the jump key is released while rising faster than the jump-cut
  velocity (i.e. `vy < -140`), vertical velocity is clamped to -140, shortening the hop.
- **Coyote time:** a jump is permitted up to 90 ms after walking off a ledge.
- **Jump buffer:** a jump pressed up to 110 ms before landing fires automatically on landing.

### Dash
| Parameter | Value |
|---|---|
| Dash speed | 480 px/s (horizontal, in facing direction) |
| Dash duration | 220 ms |
| Dash cooldown | 900 ms (measured after the dash ends) |
| Exit speed after dash | 0.6 × max speed (=120) in facing direction |

- Dash is **air-only** (ignored while grounded) and **disables gravity** for its duration, giving
  a flat horizontal burst. After it ends, gravity resumes and horizontal speed drops to the exit speed.
- Dash cannot be re-triggered until the cooldown elapses, and not while already dashing.
- A jump cannot occur during a dash.

### Health & damage
| Parameter | Value |
|---|---|
| Max health | 3 hearts |
| Invulnerability after a hit | 1200 ms |
| Knockback X (away from damage source) | 220 px/s |
| Knockback Y (upward) | -260 px/s |

- Taking damage: lose 1 heart, become invulnerable for 1200 ms (flashing), get knocked back away
  from the hazard/enemy, and cancel any active dash.
- Repeated contact during i-frames does no damage.
- Health reaching 0 → death.

### Player collision body
- Player physics body is smaller than the sprite: roughly **10 × 14 px** with an offset of
  about **(3, 2)** from the 16×16 sprite, centered origin. This keeps collisions tight/forgiving.

## 6. Camera

- Follows the player smoothly (lerp ≈ 0.12 on both axes).
- **Deadzone** of about 160 × 90 px (player can move within this box without the camera moving).
- **Look-ahead:** camera offsets horizontally in the direction of travel, scaled by current speed
  (up to ~40 px at full speed), so the player sees more of where they're going.
- Camera is bounded to the level dimensions.
- Camera **shake** on damage (~120 ms, small) and on death (~220 ms, stronger).
- Scene transitions use camera **fade out → fade in** (death ~500 ms, win ~400 ms).

## 7. Collectibles & Items

| Item | Points | Behavior |
|---|---|---|
| Coin | 10 | Static, no gravity; collected on overlap; emits a sparkle burst + pickup SFX; destroyed. |
| Gem | 100 | Same as coin but worth more. |
| Key | 0 | Bobs up/down gently (tween). On pickup: sets "has key," shows a key icon in the HUD, plays pickup SFX, sparkle burst, and **opens all doors** (door art switches to the open frame). |
| Door | — | Locked by default. Touching while **holding the key** completes the level. Touching without the key does nothing. |

- Coins/gems/key/door are all **non-solid overlap triggers** (the player passes through them; the
  effect is triggered by overlap, not collision).

## 8. Hazards

| Hazard | Effect | Collision behavior |
|---|---|---|
| **Spikes** | Deal 1 damage (with knockback + i-frames) on overlap. | Built per 16px column from a rectangular Tiled object; each spike has a tight static body (~12 × 8, sat low in the tile, offset ~ (2, 6)) so only the spike tips hurt. Non-solid (overlap, you don't stand on them). |
| **Pits** | **Instant death** on overlap. | Invisible rectangular static trigger zones placed over gaps; sized to the Tiled object's rectangle. |
| **Fall-out** | Instant death. | If the player falls more than ~32 px below the world bounds, they die. |

## 9. Enemies

### Ground Enemy ("crawler")
- Walks back and forth around its spawn point within `± patrolDist` (default 64 px; the level uses
  per-enemy values, e.g. 48).
- **Speed:** 50 px/s. Affected by gravity (gravity ≈ 800), collides with the ground and platforms.
- Reverses direction at the patrol bounds **and** when blocked by a wall (`blocked.left/right`).
- Animated by cycling 5 frames; sprite flips to face travel direction.
- Contact with player → 1 damage to the player (enemy is not defeated by contact; there is **no
  stomp mechanic** in this design).

### Flying Enemy ("flyer")
- Moves **vertically** up and down around its spawn point within `± patrolDist` (default 48; level
  uses e.g. 64).
- **Speed:** 60 px/s. **No gravity**, does not collide with terrain (free-floating).
- Reverses at the vertical patrol bounds. Animated by cycling 3 frames.
- Contact with player → 1 damage.

> Re-implementation note: enemies are **not** defeatable in the shipped design — they are moving
> hazards. If filling gaps, do not add a kill-on-stomp unless intentionally extending the design.

## 10. Moving Platforms

- A moving platform is a horizontal strip of `width / 16` tiles (left/mid/right end caps when more
  than one tile wide).
- It oscillates between its start position and start + `(dx, dy)` using smooth ease-in-out
  (cosine) motion. A full there-and-back cycle takes `2 × duration` ms.
- Level values: `dx`/`dy` offsets in pixels (the shipped level uses vertical platforms with
  `dy = -96`, `dx = 0`) and `duration` (e.g. 2400 ms one-way).
- **Special collision:** platforms are **one-way / top-only**. Collision is enabled on the **top**
  surface only — the player can jump up through a platform from below and from the sides, but lands
  and stands on top. (Implementation detail: down/left/right collision checks are disabled.)
- Both the player and ground enemies collide with platforms.
- Platforms are immovable, gravity-disabled bodies whose position is driven manually each frame.

> Known design caveat (preserve or fix as you see fit): the shipped platforms do **not** transfer
> their motion to a rider, so a rider on a horizontally-moving platform would slide; the shipped
> level avoids this by using vertical platforms. A faithful re-implementation may keep this, but
> carrying the rider is a reasonable "best-judgement" improvement.

## 11. HUD

- **Hearts:** up to 3 heart icons, top-left, hidden as health is lost. Fixed to the camera.
- **Score:** top-right, format `SCORE <n>`, updates on pickup.
- **Key icon:** top-right (below score), hidden until the key is collected, then shown.
- HUD is screen-fixed (scroll factor 0) and drawn above everything.

## 12. Scene / Screen Flow

1. **Boot:** loads all assets, generates particle + background textures, waits for the font, then
   goes to Title.
2. **Title ("RUSTCRAWLER / THRESHOLD"):** shows controls and the objective
   ("FIND THE KEY, REACH THE DOOR"), blinking "PRESS SPACE TO START." Space/Enter → gameplay.
3. **Threshold (gameplay):** the level described above.
4. **Game Over ("YOU DIED"):** shows final score, blinking "PRESS R TO RETRY." R/Space → restart
   level; Esc → Title.
5. **Win ("LEVEL COMPLETE / THRESHOLD"):** shows final score, falling confetti particles, blinking
   "PRESS R TO PLAY AGAIN." R/Space → restart; Esc → Title.

## 13. Audio (SFX, no music)

All are short one-shot `.ogg` effects in `assets/audio/`, played on the matching event:

| File | Event | Approx volume |
|---|---|---|
| `jump.ogg` | On jump | 0.5 |
| `dash.ogg` | On dash start | 0.5 |
| `pickup.ogg` | On coin/gem/key pickup | 0.5 |
| `hit.ogg` | On taking damage | 0.6 |
| `land.ogg` | (Loaded for landing; hook to the grounded transition) | ~0.5 |

There is no background music track.

## 14. Visual Effects / Particles (game-feel)

- **Run dust:** small white particles kicked up behind the player while running on the ground
  (not while dashing). Emitted from just behind/below the feet.
- **Jump puff:** a burst of ~8 particles at the feet on jump, and again on landing (after a short
  startup grace so it doesn't fire on the first frame).
- **Dash trail:** a streak of gray particles emitted along the dash path, plus a burst at dash start.
- **Pickup sparkle:** a ~10-particle burst at the location of any collected coin/gem/key.
- **Confetti:** continuous falling particles across the top of the Win screen.
- All particle textures are generated at runtime (small white/gray squares), not image assets.

---

## 15. Art & Level Assets (reuse these exactly)

### Tilesheet
- `assets/tiles/monochrome_tilemap_packed.png` — the tileset image used for the **tilemap**
  (loaded as a plain image; this is the version with no inter-tile padding).
- `assets/tiles/monochrome_tilemap_transparent_packed.png` — the **transparent** version, loaded as
  a **spritesheet** of 16×16 frames; used for the player, items, enemies, hearts, platform tiles, etc.
- Both are 16×16-tile monochrome sheets (Kenney-style "monochrome" pack).

### Frame index map (0-based spritesheet frames in the transparent sheet)
Reproduce sprite appearances using these frame indices:

| Semantic | Frame(s) |
|---|---|
| Player idle | 260 |
| Player run A / B | 261 / 262 |
| Player jump / airborne / dash | 263 |
| Coin | 1 |
| Gem | 102 |
| Key | 96 |
| Door — locked / open | 56 / 58 |
| Spike | 122 |
| Ground enemy (animation cycle) | 340, 341, 342, 343, 344 |
| Flying enemy (animation cycle) | 383, 384, 385 |
| Heart (full) | 42 |
| Moving platform left / mid / right | 250 / 251 / 252 |

### Tilemap collision
- Ground tile of interest is frame/ID **131** (solid). In practice the **Ground** tile layer uses
  `setCollisionByExclusion([-1])` — i.e. **every non-empty tile in the Ground layer is solid**.

### Level file
- `assets/maps/threshold.json` — a **Tiled** map exported to JSON (the loader treats it as
  Tiled JSON). Properties:
  - **Size:** 150 × 30 tiles, 16 × 16 px each (2400 × 480 px world). Not infinite.
  - **Tileset:** named `tiles`, `firstgid` 1, image `monochrome_tilemap_packed.png`.
  - **Tile layer:** `Ground` (150 × 30) — the solid terrain.
  - **Object layers** (each object's position in pixels; for non-tile objects use top-left + size,
    for tile/gid objects the y is the bottom edge):

| Object layer | Count | Meaning / properties |
|---|---|---|
| `Spawn` | 1 | Player start position. |
| `Coins` | 33 | Coin pickups (10 pts each). |
| `Gems` | 4 | Gem pickups (100 pts each). |
| `Spikes` | 7 | Rectangular spike zones (subdivided into per-16px columns). |
| `Pits` | 7 | Rectangular instant-death zones over gaps. |
| `Enemies` | 4 | Ground enemies. Property: `patrolDist` (int, e.g. 48). |
| `FlyingEnemies` | 4 | Flying enemies. Property: `patrolDist` (int, e.g. 64). |
| `MovingPlatforms` | 3 | Property: `dx`, `dy` (int px offsets), `duration` (int ms, e.g. 2400). Width from the object's width. |
| `Key` | 1 | The key. |
| `Door` | 1 | The exit door. |

- Re-implementation must read object **custom properties** (`patrolDist`, `dx`, `dy`, `duration`)
  to reproduce enemy/platform behavior; sensible fallbacks: `patrolDist` 48–64, `duration` 2000–2400.

### How positions are interpreted
- Tile/gid-based objects: Tiled gives the **bottom-left**; the sprite center is
  `(x + w/2, y - h/2)`.
- Rectangle objects (Spikes, Pits): use `x, y` as top-left and `width, height` as the zone size;
  the center is `(x + w/2, y + h/2)`.
- If an object has no width/height, default to one tile (16).

---

## 16. Summary of "Special" Behaviors to Not Miss
1. **One-way moving platforms** (land on top, pass through from below/sides).
2. **Variable jump height** via jump-cut on early release (-140 clamp).
3. **Coyote time (90 ms)** and **jump buffering (110 ms)**.
4. **Air-only dash** that disables gravity for 220 ms, with a 900 ms cooldown.
5. **Spikes hurt but pits kill instantly**; falling out of the world kills.
6. **Key opens the door**; door does nothing without the key.
7. **Enemies are hazards, not stompable.**
8. **i-frames (1200 ms) + knockback** on damage; 3 hearts.
