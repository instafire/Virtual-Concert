// One continuous 32-beat shot. Keys store camera position, stage aim,
// field of view and the amount of horizontal tracking on the active singer.
const path = [
  [0, 2.08, 10.04, 0, 1.52, 2.46, 41, 0],
  [3.46, 1.21, 7.33, 0.12, 1.32, 2.61, 41, 0.65],
  [1.04, 1.28, 5.68, 0, 1.26, 2.78, 36, 1],
  [-0.74, 1.56, 5.12, 0, 1.42, 2.82, 32, 1],
  [-3.62, 1.58, 7.04, -0.19, 1.24, 2.42, 42, 0.47],
  [-4.88, 3.14, 8.66, -0.42, 1.05, 1.58, 43, 0],
  [-0.94, 5.59, 10.65, 0, 0.98, 0.38, 44, 0],
  [2.3, 3.68, 10.61, 0.24, 1.29, 1.16, 42, 0],
]
export function dolly(beat, artistX, battle) {
  const t = (((beat % 32) + 32) % 32) / 4
  const n = Math.floor(t),
    u = t - n
  const a = path[(n + 7) % 8],
    b = path[n],
    c = path[(n + 1) % 8],
    d = path[(n + 2) % 8]
  const frame = b.map(
    (p, i) =>
      p +
      0.5 *
        u *
        (c[i] - a[i] + u * (2 * a[i] - 5 * p + 4 * c[i] - d[i] + u * (3 * (p - c[i]) + d[i] - a[i]))),
  )
  const weight = frame.pop()
  if (battle) {
    frame[2] += weight * 2.47
    frame[6] += weight * 7.5
    frame[4] -= weight * 0.19
  } else {
    frame[0] += artistX * weight * 0.68
    frame[3] += artistX * weight
  }
  return frame
}
