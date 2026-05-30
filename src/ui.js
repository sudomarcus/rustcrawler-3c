// =============================================================================
// ui.js — Small helpers for crisp pixel-font text.
//
// "Press Start 2P" is a bitmap-style font; we render at the requested px size and
// disable resolution scaling artifacts by bumping text resolution slightly.
// =============================================================================

export function makeText(scene, x, y, str, sizePx, color = '#ffffff') {
  return scene.add
    .text(x, y, str, {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: `${sizePx}px`,
      color,
    })
    .setResolution(2); // draw at 2x for crispness (DESIGN.md §2)
}
