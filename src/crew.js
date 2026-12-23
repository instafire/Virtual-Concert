import { Vector3 } from 'three'

// Each entry is a full, looping four-count phrase. Absolute song time keeps
// loops stable when a host seeks, changes the tempo or switches cameras.
export const firstCrew = 144
export const crewSteps = [
  'Sidewinder',
  'Knock twice',
  'Shoulder switch',
  'Pocket slide',
  'Backbeat clap',
  'Stop on four',
  'Heel scissors',
  'Knee orbit',
  'Relay run',
  'Hook and travel',
  'Loose laces',
  'Diagonal skip',
  'Wrist roll',
  'Glass box',
  'Shoulder trace',
  'Double piston',
  'Slow shutter',
  'Signal sweep',
  'Curtain call',
  'Tilt reach',
  'Bow and rise',
  'Ribbon loop',
  'Half moon',
  'Compass turn',
  'Low rider',
  'Switch lunge',
  'Power stomp',
  'Crank pull',
  'Drumline',
  'High voltage',
  'Cross check',
  'Kneel and rebound',
  'Wide sweep',
  'Launch pad',
  'Victory walk',
  'Final salute',
]
const { PI, sin, cos, abs, max, min, tanh } = Math
const clamp = (x) => max(0, min(1, x))
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
const bump = (x, centre, width) => smooth(1 - abs(x - centre) / width)
export function phrase(id, t, s, f = 1) {
  const k = id - firstCrew
  const u = ((t % 4) + 4) % 4,
    p = u * PI,
    h = p * 0.5,
    a = sin(p),
    r = cos(p),
    b = cos(2 * p),
    q = sin(2 * p)
  const arc = sin(h),
    drift = cos(h),
    up = max(0, s * a),
    back = max(0, -s * a)
  const down = (b + 1) * 0.5,
    hit = down ** 4,
    snap = tanh(3.1 * r),
    swing = tanh(2.5 * a)
  const lift = up * up,
    reach = max(0, s * r),
    side = s * f
  const pose = {
    hip: -0.093 * a,
    bend: 0.071 + 0.035 * down,
    lean: 0.109,
    twist: 0.23 * r,
    tilt: 0.112 * a,
    nod: 0.057 * q,
    depth: -0.038,
    x: s * 0.227,
    y: 0.096 * lift,
    z: 0.022 * s,
    yaw: 0.17 * s,
    pitch: 0.19 * lift,
    arm: new Vector3(),
    turn: 0,
    jump: 0,
    ground: 0,
    kx: 0,
    ky: 0,
    kz: 1,
    support: 0,
    elbow: 0,
    wrist: 0,
    roll: 0,
  }
  const body = (hip, bend, lean, twist, tilt, nod = 0.06 * q) =>
    Object.assign(pose, { hip, bend, lean, twist, tilt, nod })
  const foot = (x, y, z, yaw = 0.155 * s, pitch = 0.16 * lift) =>
    Object.assign(pose, { x, y, z, yaw, pitch })
  const arm = (x, y, z, elbow = 0.1, wrist = 0, roll = 0) => {
    pose.arm.set(x, y, z)
    Object.assign(pose, { elbow, wrist, roll })
  }
  // Alternating steps. A planted foot holds its previous location while its partner moves.
  const walk = (from, to, height, yaw = 0.16 * s) => {
    const turn = (u + (s < 0 ? 3 : 0)) % 4
    const w = turn < 2 ? smooth(turn) : 1 - smooth(turn - 2)
    foot(from[0] + (to[0] - from[0]) * w, height * lift, from[1] + (to[1] - from[1]) * w, yaw)
  }
  switch (k) {
    case 0:
      body(-0.17 * a, 0.075 + 0.095 * down, 0.127 + 0.084 * r, 0.39 * a, 0.205 * r)
      foot(s * (0.274 + 0.117 * lift), 0.112 * lift, -0.22 * lift, s * (0.12 + 0.52 * lift))
      arm(
        0.408 * s + 0.25 * r,
        1.22 + 0.27 * sin(p - 0.65 * s),
        0.335 - 0.137 * s * a,
        0.56 * reach,
        -0.39 * a,
        0.55 * r,
      )
      break
    case 1: {
      const punch = down ** 2 * max(0, side * drift + 0.34)
      body(
        0.064 * drift,
        0.088 + 0.053 * hit,
        0.128 + 0.111 * down,
        0.284 * drift,
        0.08 * a,
        -0.095 * hit,
      )
      foot(0.281 * s, 0.066 * lift, 0.128 * s)
      arm(
        0.238 * s + 0.135 * s * punch,
        1.35 + 0.107 * a - 0.13 * punch,
        0.217 + 0.383 * punch,
        0.62 - 0.4 * punch,
        0.35 * b,
        -0.55 * s,
      )
      break
    }
    case 2:
      body(-0.112 * a, 0.095 + 0.052 * b, 0.073, -0.421 * snap, 0.194 * snap)
      arm(
        s * (0.19 + 0.18 * up),
        1.392 + 0.18 * s * snap,
        0.221 + 0.153 * back,
        0.716,
        0.48 * snap,
        0.43 * a,
      )
      walk([0.22 * s, -0.139], [0.224 * s, 0.179], 0.135)
      break
    case 3:
      body(0.243 * arc, 0.113 + 0.07 * down, 0.142 * 0.5 + 0.078 * drift, -0.318 * arc, -0.16 * arc)
      walk([0.204 * s - 0.216, -0.045], [0.204 * s + 0.216, 0.045], 0.058, s * 0.17 + 0.135 * arc)
      arm(s * 0.321 - 0.255 * arc, 0.893 + 0.088 * q, 0.273 + 0.142 * reach, 0.23, 0.183 * r, 0.34)
      break
    case 4: {
      const clap = max(0, -r) ** 3
      body(0.127 * arc, 0.055 + 0.089 * down, 0.103 + 0.183 * clap, 0.209 * a, 0.097 * drift)
      foot(s * (0.243 - 0.136 * lift), 0.155 * lift, 0.131 * lift)
      arm(
        s * (0.623 - 0.578 * clap),
        1.275 + 0.248 * clap + 0.083 * a,
        0.146 + 0.306 * clap,
        0.28 + 0.207 * clap,
        0.11,
        0.69 * clap,
      )
      break
    }
    case 5: {
      const lock = bump(u, 3, 0.77)
      body(
        0.078 * r,
        0.12 + 0.09 * down - 0.087 * lock,
        0.253 - 0.29 * lock,
        0.357 * arc,
        -0.16 * a,
        -0.197 * lock,
      )
      arm(
        s * (0.336 + 0.224 * lock),
        1.077 + 0.206 * s * a + 0.585 * lock,
        0.321 - 0.16 * lock,
        0.42,
        0.34 * hit,
        0.58 * lock,
      )
      walk([0.183 * s, 0.146 * s], [0.315 * s, -0.088 * s], 0.13)
      break
    }
    case 6:
      body(-0.104 * a, 0.136 + 0.066 * down, 0.18, 0.366 * r, 0.113 * a)
      foot(s * 0.162, 0.098 * lift, 0.304 * s * r, 0.24 * s + 0.53 * a, -0.419 * reach + 0.24 * lift)
      arm(s * 0.271 + 0.15 * a, 1.094 + 0.258 * s * r, 0.29 + 0.196 * reach, 0.21, 0.32 * s * b, 0.25)
      break
    case 7:
      body(-0.162 * a, 0.072 + 0.11 * down, 0.04 + 0.147 * r, 0.296 * a, 0.208 * a)
      foot(
        s * (0.21 + 0.178 * lift - 0.18 * up * r),
        0.39 * lift,
        0.26 * up,
        s * (0.2 + 0.45 * lift),
        0.51 * lift,
      )
      pose.kx = s * 0.66 * lift
      arm(s * (0.56 - 0.26 * lift), 1.171 + 0.481 * back, 0.243 + 0.075 * s * q, 0.348, 0.33 * a, 0.56)
      break
    case 8:
      body(-0.092 * a, 0.139 - 0.058 * abs(a), 0.301 + 0.074 * b, -0.441 * a, 0.113 * r)
      foot(s * 0.148, 0.235 * lift, 0.167 * up + 0.126 * s * q * up, 0.08 * s, 0.641 * lift)
      arm(0.234 * s, 1.151 + 0.317 * back - 0.16 * up, 0.133 - 0.43 * s * a, 0.149, 0.216 * a, 0.741)
      break
    case 9:
      walk([s * 0.242, -0.127], [s * 0.197, 0.222], 0.155)
      pose.x -= s * 0.317 * lift
      pose.yaw -= 0.547 * s * up
      body(-0.117 * a, 0.091 + 0.034 * hit, 0.116, 0.432 * drift, 0.118 * r)
      arm(
        s * (0.198 + 0.407 * back),
        1.225 + 0.312 * lift,
        0.321 + 0.138 * up,
        0.533,
        -0.276 * swing,
        0.43 * s,
      )
      break
    case 10:
      body(-0.13 * a, 0.122 + 0.065 * b, 0.094 + 0.122 * down, 0.12 * q, 0.181 * swing)
      foot(
        s * (0.237 + 0.152 * up),
        0.066 * up,
        0.09 * r * s,
        0.558 * sin(2 * p + 0.55 * s),
        0.46 * lift,
      )
      arm(0.394 * s - 0.153 * a, 0.909 + 0.185 * down, 0.265 + 0.115 * r, 0.05, 0.54 * q, 0.33 * b)
      break
    case 11: {
      const jump = max(0, -b) ** 2
      body(-0.096 * a, 0.137 - 0.081 * jump, 0.073, 0.306 * arc, -0.183 * a)
      pose.jump = 0.154 * jump
      walk([0.164 * s, -0.184], [0.291 * s, 0.167], 0.254)
      arm(
        s * (0.374 + 0.271 * up),
        1.066 + 0.588 * back + 0.098 * jump,
        0.162 + 0.193 * up,
        0.295,
        0.262 * a,
        0.389 * s,
      )
      break
    }
    case 12:
      body(0.112 * arc, 0.094 + 0.041 * down, 0.127, 0.343 * arc, 0.077 * r)
      arm(
        s * (0.112 + 0.071 * q),
        1.351 + 0.139 * s * b,
        0.348 + 0.097 * q,
        0.626,
        0.593 * s * q,
        0.79 * b,
      )
      break
    case 13: {
      const edge = tanh(4 * arc)
      body(0.07 * arc, 0.098 + 0.075 * down, 0.082, 0.22 * snap, 0.11 * edge)
      arm(s * 0.204 + 0.214 * edge, 1.37 + 0.175 * s * snap, 0.426, 0.66, 0.64 * snap, 0.775 * edge)
      foot(0.268 * s, 0, 0.081 * s)
      break
    }
    case 14:
      body(0.098 * a, 0.081 + 0.075 * hit, 0.121 + 0.123 * r, 0.434 * swing, 0.184 * a)
      arm(
        0.236 * s - 0.316 * r,
        1.406 + 0.166 * sin(p + s * 0.89),
        0.211 + 0.127 * abs(a),
        0.424 + 0.359 * reach,
        0.238 * q,
        0.451 * drift,
      )
      break
    case 15:
      body(-0.154 * a, 0.126 + 0.066 * hit, 0.207 - 0.134 * snap, 0.47 * snap, 0.134 * a)
      foot(0.322 * s, 0.088 * lift, 0.061 * s)
      arm(
        0.227 * s,
        1.283 + 0.186 * b,
        0.386 + 0.281 * s * snap,
        0.44 - 0.34 * s * snap,
        0.246 * r,
        0.59 * snap,
      )
      break
    case 16: {
      const slow = sin(h - 0.5),
        open = smooth((drift + 0.52) * 1.02)
      body(0.143 * slow, 0.074 + 0.102 * open, 0.194 * open, 0.36 * slow, 0.163 * drift, -0.188 * open)
      arm(
        s * (0.115 + 0.504 * open),
        1.556 - 0.382 * open,
        0.38 - 0.21 * open,
        0.5 - 0.41 * open,
        -0.56 * slow,
        0.439 * drift,
      )
      foot(0.21 * s, 0.045 * lift, 0.111 * s)
      break
    }
    case 17:
      body(0.084 * r, 0.082 + 0.046 * hit, 0.113, 0.406 * arc, -0.167 * arc)
      arm(
        0.402 * s + 0.318 * arc,
        1.23 + 0.39 * sin(h + s * 1.42),
        0.327 + 0.151 * s * drift,
        0.21,
        0.42 * arc,
        0.614 * drift,
      )
      break
    case 18:
      body(-0.114 * a, 0.092 + 0.046 * down, 0.102 + 0.21 * down, 0.29 * a, 0.147 * r)
      walk([0.135 * s, 0.123], [0.265 * s, -0.106], 0.097)
      arm(
        0.507 * s * drift,
        1.272 + 0.529 * arc,
        0.245 + 0.094 * drift,
        0.196,
        0.317 * arc,
        0.478 * drift,
      )
      break
    case 19:
      body(-0.141 * a, 0.093 + 0.082 * down, 0.102, 0.173 * r, 0.372 * a)
      foot(s * (0.211 + 0.271 * up), 0.133 * lift, 0.081 * lift, 0.341 * s, 0.224 * lift)
      arm(
        s * (0.516 - 0.306 * lift),
        1.227 + 0.677 * lift - 0.291 * back,
        0.1 + 0.133 * up,
        0.144,
        0.301 * q,
        0.315,
      )
      break
    case 20: {
      const bow = (0.5 - 0.5 * drift) ** 2
      body(0, 0.048 + 0.2 * bow, 0.018 + 0.842 * bow, 0.169 * arc, 0.081 * arc, -0.183 * bow)
      foot(0.166 * s, 0, -s * 0.217)
      arm(
        s * (0.338 - 0.202 * bow),
        1.781 - 1.29 * bow,
        0.271 + 0.322 * bow,
        0.234,
        0.327 * drift,
        0.83 * bow,
      )
      break
    }
    case 21:
      body(0.127 * arc, 0.116 + 0.06 * b, 0.142 + 0.071 * arc, 0.426 * r, 0.239 * drift)
      arm(
        0.284 * s + 0.349 * sin(p - s * 0.47),
        1.338 + 0.47 * cos(p - s * 0.47),
        0.301 + 0.109 * arc,
        0.22,
        0.456 * r,
        0.669 * sin(p + 0.42 * s),
      )
      walk([0.183 * s, 0.078], [0.282 * s, -0.071], 0.114)
      break
    case 22:
      body(0.182 * arc, 0.08 + 0.063 * b, 0.089 + 0.093 * drift, 0.339 * arc, -0.317 * arc)
      foot(0.261 * s, 0.143 * lift, -0.267 * up, 0.276 * s, 0.53 * lift)
      arm(
        0.383 * s - 0.288 * arc,
        1.457 + 0.412 * s * arc,
        0.144 + 0.127 * drift,
        0.208,
        -0.313 * arc,
        0.362,
      )
      break
    case 23: {
      const spin = smooth((u - 0.47) / 2.76)
      pose.turn = f * 2 * PI * spin
      const close = sin(PI * spin)
      body(0.046 * a, 0.114 - 0.068 * close, 0.071, -0.286 * arc, 0.088 * drift)
      foot(s * (0.236 - 0.133 * close), 0.155 * lift, 0.07 * s, 0.18 * s, 0.27 * close)
      arm(
        s * (0.681 - 0.491 * close),
        1.289 + 0.374 * close,
        0.231,
        0.271 + 0.281 * close,
        0.247 * arc,
        0.416,
      )
      break
    }
    case 24:
      body(0.193 * arc, 0.239 + 0.092 * down, 0.212 + 0.131 * hit, -0.24 * arc, 0.084 * r)
      foot(0.379 * s, 0.049 * lift, 0.069 * s, 0.366 * s)
      arm(0.299 * s - 0.145 * arc, 0.768 + 0.154 * q, 0.449 + 0.084 * drift, 0.433, 0.227 * q, 0.558)
      break
    case 25:
      body(-0.242 * a, 0.183 + 0.145 * abs(a), 0.166 + 0.098 * r, 0.384 * a, 0.212 * a)
      foot(s * (0.352 + 0.167 * lift), 0.086 * lift, 0.196 * up, 0.302 * s)
      arm(
        0.276 * s + 0.225 * a,
        1.085 + 0.416 * back - 0.275 * lift,
        0.342,
        0.301,
        0.199 * arc,
        0.643 * s,
      )
      break
    case 26:
      body(-0.111 * a, 0.071 + 0.185 * hit, 0.125 + 0.153 * hit, 0.268 * swing, 0.17 * a, 0.202 * hit)
      foot(0.259 * s, 0.358 * lift, 0.066 * lift, s * 0.198, 0.186 * lift)
      arm(s * (0.246 + 0.263 * lift), 1.016 + 0.57 * up - 0.173 * hit, 0.274, 0.549, 0.258 * hit, 0.78)
      break
    case 27: {
      const pull = 0.5 + 0.5 * swing
      body(0.079 * r, 0.071 + 0.16 * pull, 0.32 - 0.417 * pull, 0.234 * drift, 0.107 * q)
      arm(0.152 * s + 0.138 * drift, 1.824 - 0.827 * pull, 0.31 + 0.132 * r, 0.541, 0.267 * q, 0.56 * s)
      foot(0.229 * s, 0.077 * lift, 0.194 * s)
      break
    }
    case 28:
      body(-0.124 * a, 0.078 + 0.086 * down, 0.169, 0.293 * q, 0.088 * r)
      foot(0.161 * s, 0.19 * lift, 0.115 * up)
      arm(
        0.216 * s + 0.088 * a,
        1.185 + 0.256 * s * sin(2 * p + 0.41),
        0.366 + 0.111 * b,
        0.435,
        0.491 * s * q,
        0.477,
      )
      break
    case 29: {
      const take = bump(u, 2.46, 0.422)
      body(-0.073 * a, 0.141 + 0.069 * b, 0.177 - 0.142 * take, 0.233 * r, 0.14 * arc)
      pose.jump = 0.263 * take
      foot(s * (0.212 + 0.2 * take), 0.122 * lift + 0.142 * take, 0.094 * s, 0.24 * s, 0.241 * take)
      arm(s * (0.42 + 0.235 * take), 1.194 + 0.489 * take + 0.24 * s * a, 0.211, 0.276, 0.33 * q, 0.517)
      break
    }
    case 30:
      body(-0.127 * a, 0.073 + 0.116 * down, 0.159, 0.378 * a, 0.224 * r)
      foot(s * (0.219 - 0.283 * lift), 0.132 * lift, 0.294 * up, 0.247 * s + 0.26 * a)
      arm(
        s * (0.283 - 0.447 * lift),
        1.283 + 0.27 * up,
        0.269 + 0.094 * s * a,
        0.549,
        -0.314 * arc,
        0.61,
      )
      break
    case 31: {
      const dip = (0.5 - 0.5 * drift) ** 2
      body(-0.084 * f * dip, 0.084 + 0.468 * dip, 0.164 + 0.255 * dip, 0.316 * f * dip, -0.141 * f * dip)
      foot(
        s * 0.227,
        0.054 * lift,
        side > 0 ? -0.376 * dip : 0.344 * dip,
        0.17 * s,
        side > 0 ? 0.882 * dip : 0,
      )
      arm(
        s * (0.29 + 0.184 * dip),
        1.227 + (side > 0 ? -0.877 : 0.303) * dip,
        0.341 - 0.21 * dip,
        0.36,
        0.22 * arc,
        0.34,
      )
      break
    }
    case 32: {
      const low = (0.5 - 0.5 * drift) ** 2
      body(0.187 * arc, 0.095 + 0.325 * low, 0.166 + 0.59 * low, 0.744 * arc, 0.19 * arc)
      foot(0.312 * s, 0.156 * lift, 0.066 * s, 0.336 * s)
      arm(
        s * 0.311 - 0.293 * arc,
        1.141 - 0.837 * low + 0.19 * s * arc,
        0.309 + 0.156 * low,
        0.163,
        0.269 * drift,
        0.379,
      )
      break
    }
    case 33: {
      const jump = bump(u, 2.54, 0.49)
      const dip = bump(u, 1.62, 0.85)
      body(0, 0.117 + 0.326 * dip - 0.078 * jump, 0.066 + 0.574 * dip, 0.26 * arc, 0.078 * r)
      pose.jump = 0.241 * jump
      foot(s * (0.208 + 0.131 * dip), 0.178 * jump, 0.029 * s, 0.193 * s, 0.374 * jump)
      arm(
        s * (0.324 + 0.239 * jump),
        1.088 - 0.831 * dip + 0.666 * jump,
        0.361 - 0.212 * jump,
        0.296,
        0.348 * drift,
        0.574,
      )
      break
    }
    case 34:
      body(-0.164 * a, 0.061 + 0.063 * down, 0.066, -0.393 * a, 0.193 * r)
      walk([s * 0.19, -0.172], [s * 0.19, 0.229], 0.263)
      arm(s * 0.346, 1.422 + 0.376 * back - 0.38 * up, 0.138 + 0.24 * back, 0.399, -0.379 * arc, 0.346)
      break
    case 35: {
      const end = smooth((u - 1.91) / 0.81) * (1 - smooth((u - 3.46) / 0.54))
      body(
        0.109 * arc,
        0.076 + 0.121 * down - 0.059 * end,
        0.156 - 0.179 * end,
        0.284 * drift,
        0.16 * f * end,
        -0.164 * end,
      )
      foot(0.249 * s, 0.127 * lift, 0.046 * s, 0.207 * s)
      arm(
        s * (0.207 + 0.353 * end),
        1.284 + 0.54 * side * end + 0.156 * s * a,
        0.291 - 0.148 * end,
        0.512,
        0.189 * hit,
        0.494,
      )
      break
    }
  }
  return pose
}
