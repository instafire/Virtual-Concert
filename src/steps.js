import { crewSteps, firstCrew, phrase } from './crew.js'
import { genres, libraries, exchanges, perform, extras } from './genres.js'
import { Vector3 } from 'three'
const { PI, sin, cos, abs, min, max, tanh } = Math,
  TAU = 2 * PI
const V = (x, y, z) => new Vector3(x, y, z)
export const clamp = (x) => min(1, max(0, x))
export function smooth(x) {
  x = clamp(x)
  return x * x * (3 - 2 * x)
}
export const mod = (x, n) => ((x % n) + n) % n
export const styles = [...genres, 'Originals', 'Crew']
export const steps = [
  'Two-step',
  'Running man',
  'Reebok',
  'Chest pop',
  'Crew wave',
  'Kick & rock',
  'Cabbage patch',
  'Body roll',
  'Shoulder bounce',
  'Pendulum',
  'Skate',
  'Scoop',
  'Heel & toe',
  'V-step',
  'Charleston',
  'Salsa tap',
  'Cross shuffle',
  'Heel dig',
  'Box tut',
  'Tick-tock',
  'Arm wave',
  'Point & lock',
  'Robot',
  'Shadowbox',
  'Cross toprock',
  'Switch step',
  'Kick-ball-change',
  'Back pedal',
  'T-step',
  'Side glide',
  'Drop freeze',
  'Jumping jack',
  'Knee drive',
  'Low sweep',
  'Stomp',
  'Spin out',
  ...libraries.flat(),
  ...exchanges,
  ...crewSteps,
]
export const dances = ['Freestyle', ...steps, 'My routine']
export const routineID = steps.length + 1
export const formations = [
  'Chevron',
  'Double line',
  'Fan',
  'Front line',
  'Reverse V',
  'Three rows',
  'Arc',
  'Wide wings',
  'Cypher',
  'Auto spacing',
]
export const layouts = [
  [
    [4.42, -1.12],
    [2.96, -0.48],
    [1.66, 0.35],
  ],
  [
    [4.57, -1.54],
    [2.87, 0.48],
    [1.49, -1.46],
  ],
  [
    [4.41, 0.53],
    [3.06, -1.32],
    [1.51, -0.25],
  ],
  [
    [4.36, 0.57],
    [2.68, 0.57],
    [0.97, 0.57],
  ],
  [
    [4.48, 0.68],
    [2.97, -0.28],
    [1.57, -1.2],
  ],
  [
    [3.91, 1.46],
    [2.46, -1.59],
    [0.93, -0.02],
  ],
  [
    [4.25, -1.55],
    [2.86, 0.07],
    [1.22, 0.92],
  ],
  [
    [4.36, 0.81],
    [3.69, -1.45],
    [2.02, 0.57],
  ],
  [
    [4.62, -0.84],
    [2.55, 0.46],
    [1.06, -1.29],
  ],
]
// Interpolate between floor marks. A step only leaves the floor when the next mark changes.
function marks(beat, path, lift) {
  const n = mod(beat, path.length),
    i = Math.floor(n),
    u = n - i
  const [x, z] = path[i],
    [a, b] = path[(i + 1) % path.length]
  const f = smooth((u - 0.06) / 0.86)
  return [x + (a - x) * f, a === x && b === z ? 0 : lift * sin(PI * u) ** 2, z + (b - z) * f]
}
export function move(k, t, s, f = 1) {
  if (k >= firstCrew) return phrase(k, t, s, f)
  if (k >= 36) return perform(k, t, s, f)
  t = mod(t, 16)
  const a = t * PI,
    b = a * 2,
    l = sin(a),
    r = cos(a),
    pulse = 0.5 + 0.5 * cos(b),
    phase = (t + (s < 0 ? 1 : 0)) % 2
  const lift = max(0, s * l),
    hit = Math.pow(pulse, 5),
    side = s * f
  let hip = 0.116 * l,
    bend = 0.076 * pulse,
    twist = 0.31 * r,
    tilt = 0.15 * l,
    lean = 0.11 + 0.115 * pulse
  let x = 0.277 * s,
    y = 0.003,
    z = 0.05 * r * s,
    yaw = 0.16 * s,
    pitch = 0
  let arm = V(s * 0.47, 1.32 + 0.15 * r * s, 0.37)
  let turn = 0,
    jump = 0,
    elbow = 0,
    nod = 0
  const swing = sin(a * 0.5),
    drift = cos(a * 0.5),
    u = t % 1,
    step = t % 4,
    sideBeat = mod(t + (s < 0 ? 1 : 0), 2)
  const alt = max(0, r * s),
    kick = max(0, -s * l),
    bounce = sin(PI * u),
    up = bounce ** 2
  switch (k) {
    case 0: {
      // Each supporting foot stays planted until the trailing foot closes the gap.
      const swing = -cos((t + 0.14) * PI * 0.5)
      const count = Math.floor(t % 4),
        part = t % 1
      const marks =
        s > 0 ? [-0.078, 0.383, 0.383, 0.383, -0.078] : [-0.383, -0.383, 0.078, -0.383, -0.383]
      const from = marks[count],
        to = marks[count + 1],
        travelling = from !== to
      x = from + (to - from) * smooth((part - 0.08) / 0.82)
      y = travelling ? 0.104 * sin(PI * part) ** 2 : 0
      z = 0.061 * s + 0.045 * (y / 0.104)
      yaw = s * (0.153 + 0.45 * y)
      hip = 0.202 * swing
      bend = 0.064 * pulse + 0.025
      twist = 0.36 * swing
      tilt = 0.18 * swing
      lean += 0.055
      const high = side === 1
      arm.set(
        s * (high ? 0.48 + 0.16 * r : 0.35 + 0.14 * l),
        high ? 1.54 + 0.25 * r : 1.055 + 0.18 * l,
        0.305 + 0.147 * s * l,
      )
      break
    }
    case 1: {
      // Lift on the off-beat, then slide the weight-bearing foot back.
      z = phase < 1 ? 0.31 - 0.59 * phase : -0.28 + 0.59 * smooth(phase - 1)
      y = phase > 1 ? 0.292 * sin((phase - 1) * PI) : 0
      pitch = 0.46 * max(0, -s * l)
      x = 0.152 * s
      hip = 0.054 * l
      twist = 0.5 * r
      tilt = 0.092 * l
      lean = 0.195
      arm.set(s * 0.254, 1.276 - 0.337 * s * r, 0.102 - 0.4 * s * r)
      break
    }
    case 2: {
      const q = t % 8 < 4 ? 1 : -1,
        rock = cos(PI * t),
        turn = smooth(((t % 4) - 2.76) / 0.99)
      const pivot = q * (1 - 2 * turn),
        shimmy = smooth(((t % 4) - 1.875) * 3) * (1 - smooth(((t % 4) - 3.56) * 2.3))
      const drive = (1 - shimmy) * rock + shimmy * sin(b)
      z = 0.254 * s * pivot - 0.038
      x = 0.183 * s
      y = 0.19 * max(0, -pivot * drive * s)
      pitch = (0.683 * y) / 0.19
      hip = 0.108 * drive * pivot
      twist = -0.705 * pivot + 0.225 * drive
      lean = 0.142 + 0.25 * drive
      yaw = -0.356 * pivot + 0.159 * s
      tilt = 0.174 * shimmy * sin(2 * b) + 0.077 * l
      arm.set(s * 0.336, 1.27 + 0.266 * s * pivot * drive, 0.135 + 0.332 * s * pivot * drive)
      break
    }
    case 3: {
      x = 0.334 * s
      y = 0.055 * lift
      hip = 0.061 * l
      bend = 0.104 + 0.036 * pulse
      twist = 0.21 * Math.tanh(5 * l)
      lean = 0.32 - 0.43 * hit
      tilt = 0.13 * r
      const lock = Math.tanh(5 * r) * side
      arm.set(s * (0.406 + 0.282 * lock), 1.22 + 0.202 * lock + 0.116 * hit, 0.314 - 0.187 * lock)
      break
    }
    case 4: {
      hip = 0.16 * sin(0.5 * a)
      y = 0.085 * lift
      x = 0.291 * s
      twist = 0.22 * sin(0.5 * a)
      tilt = 0.22 * sin(0.5 * a)
      lean = 0.094
      const p = cos(a * 0.5 + side * 0.84),
        q = sin(a * 0.5 + side * 0.84)
      arm.set(s * (0.46 + 0.267 * q), 1.446 + 0.503 * p, 0.21 + 0.09 * r)
      break
    }
    case 5: {
      x = 0.204 * s
      const k = max(0, cos(a) * s)
      y = 0.259 * k
      z = 0.56 * k - 0.16
      pitch = -0.562 * k
      hip = -0.14 * r
      lean = -0.11 + 0.24 * l
      tilt = -0.146 * r
      twist = 0.43 * r
      arm.set(s * (0.414 + 0.198 * l), 1.295 - 0.215 * s * r, 0.21 + 0.243 * r * s)
      break
    }

    case 6: {
      // circling forearms with alternate heel lifts
      x = 0.238 * s
      z = 0.012
      pitch = 0.49 * lift
      y = 0.047 * lift
      hip = -0.135 * l
      lean = 0.178 - 0.125 * r
      bend = 0.06 + 0.056 * pulse
      twist = -0.37 * l
      tilt = 0.08 * r
      arm.set(0.105 * s + 0.325 * l, 1.271 + 0.066 * pulse + 0.043 * r, 0.411 + 0.196 * r)
      elbow = 0.28
      break
    }
    case 7: {
      // chest, ribs and pelvis move out of phase
      x = 0.236 * s
      z = 0.19 * s
      hip = 0.06 * swing
      bend = 0.072 + 0.149 * (0.5 + 0.5 * sin(a - 1.17))
      lean = 0.107 + 0.446 * sin(a)
      tilt = 0.176 * drift
      twist = 0.22 * swing
      nod = 0.285 * cos(a + 0.109)
      arm.set(s * (0.287 + 0.087 * cos(a - 0.7)), 1.2 + 0.278 * cos(a - 0.67) - bend, 0.258 + 0.114 * l)
      break
    }
    case 8: {
      x = s * 0.25
      z = 0
      y = 0.112 * alt
      pitch = 0.31 * alt
      const shoulder = tanh(3.3 * l)
      bend = 0.051 + 0.062 * hit
      tilt = 0.218 * shoulder
      twist = 0.34 * r
      lean = 0.148 - 0.09 * hit
      hip = -0.088 * r
      nod = -0.13 * sin(b)
      arm.set(
        s * (0.357 + 0.138 * cos(b)),
        1.291 + 0.208 * shoulder * s + 0.124 * sin(b),
        0.162 + 0.163 * alt,
      )
      elbow = 0.9
      break
    }
    case 9: {
      const swipe = tanh(1.8 * swing)
      x = s * (0.225 + 0.199 * kick)
      y = 0.124 * kick
      z = -0.06 * kick
      hip = 0.166 * swipe
      tilt = -0.404 * swipe
      twist = 0.246 * drift
      bend = 0.055 + 0.103 * drift ** 4
      lean = 0.084 + 0.165 * drift ** 2
      arm.set(0.199 * s + 0.414 * swipe, 1.337 + 0.39 * swipe * s + 0.092 * r, 0.269 + 0.058 * l)
      break
    }
    case 10: {
      const glide = tanh(1.65 * l)
      x = s * (0.277 + 0.101 * kick)
      z = 0.097 - 0.464 * kick
      y = 0.213 * kick
      pitch = 0.93 * kick
      hip = 0.193 * glide
      twist = -0.536 * glide
      tilt = 0.263 * glide
      lean = 0.36 + 0.125 * pulse
      bend = 0.137 - 0.091 * up
      arm.set(s * (0.318 + 0.163 * kick), 1.052 + 0.288 * kick, 0.119 - 0.434 * s * glide)
      break
    }
    case 11: {
      const scoop = cos(a - 0.33)
      x = 0.327 * s
      y = 0.068 * lift
      z = 0.085 * s
      lean = 0.247 - 0.296 * r
      bend = 0.176 - 0.128 * r
      tilt = -0.22 * swing
      twist = 0.303 * drift
      hip = 0.117 * swing
      arm.set(s * (0.28 + 0.126 * l), 1.199 + 0.602 * scoop, 0.312 + 0.215 * l)
      elbow = 0.53
      nod = 0.13 * l
      break
    }
    case 12: {
      // Heel and toe act as alternating pivots.
      const swivel = tanh(2.2 * r) * s
      yaw = 0.148 * s + 0.665 * tanh(2.3 * l)
      pitch = 0.27 * swivel
      y = 0.017 * max(0, -swivel)
      x = 0.213 * s - 0.143 * l * swivel
      z = 0.049 * swivel
      hip = 0.116 * l
      lean = 0.117
      twist = 0.209 * r
      tilt = -0.186 * l
      bend = 0.098 + 0.041 * sin(b)
      arm.set(s * 0.35 - 0.185 * l, 1.222 + 0.173 * s * r, 0.394 - 0.165 * pulse)
      break
    }
    case 13: {
      ;[x, y, z] = marks(
        t + (s < 0 ? 3 : 0),
        [
          [0.114 * s, -0.163],
          [0.381 * s, 0.205],
          [0.381 * s, 0.205],
          [0.114 * s, -0.163],
        ],
        0.155,
      )
      yaw = 0.074 * s + max(0, z) * s * 1.37
      hip = -0.13 * l
      twist = -0.267 * l
      lean = 0.166 + 0.111 * drift
      bend = 0.047 + 0.07 * pulse
      arm.set(s * (0.292 + 0.321 * swing), 1.272 + 0.182 * swing + 0.212 * lift, 0.326 - 0.116 * swing)
      break
    }
    case 14: {
      const drive = sin(a * 0.5) * s
      x = 0.137 * s + 0.062 * sin(b)
      z = 0.439 * drive
      y = 0.249 * max(0, drive) ** 3
      pitch = -0.58 * max(0, drive)
      yaw = 0.183 * s + 0.386 * sin(b)
      lean = 0.171 + 0.121 * drift
      hip = 0.076 * drift
      twist = 0.526 * swing
      tilt = 0.128 * drift
      arm.set(s * 0.329, 1.114 + 0.173 * drive, 0.132 - 0.423 * drive)
      break
    }
    case 15: {
      ;[x, y, z] = marks(
        t * 1.5 + (s > 0 ? 0 : 3),
        [
          [0.172 * s, 0],
          [0.119 * s, 0.286 * s],
          [0.119 * s, 0.286 * s],
          [0.172 * s, 0],
          [0.172 * s, 0],
          [0.172 * s, 0],
        ],
        0.098,
      )
      const clave = sin(a * 1.5)
      hip = 0.147 * clave
      lean = 0.056
      twist = 0.493 * sin(a * 0.5 - 0.45)
      tilt = 0.133 * clave
      bend = 0.072 + 0.049 * cos(3 * a)
      arm.set(
        s * 0.424 + 0.103 * swing,
        1.29 + 0.138 * s * clave + 0.083 * drift,
        0.267 + 0.23 * s * drift,
      )
      break
    }
    case 16: {
      ;[x, y, z] = marks(
        t * 2 + (s < 0 ? 4 : 0),
        [
          [0.27 * s, 0],
          [0.091 * s, 0.206],
          [-0.071 * s, 0.241],
          [0.137 * s, 0.136],
          [0.27 * s, 0],
          [0.27 * s, 0],
          [0.27 * s, 0],
          [0.27 * s, 0],
        ],
        0.093,
      )
      hip = 0.136 * drift
      twist = 0.538 * swing
      tilt = -0.102 * swing
      bend = 0.087 + 0.057 * cos(2 * b)
      yaw = 0.227 * s - 0.414 * swing
      arm.set(s * (0.274 + 0.237 * r), 1.317 + 0.188 * s * l, 0.357 - 0.087 * r)
      break
    }
    case 17: {
      const heel = alt ** 0.76
      x = (0.143 + 0.16 * heel) * s
      y = 0.046 * heel + 0.109 * up * alt
      z = -0.052 + 0.497 * heel
      pitch = -0.53 * heel + 0.246 * up * alt
      lean = 0.247 - 0.411 * r * r
      hip = -0.146 * r
      tilt = 0.16 * r
      bend = 0.079 + 0.058 * up
      arm.set(0.259 * s, 1.135 + 0.36 * alt, 0.42 - 0.206 * alt)
      break
    }
    case 18: {
      // Square frames with holds and lateral elbow poles
      const p = tanh(5 * l),
        q = tanh(5 * r)
      hip = 0.068 * swing
      lean = 0.032
      twist = 0.098 * p
      tilt = 0.065 * q
      x = 0.287 * s
      y = 0
      z = 0.04 * s
      bend = 0.071 + 0.023 * pulse
      elbow = 1
      arm.set(0.163 * s + 0.125 * p, 1.369 + 0.24 * s * q, 0.368 + 0.065 * s * p)
      break
    }
    case 19: {
      const tick = tanh(6.25 * drift),
        lock = tanh(6.25 * l)
      x = s * 0.299
      y = 0.071 * lift
      z = 0
      hip = 0.124 * tick
      lean = 0.084 + 0.069 * lock
      twist = -0.126 * tick
      tilt = -0.3 * tick
      nod = 0.131 * lock
      const high = 0.5 + 0.5 * s * tick
      arm.set(s * (0.301 + 0.237 * (1 - high) + 0.113 * lock), 0.919 + 0.849 * high, 0.224 + 0.077 * r)
      elbow = 0.67
      break
    }
    case 20: {
      const wave = sin(a + 1.53 * s)
      x = 0.193 * s
      y = 0.057 * lift
      z = 0.033
      bend = 0.059 + 0.039 * r
      tilt = 0.246 * sin(a - 0.6)
      lean = 0.103 + 0.069 * r
      hip = 0.09 * l
      twist = 0.176 * r
      arm.set(s * (0.728 - 0.124 * wave * wave), 1.299 + 0.308 * wave, 0.132 + 0.12 * s * r)
      elbow = 0.5 + 0.47 * sin(a + 0.73 * s)
      nod = -0.101 * cos(a)
      break
    }
    case 21: {
      const snap = tanh(5 * r),
        reach = 0.5 + 0.5 * s * snap
      x = s * (0.243 + 0.089 * alt)
      y = 0.15 * up * lift
      z = 0.043
      hip = 0.104 * snap
      twist = -0.532 * snap
      tilt = 0.148 * snap
      bend = 0.058 + 0.14 * up
      lean = 0.156 + 0.231 * up
      arm.set(s * (0.285 + 0.423 * reach), 1.09 + 0.432 * reach + 0.228 * up, 0.216 + 0.066 * l)
      elbow = 1 - reach
      break
    }
    case 22: {
      const p = tanh(6 * cos(a * 0.5)),
        q = tanh(6 * r)
      x = 0.188 * s
      y = 0.163 * lift
      z = 0.05 * s * q
      pitch = 0.296 * lift
      hip = -0.08 * q
      lean = 0.131 + 0.128 * p
      twist = 0.381 * p
      tilt = 0.065 * q
      nod = -0.158 * p
      bend = 0.06 + 0.031 * hit
      arm.set(0.274 * s + 0.112 * p, 1.282 + s * 0.298 * q, 0.272 - 0.147 * q * s)
      elbow = 0.907
      break
    }
    case 23: {
      const jab = alt ** 4
      x = 0.256 * s
      y = 0.057 * lift
      z = 0.125 * s
      hip = 0.082 * l
      tilt = 0.132 * l
      lean = 0.264 + 0.059 * hit
      twist = -0.617 * r
      bend = 0.111 + 0.038 * up
      arm.set(0.139 * s + 0.087 * l, 1.439 - 0.128 * jab, 0.278 + 0.438 * jab)
      break
    }
    case 24: {
      const cross = max(0, s * swing) ** 2
      x = s * (0.196 - 0.286 * cross)
      z = 0.443 * cross - 0.045
      y = 0.175 * up * max(0, s * swing)
      yaw = s * (0.17 - 0.671 * cross)
      hip = -0.086 * swing
      tilt = 0.14 * swing
      twist = 0.551 * swing
      lean = 0.118 + 0.15 * abs(swing)
      bend = 0.063 + 0.079 * up
      arm.set(
        s * (0.124 + 0.568 * swing * swing),
        1.215 + 0.174 * r + 0.109 * s * swing,
        0.385 - 0.199 * swing * swing,
      )
      break
    }
    case 25: {
      // The feet pass each other in the air, then absorb the landing.
      x = 0.165 * s
      z = 0.322 * s * tanh(2 * r)
      jump = 0.092 * max(0, 1 - ((u - 0.5) / 0.345) ** 2)
      y = jump + 0.097 * kick
      pitch = 0.647 * kick
      hip = 0.083 * r
      bend = 0.077 + 0.116 * pulse
      twist = 0.473 * r
      arm.set(0.354 * s, 1.18 + 0.272 * alt, 0.133 - 0.347 * s * r)
      break
    }
    case 26: {
      const time = mod(t + (s < 0 ? 2 : 0), 4)
      const push = max(0, 1 - abs(time - 0.59) / 0.59)
      const ball = max(0, 1 - abs(time - 1.5) / 0.42)
      x = s * (0.182 - 0.123 * ball)
      z = 0.514 * smooth(push) - 0.162 * ball
      y = 0.286 * sin(PI * clamp(time / 1.19)) + 0.092 * ball
      pitch = -0.445 * push + 0.271 * ball
      lean = 0.192 - 0.242 * abs(swing)
      hip = -0.122 * swing
      twist = 0.337 * swing
      tilt = 0.113 * r
      arm.set(0.367 * s + 0.156 * swing, 1.196 + 0.304 * s * swing, 0.303 + 0.133 * l)
      break
    }
    case 27: {
      x = s * (0.168 + 0.073 * lift)
      z = -0.427 * lift + 0.106 * r * s
      y = 0.348 * lift
      pitch = 1.09 * lift
      lean = 0.236 + 0.215 * up
      twist = 0.421 * l
      hip = -0.127 * l
      tilt = -0.131 * l
      bend = 0.102 + 0.045 * pulse
      arm.set(s * 0.272, 1.291 + 0.229 * kick, 0.122 + 0.464 * l * s)
      break
    }
    case 28: {
      const outside = s * f > 0
      x = (outside ? 0.312 - 0.179 * r : 0.166) * s + 0.091 * l
      y = outside ? 0.184 * up : 0
      z = outside ? 0.185 * r : 0
      pitch = outside ? 0.152 * r : 0.28 * sin(b)
      yaw = outside ? 0.128 * s : 0.58 * tanh(2 * l)
      hip = -0.115 * f + 0.091 * l
      twist = -0.245 * f + 0.147 * r
      tilt = -0.142 * l
      lean = 0.13
      arm.set(s * (0.448 + 0.143 * l), 1.211 + 0.237 * s * r, 0.268 - 0.115 * s * r)
      break
    }
    case 29: {
      const gl = sin(0.5 * a + (s > 0 ? -0.689 : 0.689))
      x = 0.185 * s + 0.197 * gl
      z = 0.061 * s
      pitch = 0.364 * alt
      y = 0.061 * alt
      hip = 0.205 * swing
      lean = 0.11
      tilt = 0.211 * drift
      twist = -0.282 * drift
      bend = 0.071 + 0.028 * l
      arm.set(0.293 * s - 0.293 * swing, 1.23 + 0.118 * s * drift, 0.352 + 0.076 * l)
      break
    }
    case 30: {
      const down = smooth((step - 0.46) / 0.71) * (1 - smooth((step - 2.38) / 0.975))
      x = 0.348 * s
      z = -0.119 * s
      y = 0.042 * lift * (1 - down)
      hip = 0.129 * down * f
      lean = 0.139 + 0.515 * down
      bend = 0.093 + 0.364 * down + 0.036 * pulse * (1 - down)
      twist = -0.409 * down * f
      tilt = 0.184 * down * f
      const floor = side === 1
      arm.set(
        s * (0.366 + 0.129 * down),
        1.313 + down * (floor ? -1.104 : 0.324),
        0.241 + (floor ? 0.241 : 0.082) * down,
      )
      break
    }
    case 31: {
      const fly = clamp((u - 0.128) / 0.721)
      jump = 0.141 * 4 * fly * (1 - fly)
      x = s * (0.258 - 0.173 * cos(PI * (Math.floor(t) + smooth(fly))))
      y = jump
      z = 0
      pitch = 0.244 * up
      hip = 0
      bend = 0.072 + 0.156 * pulse
      lean = 0.078
      twist = 0.06 * r
      tilt = 0
      arm.set(s * (0.268 + 0.458 * up), 1.295 - 0.487 * r, 0.14)
      break
    }
    case 32: {
      x = 0.203 * s
      z = 0.294 * lift
      y = 0.502 * lift
      pitch = 0.513 * lift
      hip = -0.136 * l
      lean = 0.143 - 0.206 * up
      tilt = -0.124 * l
      twist = 0.337 * l
      bend = 0.048 + 0.112 * pulse
      arm.set(s * (0.31 + 0.112 * lift), 1.293 - 0.321 * s * l, 0.257 + 0.122 * kick)
      break
    }
    case 33: {
      const reach = max(0, l * s)
      x = s * (0.203 + 0.463 * reach)
      z = 0.18 * reach - 0.03
      y = 0.055 * reach
      hip = -0.141 * l
      lean = 0.384 + 0.133 * up
      tilt = 0.226 * l
      twist = 0.451 * l
      bend = 0.28 + 0.114 * up
      arm.set(s * 0.424, 1.04 - 0.566 * reach + 0.372 * kick, 0.338 + 0.072 * reach)
      break
    }
    case 34: {
      const pump = lift ** 2
      x = s * (0.304 + 0.057 * r)
      z = 0.177 * pump
      y = 0.349 * pump
      pitch = 0.191 * pump
      hip = -0.133 * l
      twist = -0.311 * l
      bend = 0.109 + 0.155 * hit
      lean = 0.221 + 0.229 * hit
      arm.set(0.289 * s, 1.098 + 0.651 * pump - 0.287 * hit, 0.354 - 0.117 * hit)
      elbow = 0.819
      break
    }
    case 35: {
      const phase = mod(t, 4)
      const wind = smooth(phase / 0.63) * (1 - smooth((phase - 0.65) / 0.78))
      const spin = smooth((phase - 0.67) / 1.89)
      const narrow = sin(PI * spin)
      turn = f * (TAU * spin - 0.58 * wind)
      x = s * (0.305 - 0.195 * narrow)
      y = 0.142 * narrow * lift
      z = 0.067 * s
      yaw = s * 0.137
      hip = 0.039 * l
      lean = 0.102
      twist = f * (-0.311 * wind + 0.334 * narrow)
      tilt = 0.117 * r
      bend = 0.093 + 0.125 * wind - 0.048 * narrow
      arm.set(s * (0.66 - 0.396 * narrow), 1.347 - 0.23 * wind + 0.111 * r, 0.17 + 0.183 * narrow)
      break
    }
  }
  return { ...extras, hip, bend, tilt, lean, twist, x, y, z, pitch, yaw, arm, turn, jump, elbow, nod }
}
