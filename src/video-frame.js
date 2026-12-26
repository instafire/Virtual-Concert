import { Vector3, MathUtils } from 'three'

// Use the full width of the rear cabinet. The lower edge clears the dancers,
// including the back row, so the native player never covers their faces.
export const screenWidth = 11.28
export const screenHeight = (screenWidth * 9) / 16
export const screenBase = 2.17
export const screenTop = screenBase + screenHeight
export const screenZ = -4.39

// Keep the pan, tracking target, elevation and rhythm of each director shot.
// Move tight shots out of the pit so the ensemble and the wall share the frame.
export function wallShot([x, y, z, tx, , tz, fov]) {
  return [
    MathUtils.clamp(x, -4.5, 4.5),
    MathUtils.clamp(2.17 + (y - 1.4) * 0.34, 2.05, 3.28),
    MathUtils.clamp(9.6 + (z - 9.74) * 0.54, 7.6, 11.2),
    tx * 0.55,
    2.58,
    tz * 0.35,
    fov,
  ]
}

const half = screenWidth / 2
const corners = [
  [-half, screenTop, screenZ],
  [half, screenTop, screenZ],
  [-half, screenBase, screenZ],
  [half, screenBase, screenZ],
]
const p = new Vector3()

// Fit the projected corners after camera interpolation, even on a cut or a resize.
// Use one uniform lens scale and an off-axis shift. The same projection is used
// for the 3D scene and the native iframe, with no independent player animation.
export function fitWall(cam, bounds) {
  const { left, right, top, bottom } = bounds
  const w = innerWidth,
    h = innerHeight
  if (cam.view?.enabled) cam.clearViewOffset()
  let x0 = Infinity,
    x1 = -Infinity,
    y0 = Infinity,
    y1 = -Infinity
  function project(x, y, z) {
    p.set(x, y, z).project(cam)
    p.x = ((1 + p.x) * w) / 2
    p.y = ((1 - p.y) * h) / 2
  }
  for (const corner of corners) {
    project(...corner)
    x0 = Math.min(x0, p.x)
    x1 = Math.max(x1, p.x)
    y0 = Math.min(y0, p.y)
    y1 = Math.max(y1, p.y)
  }
  // Leave space for the lead performer's feet between the transport controls.
  project(0, -0.08, 2.96)
  const span = Math.max(y1, p.y) - y0
  const scale = Math.min((right - left) / (x1 - x0), (bottom - top) / span)
  const cx = (x0 + x1) / 2
  const padding = (right - left - (x1 - x0) * scale) / 2
  const shift = MathUtils.clamp((w / 2 - cx) * scale * 0.58, -padding, padding)
  const dx = cx * scale - (left + right) / 2 + shift
  const dy = y0 * scale - top - (bottom - top - span * scale) * 0.46
  cam.setViewOffset(w * scale, h * scale, dx, dy, w, h)
}
