// =============================================================================
// ThresholdScene — the single playable level. (DESIGN.md §4, §6–§11)
//
// Responsibilities:
//  - Build the tilemap (Ground layer, solid-by-exclusion).
//  - Parse every object layer into entities/triggers (see parseObjectLayers).
//  - Wire collisions & overlaps (terrain, one-way platforms, hazards, pickups).
//  - Drive the camera (smooth follow, deadzone, look-ahead, shake, fade).
//  - Own particle emitters for run dust / jump / dash / pickup game-feel.
//  - Track score / key / win / death and transition to the right scene.
// =============================================================================

import {
  KEYS, FRAMES, SCENES, TILE, POINTS, CAMERA, MOVE, FALLOUT_MARGIN, FLYER, CRAWLER,
} from '../config.js';
import { Player } from '../entities/Player.js';
import { Crawler } from '../entities/Crawler.js';
import { Flyer } from '../entities/Flyer.js';
import { MovingPlatform } from '../entities/MovingPlatform.js';
import { HUD } from '../hud.js';
import { createParallax } from '../background.js';

export class ThresholdScene extends Phaser.Scene {
  constructor() {
    super(SCENES.game);
  }

  create() {
    this.score = 0;
    this.hasKey = false;
    this.levelComplete = false;
    this.gameOver = false;

    this.buildMap();
    this.createGroups();
    this.parseObjectLayers();
    this.createParticles();
    this.setupInput();
    this.setupCollisions();
    this.setupCamera();

    this.hud = new HUD(this);
    this.hud.setHealth(this.player.health);
    this.hud.setScore(0);

    this.parallax = createParallax(this, this.worldW, this.worldH);

    this.bindGameFeelEvents();

    // Fade in on entry.
    this.cameras.main.fadeIn(300, 0, 0, 0);
  }

  // ---------------------------------------------------------------------------
  // Map / world
  // ---------------------------------------------------------------------------
  buildMap() {
    this.map = this.make.tilemap({ key: KEYS.map });
    // Tileset name "tiles" matches the Tiled JSON; image is the packed sheet.
    const tileset = this.map.addTilesetImage('tiles', KEYS.tilesImage);
    this.groundLayer = this.map.createLayer('Ground', tileset, 0, 0);

    // Every non-empty tile in Ground is solid (DESIGN.md §15).
    this.groundLayer.setCollisionByExclusion([-1]);

    this.worldW = this.map.widthInPixels; // 2400
    this.worldH = this.map.heightInPixels; // 480
    this.physics.world.setBounds(0, 0, this.worldW, this.worldH);
    this.cameras.main.setBounds(0, 0, this.worldW, this.worldH);
  }

  createGroups() {
    this.coins = this.physics.add.group({ allowGravity: false, immovable: true });
    this.gems = this.physics.add.group({ allowGravity: false, immovable: true });
    this.spikes = this.physics.add.staticGroup();
    this.pits = this.physics.add.staticGroup();
    this.crawlers = this.add.group();
    this.flyers = this.add.group();
    this.platforms = this.add.group();
    this.doors = this.physics.add.group({ allowGravity: false, immovable: true });
  }

  // ---------------------------------------------------------------------------
  // Object-layer parsing. Tiled gives gid-based objects their BOTTOM-LEFT corner;
  // rectangle objects (Spikes/Pits) give TOP-LEFT + width/height. We convert both
  // to a sprite center per DESIGN.md §15 "How positions are interpreted".
  // ---------------------------------------------------------------------------
  parseObjectLayers() {
    this.parseSpawn();
    this.parseSimplePickups('Coins', this.coins, FRAMES.coin, 'coin');
    this.parseSimplePickups('Gems', this.gems, FRAMES.gem, 'gem');
    this.parseSpikes();
    this.parsePits();
    this.parseEnemies();
    this.parseFlyers();
    this.parsePlatforms();
    this.parseKey();
    this.parseDoor();
  }

  // Convert a gid/tile object (bottom-left anchor) to its sprite center.
  tileObjCenter(obj) {
    const w = obj.width || TILE;
    const h = obj.height || TILE;
    return { x: obj.x + w / 2, y: obj.y - h / 2 };
  }

  // Convert a rectangle object (top-left anchor) to its center + size.
  rectObjCenter(obj) {
    const w = obj.width || TILE;
    const h = obj.height || TILE;
    return { x: obj.x + w / 2, y: obj.y + h / 2, w, h };
  }

  getLayer(name) {
    return this.map.getObjectLayer(name)?.objects ?? [];
  }

  // Read a custom property by name from a Tiled object.
  prop(obj, name, fallback) {
    const p = obj.properties?.find((pp) => pp.name === name);
    return p ? p.value : fallback;
  }

  parseSpawn() {
    const obj = this.getLayer('Spawn')[0];
    const c = obj ? this.tileObjCenter(obj) : { x: 56, y: 392 };
    this.player = new Player(this, c.x, c.y);
    this.player.setDepth(5);
  }

  parseSimplePickups(layerName, group, frame, kind) {
    for (const obj of this.getLayer(layerName)) {
      const c = this.tileObjCenter(obj);
      const spr = group.create(c.x, c.y, KEYS.sprites, frame);
      spr.kind = kind;
      spr.body.setSize(12, 12);
    }
  }

  // Spikes: subdivide the rectangle into per-16px columns; each spike gets a tight
  // static body (~12x8) sat low in the tile so only the tips hurt. (DESIGN.md §8)
  parseSpikes() {
    for (const obj of this.getLayer('Spikes')) {
      const r = this.rectObjCenter(obj);
      const cols = Math.max(1, Math.round(r.w / TILE));
      const leftEdge = obj.x;
      const topEdge = obj.y;
      for (let i = 0; i < cols; i++) {
        const cx = leftEdge + i * TILE + TILE / 2;
        const cy = topEdge + TILE / 2;
        const spike = this.spikes.create(cx, cy, KEYS.sprites, FRAMES.spike);
        // Tight body ~12x8 offset (2,6) => only the tips at the bottom of the tile.
        spike.body.setSize(12, 8);
        spike.body.setOffset(2, 6);
      }
    }
  }

  // Pits: invisible static rectangular death zones sized to the Tiled rectangle.
  parsePits() {
    for (const obj of this.getLayer('Pits')) {
      const r = this.rectObjCenter(obj);
      // A zone with a static body; invisible.
      const zone = this.add.zone(r.x, r.y, r.w, r.h);
      this.physics.add.existing(zone, true); // static body
      zone.body.setSize(r.w, r.h);
      this.pits.add(zone);
    }
  }

  parseEnemies() {
    for (const obj of this.getLayer('Enemies')) {
      const c = this.tileObjCenter(obj);
      const patrol = this.prop(obj, 'patrolDist', CRAWLER.defaultPatrol);
      const e = new Crawler(this, c.x, c.y, patrol);
      e.setDepth(4);
      this.crawlers.add(e);
    }
  }

  parseFlyers() {
    for (const obj of this.getLayer('FlyingEnemies')) {
      const c = this.tileObjCenter(obj);
      const patrol = this.prop(obj, 'patrolDist', FLYER.defaultPatrol);
      const f = new Flyer(this, c.x, c.y, patrol);
      f.setDepth(4);
      this.flyers.add(f);
    }
  }

  parsePlatforms() {
    for (const obj of this.getLayer('MovingPlatforms')) {
      // Rectangle-style object: top-left + width. Center it.
      const w = obj.width || TILE;
      const cx = obj.x + w / 2;
      const cy = obj.y + (obj.height || TILE) / 2;
      const dx = this.prop(obj, 'dx', 0);
      const dy = this.prop(obj, 'dy', 0);
      const duration = this.prop(obj, 'duration', 2400);
      const p = new MovingPlatform(this, cx, cy, w, dx, dy, duration);
      this.platforms.add(p);
    }
  }

  parseKey() {
    const obj = this.getLayer('Key')[0];
    if (!obj) return;
    const c = this.tileObjCenter(obj);
    this.key = this.physics.add.sprite(c.x, c.y, KEYS.sprites, FRAMES.key);
    this.key.body.setAllowGravity(false);
    this.key.body.setImmovable(true);
    this.key.setDepth(4);
    // Gentle bob (DESIGN.md §7).
    this.tweens.add({
      targets: this.key,
      y: c.y - 4,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  parseDoor() {
    const obj = this.getLayer('Door')[0];
    if (!obj) return;
    const c = this.tileObjCenter(obj);
    this.door = this.doors.create(c.x, c.y, KEYS.sprites, FRAMES.doorLocked);
    this.door.setDepth(3);
  }

  // ---------------------------------------------------------------------------
  // Particles (run dust, jump puff, dash trail, pickup sparkle). DESIGN.md §14.
  // ---------------------------------------------------------------------------
  createParticles() {
    // Run dust: emitted manually while running on ground.
    this.dustEmitter = this.add.particles(0, 0, KEYS.texParticle, {
      lifespan: 350,
      speed: { min: 10, max: 40 },
      angle: { min: 200, max: 340 },
      scale: { start: 1, end: 0 },
      alpha: { start: 0.8, end: 0 },
      quantity: 1,
      frequency: -1, // explode-only; we call emitParticleAt manually
    });
    this.dustEmitter.setDepth(4);

    this.puffEmitter = this.add.particles(0, 0, KEYS.texParticle, {
      lifespan: 380,
      speed: { min: 30, max: 90 },
      scale: { start: 1.2, end: 0 },
      alpha: { start: 0.9, end: 0 },
      emitting: false,
    });
    this.puffEmitter.setDepth(4);

    this.dashEmitter = this.add.particles(0, 0, KEYS.texParticleGray, {
      lifespan: 260,
      speed: { min: 0, max: 30 },
      scale: { start: 1.4, end: 0 },
      alpha: { start: 0.8, end: 0 },
      emitting: false,
    });
    this.dashEmitter.setDepth(4);

    this.sparkleEmitter = this.add.particles(0, 0, KEYS.texParticle, {
      lifespan: 450,
      speed: { min: 30, max: 110 },
      scale: { start: 1.3, end: 0 },
      alpha: { start: 1, end: 0 },
      emitting: false,
    });
    this.sparkleEmitter.setDepth(6);
  }

  bindGameFeelEvents() {
    this.events.on('player-jump', (x, y) => this.puffEmitter.emitParticleAt(x, y, 8));
    this.events.on('player-land', (x, y) => this.puffEmitter.emitParticleAt(x, y, 8));
    this.events.on('player-dash', (p) => this.dashEmitter.emitParticleAt(p.x, p.y, 10));
    this.events.on('player-dash-trail', (p) => this.dashEmitter.emitParticleAt(p.x, p.y, 1));
  }

  // ---------------------------------------------------------------------------
  // Input
  // ---------------------------------------------------------------------------
  setupInput() {
    const kb = this.input.keyboard;
    this.keys = {
      left: kb.addKey('LEFT'),
      a: kb.addKey('A'),
      right: kb.addKey('RIGHT'),
      d: kb.addKey('D'),
      space: kb.addKey('SPACE'),
      w: kb.addKey('W'),
      up: kb.addKey('UP'),
      shift: kb.addKey('SHIFT'),
      x: kb.addKey('X'),
    };
  }

  // Build a normalized input snapshot for the Player. Jump/dash use JustDown/Up
  // so edge detection is reliable even across multiple bound keys.
  readInput() {
    const k = this.keys;
    const jumpJustPressed =
      Phaser.Input.Keyboard.JustDown(k.space) ||
      Phaser.Input.Keyboard.JustDown(k.w) ||
      Phaser.Input.Keyboard.JustDown(k.up);
    const jumpJustReleased =
      Phaser.Input.Keyboard.JustUp(k.space) ||
      Phaser.Input.Keyboard.JustUp(k.w) ||
      Phaser.Input.Keyboard.JustUp(k.up);
    const dashJustPressed =
      Phaser.Input.Keyboard.JustDown(k.shift) || Phaser.Input.Keyboard.JustDown(k.x);

    return {
      left: k.left.isDown || k.a.isDown,
      right: k.right.isDown || k.d.isDown,
      jumpDown: k.space.isDown || k.w.isDown || k.up.isDown,
      jumpJustPressed,
      jumpJustReleased,
      dashJustPressed,
    };
  }

  // ---------------------------------------------------------------------------
  // Collisions & overlaps
  // ---------------------------------------------------------------------------
  setupCollisions() {
    // Terrain.
    this.physics.add.collider(this.player, this.groundLayer);
    this.physics.add.collider(this.crawlers, this.groundLayer);

    // One-way moving platforms: player + crawlers land on top only.
    this.platforms.getChildren().forEach((plat) => {
      this.physics.add.collider(this.player, plat, this.onPlatformLand, this.processOneWay, this);
      this.physics.add.collider(this.crawlers, plat, this.onPlatformLand, this.processOneWay, this);
    });

    // Pickups (overlap triggers; player passes through).
    this.physics.add.overlap(this.player, this.coins, this.collectCoin, null, this);
    this.physics.add.overlap(this.player, this.gems, this.collectGem, null, this);
    if (this.key) this.physics.add.overlap(this.player, this.key, this.collectKey, null, this);
    this.physics.add.overlap(this.player, this.doors, this.touchDoor, null, this);

    // Hazards.
    this.physics.add.overlap(this.player, this.spikes, this.hitSpike, null, this);
    this.physics.add.overlap(this.player, this.pits, this.hitPit, null, this);
    this.physics.add.overlap(this.player, this.crawlers, this.hitEnemy, null, this);
    this.physics.add.overlap(this.player, this.flyers, this.hitEnemy, null, this);
  }

  // processCallback for one-way platforms: only allow the collision to resolve
  // when the rider is moving downward and is above the platform top (landing on
  // top). Rejecting otherwise lets the player pass up through and from the sides.
  processOneWay(rider, plat) {
    const rb = rider.body;
    const pb = plat.body;
    const fallingOrResting = rb.velocity.y >= 0;
    // Rider's previous bottom must have been at/above the platform top to count
    // as landing on top (use deltaY to approximate previous position).
    const prevBottom = rb.bottom - rb.deltaY();
    const onTop = prevBottom <= pb.top + 2;
    return fallingOrResting && onTop;
  }

  // collideCallback: register the rider so the platform carries it next frame.
  onPlatformLand(rider, plat) {
    if (rider === this.player) plat.addRider(this.player);
    else plat.addRider(rider);
  }

  // ---------------------------------------------------------------------------
  // Pickup handlers
  // ---------------------------------------------------------------------------
  collectCoin(player, coin) {
    this.score += POINTS.coin;
    this.finishPickup(coin);
  }

  collectGem(player, gem) {
    this.score += POINTS.gem;
    this.finishPickup(gem);
  }

  finishPickup(obj) {
    this.hud.setScore(this.score);
    this.sparkleEmitter.emitParticleAt(obj.x, obj.y, 10);
    this.sound.play(KEYS.sfxPickup, { volume: 0.5 });
    obj.destroy();
  }

  collectKey(player, key) {
    if (this.hasKey) return;
    this.hasKey = true;
    this.hud.showKey();
    this.sparkleEmitter.emitParticleAt(key.x, key.y, 10);
    this.sound.play(KEYS.sfxPickup, { volume: 0.5 });
    key.destroy();
    // Open all doors (art switches to the open frame).
    this.doors.getChildren().forEach((d) => d.setFrame(FRAMES.doorOpen));
  }

  touchDoor(player, door) {
    if (!this.hasKey || this.levelComplete) return; // door does nothing without key
    this.winLevel();
  }

  // ---------------------------------------------------------------------------
  // Hazard handlers
  // ---------------------------------------------------------------------------
  hitSpike(player, spike) {
    this.applyDamage(spike.x);
  }

  hitEnemy(player, enemy) {
    this.applyDamage(enemy.x);
  }

  applyDamage(sourceX) {
    if (this.player.isInvulnerable() || this.player.dead) return;
    const applied = this.player.takeDamage(sourceX);
    if (!applied) return;

    this.hud.setHealth(this.player.health);
    this.cameras.main.shake(CAMERA.shakeHitMs, CAMERA.shakeHitIntensity);

    if (this.player.isDead()) this.die();
  }

  hitPit() {
    this.die(); // instant death
  }

  // ---------------------------------------------------------------------------
  // Win / lose transitions
  // ---------------------------------------------------------------------------
  die() {
    if (this.gameOver || this.levelComplete) return;
    this.gameOver = true;
    this.player.kill();
    this.cameras.main.shake(CAMERA.shakeDeathMs, CAMERA.shakeDeathIntensity);
    this.cameras.main.fadeOut(CAMERA.fadeDeathMs, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start(SCENES.gameOver, { score: this.score });
    });
  }

  winLevel() {
    if (this.gameOver || this.levelComplete) return;
    this.levelComplete = true;
    this.cameras.main.fadeOut(CAMERA.fadeWinMs, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start(SCENES.win, { score: this.score });
    });
  }

  // ---------------------------------------------------------------------------
  // Camera (DESIGN.md §6)
  // ---------------------------------------------------------------------------
  setupCamera() {
    const cam = this.cameras.main;
    cam.startFollow(this.player, true, CAMERA.lerp, CAMERA.lerp);
    cam.setDeadzone(CAMERA.deadzoneW, CAMERA.deadzoneH);
    cam.setRoundPixels(true);
  }

  updateCameraLookAhead() {
    // Offset the follow target horizontally in the travel direction, scaled by
    // current speed up to lookAheadMax.
    const cam = this.cameras.main;
    const speedRatio = Phaser.Math.Clamp(this.player.body.velocity.x / MOVE.maxRunSpeed, -1, 1);
    cam.followOffset.x = -speedRatio * CAMERA.lookAheadMax;
  }

  // ---------------------------------------------------------------------------
  // Main loop
  // ---------------------------------------------------------------------------
  update(time, delta) {
    if (this.gameOver || this.levelComplete) {
      // Still scroll parallax during fade for polish.
      if (this.parallax) this.parallax.update(this.cameras.main);
      return;
    }

    const input = this.readInput();
    this.player.update(input, delta);

    this.crawlers.getChildren().forEach((c) => c.update());
    this.flyers.getChildren().forEach((f) => f.update());
    this.platforms.getChildren().forEach((p) => p.update(delta));

    this.emitRunDust(input);
    this.updateCameraLookAhead();
    if (this.parallax) this.parallax.update(this.cameras.main);

    this.checkFallOut();
  }

  emitRunDust(input) {
    const onGround = this.player.body.blocked.down || this.player.body.touching.down;
    const moving = Math.abs(this.player.body.velocity.x) > 40;
    // Not while dashing (DESIGN.md §14).
    if (onGround && moving && !this.player.isDashing()) {
      this.dustEmitter.emitParticleAt(
        this.player.x - this.player.facing * 4,
        this.player.body.bottom - 1,
        1,
      );
    }
  }

  // Fall-out: more than ~32px below world bounds => instant death. (DESIGN.md §8)
  checkFallOut() {
    if (this.player.y > this.worldH + FALLOUT_MARGIN) {
      this.die();
    }
  }
}
