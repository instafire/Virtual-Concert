// MC Knox crosses two fixed stage marks. Each sole rests on a world-space
// footprint while the other leg swings, even if the crossing reverses or pauses.
export const backMark = 1.015, frontMark = 2.93
const steps = 6, span = (frontMark - backMark) / steps
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const ease = (t) => t * t * (3 - 2 * t)
export function mcStep(out, z, side) {
  const n = clamp((z - backMark) / span, 0, steps)
  const slot = Math.min(steps - 1, Math.floor(n)), u = n - slot
  const swing = (slot % 2 === 0) === (side < 0)
  const rest = (slot) => slot <= 0 ? 0 : slot >= steps - 1 ? steps : slot + .5
  const weight = swing ? Math.sin(Math.PI * u) ** 2 : 0
  const from = rest(slot - 1), to = rest(slot + 1)
  const planted = rest(slot)
  const step = swing ? from + (to - from) * ease(u) : planted
  out.z = backMark + span * step
  out.lift = .118 * weight
  out.pitch = swing ? .31 * Math.sin(2 * Math.PI * u) * weight : 0
  out.weight = weight
  return out
}
