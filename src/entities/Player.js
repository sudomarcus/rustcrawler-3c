// =============================================================================
// Player.js — the avatar. Owns all "feel-good movement": acceleration-based run,
// variable-height jump, coyote time, jump buffering, an air-only dash, and the
// health / i-frame / knockback system. (DESIGN.md §5)
//
// The scene feeds this class input + dt each frame via update(); the scene owns
// collisions, hazards, and the camera.
// =============================================================================

import { MOVE, JUMP, DASH, HEALTH, PLAYER_BODY, FRAMES, KEYS, VOLUMES } from '../config.js';

export class Player extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, KEYS.sprites, FRAMES.playerIdle);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setOrigin(0.5, 0.5);

    // Tight, forgiving collision body (~10x14 with a (3,2) offset).
    this.body.setSize(PLAYER_BODY.w, PLAYER_BODY.h);
    this.body.setOffset(PLAYER_BODY.offX, PLAYER_BODY.offY);
    this.body.setMaxVelocityY(JUMP.maxFallSpeed); // vertical fall cap

    this.setGravityY(JUMP.gravity);
    this.setCollideWorldBounds(false); // falling out of the world should kill

    // --- timers / state (ms-based, decremented by dt) ---
    this.facing = 1; // 1 = right, -1 = left
    this.coyoteTimer = 0; // counts down after leaving ground
    this.jumpBufferTimer = 0; // counts down after a jump press
    this.dashTimer = 0; // > 0 while dashing
    this.dashCooldownTimer = 0; // > 0 while dash unavailable
    this.iframeTimer = 0; // > 0 while invulnerable
    this.knockbackLock = 0; // brief window where input doesn't override knockback vx

    this.health = HEALTH.max;
    this.wasOnGround = false;
    this.startupGrace = 200; // suppress landing puff on the very first frames
    this.dead = false;

    // Edge-trigger bookkeeping for the jump key.
    this.jumpKeyHeld = false;
  }

  // ---------------------------------------------------------------------------
  // Main per-frame update. `input` is a normalized snapshot from the scene:
  //   { left, right, jumpDown, jumpJustPressed, jumpJustReleased, dashJustPressed }
  // dtMs is the frame delta in milliseconds.
  // ---------------------------------------------------------------------------
  update(input, dtMs) {
    if (this.dead) return;
    const dt = dtMs / 1000;

    this.tickTimers(dtMs);
    this.startupGrace = Math.max(0, this.startupGrace - dtMs);

    const onGround = this.body.blocked.down || this.body.touching.down;
    this.handleGroundTransitions(onGround);

    if (this.dashTimer > 0) {
      this.updateDash();
    } else {
      this.handleHorizontal(input, dt, onGround);
      this.handleDashStart(input, onGround);
      this.handleJump(input, onGround);
    }

    this.updateAnimation(onGround);
    this.updateFlash();
  }

  tickTimers(dtMs) {
    this.coyoteTimer = Math.max(0, this.coyoteTimer - dtMs);
    this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dtMs);
    this.dashCooldownTimer = Math.max(0, this.dashCooldownTimer - dtMs);
    this.iframeTimer = Math.max(0, this.iframeTimer - dtMs);
    this.knockbackLock = Math.max(0, this.knockbackLock - dtMs);
    if (this.dashTimer > 0) {
      this.dashTimer = Math.max(0, this.dashTimer - dtMs);
      if (this.dashTimer === 0) this.endDash();
    }
  }

  // Coyote time + landing puff + buffered-jump-on-land + land SFX.
  handleGroundTransitions(onGround) {
    if (onGround) {
      this.coyoteTimer = JUMP.coyoteMs; // refresh grace while grounded
    } else if (this.wasOnGround) {
      // Just left the ground without jumping: coyote window already set above is
      // left to decay (we don't reset here so walking off a ledge keeps the grace).
    }

    // Landing this frame (was airborne, now grounded).
    if (onGround && !this.wasOnGround) {
      if (this.startupGrace === 0) {
        this.scene.events.emit('player-land', this.x, this.body.bottom);
        this.scene.sound.play(KEYS.sfxLand, { volume: VOLUMES.land });
      }
    }
    this.wasOnGround = onGround;
  }

  // Acceleration toward a clamped max run speed; decay toward 0 with no input.
  handleHorizontal(input, dt, onGround) {
    // During the brief knockback lock we don't let input fight the knockback vx.
    const accel = onGround ? MOVE.groundAccel : MOVE.airAccel;
    const decel = onGround ? MOVE.groundDecel : MOVE.airDecel;
    let vx = this.body.velocity.x;

    const wantLeft = input.left && !input.right;
    const wantRight = input.right && !input.left;

    if (this.knockbackLock > 0) {
      // Let knockback ride out; skip input-driven accel this frame.
    } else if (wantLeft) {
      vx -= accel * dt;
      this.facing = -1;
    } else if (wantRight) {
      vx += accel * dt;
      this.facing = 1;
    } else {
      // Decelerate toward zero by `decel`, without overshooting past 0.
      if (vx > 0) vx = Math.max(0, vx - decel * dt);
      else if (vx < 0) vx = Math.min(0, vx + decel * dt);
    }

    // Clamp to max run speed only when the player is actively accelerating; this
    // preserves higher speeds imparted by a dash exit until they decay naturally.
    if (wantLeft || wantRight) {
      vx = Phaser.Math.Clamp(vx, -MOVE.maxRunSpeed, MOVE.maxRunSpeed);
    }

    this.setVelocityX(vx);
  }

  // ----- Jump (variable height + coyote + buffer) ----------------------------
  handleJump(input, onGround) {
    if (input.jumpJustPressed) this.jumpBufferTimer = JUMP.bufferMs;

    const canJump = this.coyoteTimer > 0; // grounded OR within coyote window
    const wantsJump = this.jumpBufferTimer > 0;

    if (wantsJump && canJump) {
      this.doJump();
    }

    // Variable jump height: releasing while still rising fast clamps the rise.
    if (input.jumpJustReleased && this.body.velocity.y < JUMP.cutVelocity) {
      this.setVelocityY(JUMP.cutVelocity);
    }
  }

  doJump() {
    this.setVelocityY(JUMP.velocity);
    this.coyoteTimer = 0; // consume
    this.jumpBufferTimer = 0; // consume buffered press
    this.scene.sound.play(KEYS.sfxJump, { volume: VOLUMES.jump });
    this.scene.events.emit('player-jump', this.x, this.body.bottom);
  }

  // ----- Dash (air-only, gravity-disabled, flat burst) -----------------------
  handleDashStart(input, onGround) {
    if (!input.dashJustPressed) return;
    if (onGround) return; // air-only
    if (this.dashTimer > 0) return; // already dashing
    if (this.dashCooldownTimer > 0) return; // on cooldown

    this.dashTimer = DASH.durationMs;
    this.body.setAllowGravity(false); // flat horizontal burst
    this.setVelocityY(0);
    this.setVelocityX(this.facing * DASH.speed);
    this.scene.sound.play(KEYS.sfxDash, { volume: VOLUMES.dash });
    this.scene.events.emit('player-dash', this);
  }

  updateDash() {
    // Hold the burst velocity constant for the dash duration.
    this.setVelocityX(this.facing * DASH.speed);
    this.setVelocityY(0);
    this.scene.events.emit('player-dash-trail', this);
  }

  endDash() {
    this.body.setAllowGravity(true);
    // Drop to the exit speed in the facing direction; gravity resumes.
    this.setVelocityX(this.facing * DASH.exitSpeed);
    this.dashCooldownTimer = DASH.cooldownMs; // cooldown starts after dash ends
  }

  // ----- Damage / death ------------------------------------------------------
  // Returns true if damage was actually applied (i.e. not in i-frames).
  takeDamage(sourceX) {
    if (this.dead) return false;
    if (this.iframeTimer > 0) return false; // repeated contact during i-frames = no dmg

    this.health -= 1;
    this.iframeTimer = HEALTH.iframesMs;

    // Cancel any active dash.
    if (this.dashTimer > 0) {
      this.dashTimer = 0;
      this.endDash();
    }

    // Knockback away from the damage source.
    const dir = this.x < sourceX ? -1 : 1;
    this.setVelocityX(dir * HEALTH.knockbackX);
    this.setVelocityY(HEALTH.knockbackY);
    this.knockbackLock = 120; // brief window so input doesn't instantly cancel kb

    this.scene.sound.play(KEYS.sfxHit, { volume: VOLUMES.hit });

    if (this.health <= 0) {
      this.health = 0;
      return true; // caller checks isDead() after
    }
    return true;
  }

  isDead() {
    return this.health <= 0;
  }

  // Instant-death (pit / fall-out). Caller drives the scene transition.
  kill() {
    this.dead = true;
    this.health = 0;
    this.setVelocity(0, 0);
    this.body.setAllowGravity(false);
  }

  // ----- Visuals -------------------------------------------------------------
  updateAnimation(onGround) {
    this.setFlipX(this.facing === -1);

    if (this.dashTimer > 0 || !onGround) {
      this.anims.stop();
      this.setFrame(FRAMES.playerJump);
      return;
    }

    if (Math.abs(this.body.velocity.x) > 10) {
      if (this.anims.currentAnim?.key !== 'player-run') this.anims.play('player-run', true);
    } else {
      this.anims.stop();
      this.setFrame(FRAMES.playerIdle);
    }
  }

  // Flash while invulnerable.
  updateFlash() {
    if (this.iframeTimer > 0) {
      // ~10Hz blink.
      this.setAlpha(Math.floor(this.iframeTimer / 80) % 2 === 0 ? 0.35 : 1);
    } else {
      this.setAlpha(1);
    }
  }

  isInvulnerable() {
    return this.iframeTimer > 0;
  }

  isDashing() {
    return this.dashTimer > 0;
  }
}
