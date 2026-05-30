# Rustcrawler: Threshold — Re-implementation (Game 3c)

A single-level 2D action platformer built in [Phaser 3](https://phaser.io/) (v3.80) with
plain JavaScript ES modules. This is an AI-assisted **re-implementation** produced for
Game 3(c): a design document (`DESIGN.md`) was reverse-engineered from the original
Game 3(b), and the game was then re-built from that design in a clean project.

## Play

Find the **key**, reach the **door**, and escape the cave — grab coins and gems for score,
and avoid spikes, pits, and the cave's crawlers and flyers.

### Controls
| Action | Keys |
|---|---|
| Move | Arrow Keys / A D |
| Jump | Space / W / Up (variable height — hold for higher) |
| Dash | Shift / X (mid-air only, on a cooldown) |
| Retry / Continue | R or Space |
| Back to title | Esc |

## Run it

Open `index.html` with the **Live Server** extension in VS Code (right-click → *Open with
Live Server*). No build step, bundler, or `npm install` is required — Phaser is loaded from a
CDN and the game uses native ES modules.

## Project structure

```
index.html            Entry point (loads src/main.js as a module)
DESIGN.md             The design document this game was implemented from
assets/
  maps/threshold.json Tiled level (Ground tile layer + object layers)
  tiles/*.png         16x16 monochrome tilesheets
  audio/*.ogg         jump / dash / pickup / hit / land SFX
src/
  config.js           Authoritative tuning constants + frame-index table
  main.js             Phaser.Game config + scene registration
  textures.js         Runtime particle + parallax cave textures
  background.js        Two-depth parallax scrolling
  ui.js / hud.js      Text helper + screen-fixed HUD
  scenes/             Boot, Title, Threshold (gameplay), GameOver, Win
  entities/           Player, Crawler, Flyer, MovingPlatform
```

Tilesheet art is the Kenney-style "monochrome" pack.
