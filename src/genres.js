import { crewSteps, firstCrew } from './crew.js'
import { Vector3 } from 'three'
export const genres = ['Hip-hop', 'Pop', 'Jazz', 'Hard rock', 'Breaking']
export const libraries = [
  [
    'ATL stomp',
    'Wop',
    'Smurf',
    'Party machine',
    'Walk it out',
    'Lean & rock',
    'Pepper seed',
    'Prep',
    'Happy feet',
    'Monastery',
    'Bankhead bounce',
    'Snake',
    'Butterfly',
    'Bounce rock',
    'Heel bounce',
    'Basketball',
    'Loose leg',
    'Cross & groove',
    'Kick step',
    'Skate pull',
  ],
  [
    'Shoulder shimmy',
    'Disco point',
    'Hook step',
    'Face frame',
    'Hand heart',
    'Chest slide',
    'Hip square',
    'Hair flip',
    'Runway walk',
    'Mirror snap',
    'Ripple reach',
    'Arm halo',
    'V pose',
    'Wrist flick',
    'Heart sweep',
    'Knee pop',
    'Step clap',
    'Switch pose',
    'Chorus jump',
    'Encore turn',
  ],
  [
    'Jazz square',
    'Jazz walk',
    'Chassé',
    'Pas de bourrée',
    'Kick line',
    'Fan kick',
    'Mambo',
    'Ball change',
    'Grapevine',
    'Pivot turn',
    'Pirouette',
    'Chaîné turns',
    'Jazz hands',
    'Hitch kick',
    'Pencil turn',
    'Stag leap',
    'Plié sweep',
    'Side tilt',
    'Lindy step',
    'Jazz drag',
  ],
  [
    'Headbang',
    'Air guitar',
    'Power slide',
    'Windmill strum',
    'Duckwalk',
    'Scissor jump',
    'Fist pump',
    'Pogo',
    'Air drums',
    'Power stance',
    'Riff lean',
    'Hair circle',
    'Double kick',
    'Crowd clap',
    'Bass groove',
    'Stage march',
    'Rocker shuffle',
    'Anthem sway',
    'Amp jump',
    'Final chord',
  ],
  [
    'Indian step',
    'Salsa rock',
    'Kick toprock',
    'Outlaw step',
    'Side rock',
    'Cross drop',
    'Knee drop',
    'Hook drop',
    'Six-step',
    'Three-step',
    'CC kick',
    'Kick-outs',
    'Coffee grinder',
    'Floor shuffle',
    'Leg thread',
    'Baby freeze',
    'Chair freeze',
    'Backspin',
    'Windmill',
    'Handstand split',
  ],
]
export const tracks = ['Block Party', 'Prism', 'After Hours', 'Voltage', 'Floor Wars', 'Pulse Shift']
export const tempos = [96, 120, 128, 136, 108, 116]
export const accents = ['#ff982f', '#ff6ebe', '#ffce65', '#ff5b46', '#30deff', '#52f4ce', '#52f4ce']
// Appended after the existing sets to keep saved routine indices stable.
export const exchanges = [
  'Pass the mic',
  'Pull back',
  'Bass catch',
  'Crown sweep',
  'Corner jab',
  'Step through',
  'Double salute',
  'Final stamp',
]
export const exchangesStart = 136
export const genreOf = (k) =>
  k >= firstCrew ? 6 : k >= 36 && k < exchangesStart ? Math.floor((k - 36) / 20) : 5
export const indices = (g) =>
  g === 6
    ? crewSteps.map((_, i) => firstCrew + i)
    : Array.from({ length: g === 5 ? 36 + exchanges.length : 20 }, (_, i) =>
        g === 5 ? (i >= 36 ? exchangesStart + i - 36 : i) : 36 + 20 * g + i,
      )
export const grounded = (k) => k === 98 || (k >= 121 && k < exchangesStart)
export const extras = { wrist: 0, roll: 0, ground: 0, depth: -0.044, kx: 0, ky: 0, kz: 1, support: 0 }
const { sin, cos, abs, tanh, PI, min, max } = Math
const clamp = (x) => min(1, max(0, x))
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
const curve = (x, mid, width) => smooth(1 - abs(x - mid) / width)
const lift = (x) => max(0, x)
function travel(t, path, height = 0.116) {
  const j = Math.floor(t) % path.length,
    h = t % 1
  const [x, z] = path[j],
    [X, Z] = path[(j + 1) % path.length]
  const f = smooth((h - 0.045) / 0.91)
  return [x + (X - x) * f, x === X && z === Z ? 0 : height * sin(h * PI) ** 2, z + (Z - z) * f]
}
// The choreography runs on a continuous musical clock. Targets in metres, angles in radians.
export function perform(id, t, s, f) {
  t = ((t % 16) + 16) % 16
  const p = t * PI,
    a = sin(p),
    r = cos(p),
    u = sin(2 * p),
    v = cos(2 * p),
    w = sin(p / 2),
    c = cos(p / 2)
  const b = (1 + v) * 0.5,
    hit = b ** 4,
    lock = tanh(4 * r),
    snap = tanh(4 * a)
  const side = s * f,
    l = lift(s * a),
    op = lift(-s * a),
    at = lift(s * r),
    high = lift(-s * r)
  const h = t % 4,
    half = t % 2,
    beat = t % 1,
    leg = (t + (s < 0 ? 1 : 0)) % 2
  const out = {
    hip: 0,
    bend: 0.078,
    lean: 0.12,
    twist: 0,
    tilt: 0,
    nod: 0,
    arm: new Vector3(),
    elbow: 0,
    x: 0.22 * s,
    y: 0,
    z: 0,
    yaw: s * 0.135,
    pitch: 0,
    turn: 0,
    jump: 0,
    ...extras,
  }
  const body = (hip, bend, lean, twist, tilt, nod = 0) =>
    Object.assign(out, { hip, bend, lean, twist, tilt, nod })
  const foot = (x, y, z, yaw = 0.145 * s, pitch = 0) => Object.assign(out, { x, y, z, yaw, pitch })
  const hand = (x, y, z, elbow = 0) => {
    out.arm.set(x, y, z)
    out.elbow = elbow
  }
  const jump = (height, width = 0.67, centre = 0.5) => {
    out.jump = height * lift(1 - ((beat - centre) / (width * 0.5)) ** 2)
    return out.jump
  }
  const knee = (x, y, z) => {
    out.kx = x - 0.38 * s
    out.ky = y
    out.kz = z
  }
  const ground = (y, depth = 0) => {
    out.ground = 1
    out.bend = 0.951 - y
    out.depth = depth
  }
  const palm = (x, z, y = 0.07) => {
    hand(x, Math.max(0.073, y - 0.025), z, 0.59)
    out.support = 1
  }
  const phrase = (n, width = 0.77) => smooth((half - n) / width)
  const double = 4 * p,
    swing = sin(double)
  switch (id - 36) {
    // Hip-hop. Weight transfers, party grooves and independent accents.
    case 0: {
      const dir = h < 2 ? 1 : -1
      const kick = (curve(half, 0.27, 0.261) + curve(half, 0.78, 0.265)) * (s === dir ? 1 : 0)
      const j = 0.124 * lift(1 - ((half - 1.312) / 0.31) ** 2)
      out.jump = j
      const travel = dir * (0.235 * phrase(1.01, 0.6) - 0.1175)
      foot(s * (0.185 + 0.302 * kick) + travel, j + 0.254 * kick, 0.221 * kick, s * 0.237, -0.317 * kick)
      body(
        travel - 0.114 * dir * curve(half, 0.51, 0.506),
        0.085 + 0.137 * curve(half, 1.71, 0.25),
        0.12 - 0.124 * w,
        0.317 * c,
        0.155 * w,
      )
      hand(0.32 * s - 0.119 * w, 1.204 + 0.226 * r + 0.133 * side * w, 0.329 + 0.156 * s * a)
      break
    }
    case 1: {
      const wave = sin(p - 0.56)
      body(
        0.131 * a,
        0.105 + 0.071 * b,
        0.192 + 0.129 * r,
        -0.382 * wave,
        0.269 * wave,
        -0.132 * sin(p - 0.81),
      )
      foot(0.257 * s, 0.052 * l, 0, 0.195 * s, 0.245 * l)
      hand(0.313 * s + 0.231 * a, 1.367 + 0.212 * s * r, 0.356 - 0.129 * s * a, 0.71)
      break
    }
    case 2:
      body(0.093 * r, 0.091 + 0.108 * b, 0.218 - 0.207 * a, 0.39 * r, 0.116 * a, 0.082 * u)
      foot(0.247 * s, 0.115 * op, -0.106 * op)
      hand(0.234 * s + 0.227 * r, 1.22 + 0.155 * u + 0.15 * s * a, 0.369 + 0.189 * side * a, 0.55)
      break
    case 3:
      body(0.164 * w, 0.071 + 0.086 * b, 0.11 + 0.08 * a, 0.46 * w, -0.17 * c, 0.114 * v)
      foot(0.224 * s, 0.147 * l, 0.145 * l - 0.06)
      hand(
        0.341 * s + 0.194 * w,
        1.239 + 0.293 * sin(p + 0.871 * s),
        0.296 + 0.21 * cos(p + 0.871 * s),
        0.58,
      )
      break
    case 4:
      body(0.142 * a, 0.137 + 0.064 * v, 0.155, 0.41 * r, -0.13 * a)
      foot(0.202 * s + 0.078 * r, 0.104 * l, 0.112 * r * s, 0.136 * s + 0.555 * snap, 0.3 * op)
      hand(0.364 * s + 0.086 * a, 1.041 + 0.174 * op, 0.172 - 0.257 * r * s)
      break
    case 5:
      body(
        0.127 * tanh(3 * w),
        0.084 + 0.133 * c ** 4,
        0.173 + 0.116 * r,
        -0.244 * c,
        0.368 * tanh(2.6 * w),
      )
      foot(0.339 * s, 0.071 * l, 0.035 * s)
      hand(0.23 * s + 0.209 * w, 1.178 + 0.247 * s * w + 0.171 * hit, 0.332 - 0.139 * s * w, 0.87)
      break
    case 6:
      body(0.136 * a, 0.083 + 0.081 * b, 0.18 + 0.13 * r, 0.353 * a, 0.181 * r)
      foot(0.274 * s + 0.069 * r, 0.087 * l, -0.154 * l, 0.216 * s + 0.239 * r)
      hand(0.367 * s - 0.116 * r, 1.21 + 0.269 * s * a, 0.294 + 0.191 * r * s, 0.42)
      break
    case 7:
      body(0.11 * r, 0.079 + 0.055 * b, 0.083, -0.452 * a, 0.192 * r, -0.16 * u)
      foot(0.176 * s, 0.095 * l, 0.124 * l)
      hand(0.192 * s - 0.106 * a, 1.334 + 0.191 * r * s + 0.081 * v, 0.227 + 0.169 * s * a, 1)
      break
    case 8:
      body(0.068 * r, 0.079 + 0.051 * v, 0.042, 0.226 * a, 0.122 * r)
      foot(
        s * (0.214 - 0.095 * v),
        0.055 * lift(u * s),
        0.115 * s * r,
        s * (0.042 + 0.562 * v),
        0.161 * u,
      )
      hand(0.409 * s - 0.124 * a, 1.078 + 0.191 * at, 0.211 - 0.163 * r * s)
      break
    case 9: {
      const twist = sin(p - 0.44)
      body(0.094 * twist, 0.151 + 0.042 * v, 0.205, -0.483 * twist, 0.153 * r)
      foot(0.191 * s + 0.082 * twist, 0.063 * op, 0.082 * r * s, 0.39 * twist + 0.175 * s, 0.25 * l)
      hand(0.274 * s - 0.24 * twist, 1.13 + 0.144 * r, 0.254 + 0.114 * twist * s, 0.714)
      break
    }
    case 10:
      body(0.055 * a, 0.101 + 0.073 * b, 0.182, 0.152 * swing, 0.115 * u, -0.114 * u)
      foot(0.313 * s, 0.038 * l, 0)
      hand(0.317 * s + 0.054 * a, 1.226 + 0.122 * v + 0.115 * s * u, 0.175 + 0.1 * v, 0.924)
      break
    case 11:
      body(
        0.164 * sin(p / 2 - 0.763),
        0.119 + 0.051 * v,
        0.13 + 0.156 * c,
        0.32 * w,
        -0.354 * w,
        0.21 * c,
      )
      foot(0.298 * s, 0.033 * l, 0)
      hand(s * (0.33 + 0.087 * r) + 0.216 * w, 1.294 + 0.368 * s * c, 0.272 + 0.086 * a, 0.42)
      break
    case 12:
      body(0.075 * r, 0.168 + 0.122 * b, 0.254, 0.232 * a, 0.109 * r)
      foot(0.334 * s, 0.018 * l, 0, s * (0.1 + 0.437 * v))
      knee(0.39 * s + 0.763 * s * r, 0.04, 1)
      hand(0.268 * s + 0.077 * a, 0.841 + 0.338 * a * a, 0.369 - 0.097 * s * r, 0.39)
      break
    case 13:
      body(0.128 * snap, 0.15 + 0.137 * hit, 0.278 - 0.229 * a, 0.45 * r, 0.068 * a, 0.111 * v)
      foot(0.21 * s, 0.184 * l, -0.162 * s * r)
      hand(0.391 * s, 1.011 + 0.294 * l, 0.067 - 0.346 * s * r)
      break
    case 14:
      body(0.137 * r, 0.089 + 0.09 * b, 0.24 - 0.13 * r, 0.29 * a, 0.081 * r)
      foot(0.292 * s, 0.084 * at, 0.052 * s, 0.197 * s, 0.511 * at)
      hand(0.32 * s - 0.21 * r, 1.101 + 0.26 * op, 0.318 + 0.184 * s * a, 0.17)
      break
    case 15:
      body(0.138 * w, 0.114 + 0.126 * b, 0.338, 0.421 * c, 0.177 * w)
      foot(0.313 * s, 0.122 * l, 0.122 * c * s)
      hand(s * 0.381 + 0.169 * w, 1.095 + 0.294 * v + 0.167 * s * c, 0.32 + 0.101 * r, 0.49)
      break
    case 16:
      body(-0.121 * a, 0.081 + 0.086 * b, 0.126, 0.486 * a, 0.117 * r)
      foot(s * (0.247 + 0.175 * l), 0.221 * l, 0.224 * l * s * r, 0.163 * s + 0.542 * r, 0.473 * l)
      hand(0.347 * s + 0.185 * a, 1.232 + 0.105 * s * v, 0.19 - 0.279 * s * a)
      break
    case 17:
      body(0.177 * w, 0.099 + 0.088 * b, 0.19 - 0.069 * a, 0.391 * c, 0.183 * w)
      foot(
        ...travel(
          t + (s < 0 ? 2 : 0),
          [
            [0.296 * s, 0],
            [-0.052 * s, 0.286],
            [0.296 * s, 0],
            [0.296 * s, 0],
          ],
          0.181,
        ),
      )
      hand(0.292 * s - 0.274 * s * r, 1.194 + 0.201 * a * s, 0.29 + 0.095 * s, 0.49)
      break
    case 18:
      body(-0.122 * r, 0.091 + 0.066 * a * a, 0.169 - 0.199 * r * r, 0.346 * r, 0.175 * a)
      foot(0.188 * s + 0.087 * s * at, 0.299 * at, -0.074 + 0.535 * at, 0.088 * s, -0.607 * at)
      hand(s * 0.305, 1.339 - 0.301 * at + 0.061 * r, 0.257 + 0.268 * high)
      break
    case 19:
      body(0.171 * a, 0.128 + 0.055 * r, 0.266 - 0.168 * v, -0.427 * a, 0.246 * a)
      foot(s * (0.288 + 0.122 * op), 0.187 * op, 0.064 - 0.358 * op, s * 0.173, 0.748 * op)
      hand(0.306 * s + 0.248 * a, 1.298 - 0.236 * r, 0.341 + 0.216 * r - 0.077 * s * a, 0.607)
      break

    // Pop. Camera-facing shapes, stops and isolations.
    case 20:
      body(0.108 * w, 0.041 + 0.065 * b, 0.065, 0.25 * swing, 0.077 * u, -0.086 * r)
      foot(0.206 * s, 0.065 * l, 0.079 * s)
      hand(0.333 * s, 0.987 + 0.118 * s * u, 0.145 + 0.137 * s * swing, 0.33)
      break
    case 21: {
      const point = 0.5 + 0.5 * side * tanh(4 * w)
      body(-0.157 * f * w, 0.073 + 0.071 * b, 0.067, 0.199 * f * c, 0.243 * f * w)
      foot(0.301 * s, 0.093 * op, 0)
      hand(s * (0.199 + 0.287 * point), 0.977 + 0.873 * point, 0.106 + 0.088 * b, 0.44)
      break
    }
    case 22:
      body(-0.109 * a, 0.103 + 0.06 * b, 0.12, -0.255 * a, 0.136 * r)
      foot(0.219 * s - 0.264 * s * l, 0.373 * l, -0.139 * l, 0.401 * s, 0.51 * l)
      hand(s * (0.234 + 0.427 * op), 1.429 - 0.426 * l, 0.156 + 0.278 * at, 0.81)
      break
    case 23:
      body(0.076 * lock, 0.049 + 0.056 * b, 0.036, 0.245 * a, 0.133 * lock, 0.097 * u)
      foot(0.177 * s, 0.05 * l, 0.168 * s, 0.175 * s)
      hand(0.195 * s - 0.112 * lock, 1.46 + 0.147 * s * snap, 0.222, 0.95)
      break
    case 24: {
      const open = curve(h, 2.9, 0.76)
      body(0.071 * w, 0.041 + 0.045 * b, 0.029, 0.088 * w, 0.097 * c)
      foot(0.163 * s, 0.064 * op, 0.08 * w * s)
      hand(
        (0.053 + 0.556 * open) * s,
        1.329 + 0.068 * hit + 0.21 * open,
        0.391 + 0.091 * b - 0.279 * open,
        0.83,
      )
      break
    }
    case 25:
      body(0.014 * r, 0.093 + 0.031 * b, 0.039 + 0.193 * snap, 0.157 * r, 0.333 * lock)
      foot(0.265 * s, 0, 0)
      hand(0.501 * s - 0.166 * lock, 1.284 + 0.034 * u, 0.201 + 0.171 * s * a, 0.835)
      break
    case 26:
      body(
        0.147 * tanh(3 * (w + c)),
        0.119 + 0.054 * tanh(3 * (w - c)),
        0.241 * w,
        -0.121 * c,
        0.12 * (w + c),
      )
      out.depth = 0.083 * tanh(3 * (c - w))
      foot(0.242 * s, 0, 0.077 * s)
      hand(s * 0.192 + 0.125 * tanh(3 * (w + c)), 0.96 - 0.07 * w, 0.067, 1)
      break
    case 27:
      body(0.068 * a, 0.106 + 0.123 * b, 0.23 + 0.624 * r, 0.162 * w, 0.185 * a, 0.394 * sin(p - 0.524))
      foot(0.299 * s, 0.027 * l, 0)
      hand(0.298 * s, 1.16 + 0.346 * r, 0.167 + 0.286 * r, 0.966)
      break
    case 28:
      body(0.128 * r, 0.032 + 0.032 * b, -0.045, 0.263 * r, 0.167 * a)
      foot(s * (0.075 - 0.089 * at), 0.173 * l, 0.246 * s * r, 0.055 * s, 0.448 * l)
      hand(0.231 * s - 0.119 * r, 0.912 + 0.07 * b, 0.058 - 0.363 * s * r)
      break
    case 29:
      body(0.131 * snap, 0.058 + 0.052 * b, 0.067, -0.298 * snap, 0.178 * lock)
      foot(0.213 * s, 0.088 * at, -0.073 * s)
      hand(s * (0.28 + 0.236 * at), 1.329 + 0.348 * s * lock, 0.195 + 0.183 * s * snap, 0.912)
      break
    case 30: {
      const m = p / 2 - 1.03 * side
      body(0.081 * c, 0.085 + 0.071 * v, 0.133 + 0.21 * w, 0.312 * c, 0.249 * w)
      foot(0.266 * s, 0.091 * l, 0)
      hand(0.413 * s + 0.192 * s * cos(m), 1.372 + 0.456 * sin(m), 0.24 + 0.183 * cos(m), 0.54)
      break
    }
    case 31:
      body(0.108 * w, 0.068 + 0.059 * b, 0.074, 0.18 * w, 0.127 * c)
      foot(0.211 * s, 0.054 * op, 0.174 * s)
      hand(0.218 * s + 0.26 * a, 1.779 + 0.123 * s * a, 0.13 + 0.24 * r, 0.91)
      break
    case 32: {
      const open = 0.5 + 0.5 * tanh(6 * r)
      body(0.109 * w, 0.064 + 0.133 * (1 - open), 0.19 - 0.227 * open, 0.124 * w, 0.132 * c)
      foot(0.177 * s + 0.143 * s * open, 0.06 * a * a, 0.03 * s)
      hand(s * (-0.073 + 0.637 * open), 1.116 + 0.655 * open, 0.366 - 0.257 * open, 0.713)
      break
    }
    case 33:
      body(0.126 * r, 0.058 + 0.056 * b, 0.102, -0.138 * r, 0.112 * a)
      foot(0.261 * s, 0.065 * at, 0.085 * s)
      hand(
        0.403 * s + 0.149 * s * tanh(5 * v),
        1.382 + 0.163 * u + 0.091 * r * s,
        0.271 + 0.061 * v,
        0.965,
      )
      break
    case 34:
      body(0.103 * w, 0.059 + 0.078 * b, 0.093 + 0.09 * c, 0.298 * w, 0.139 * c)
      foot(0.241 * s, 0.046 * l, 0)
      hand(s * (0.36 - 0.286 * r), 1.308 + 0.284 * a, 0.312 + 0.13 * r, 0.78)
      break
    case 35:
      body(-0.106 * r, 0.075 + 0.043 * v, 0.041, 0.19 * r, 0.164 * a)
      foot(0.226 * s - 0.093 * s * at, 0.222 * at, 0.188 * at, 0.241 * s, 0.463 * at)
      knee(s * (0.45 - 0.774 * at), 0, 1)
      hand(s * (0.231 + 0.197 * high), 0.944 + 0.764 * high, 0.181 + 0.16 * high, 0.16)
      break
    case 36: {
      const clap = curve(beat, 0.52, 0.394)
      body(0.14 * r, 0.081 + 0.055 * b, 0.095, 0.139 * r, 0.067 * a)
      foot(0.183 * s + 0.138 * r, 0.154 * op, 0)
      hand(s * (0.441 - 0.401 * clap), 1.077 + 0.417 * clap, 0.248 + 0.163 * clap, 0.38)
      break
    }
    case 37:
      body(0.12 * lock, 0.044 + 0.114 * a * a, 0.032, 0.418 * lock, 0.186 * lock)
      foot(0.271 * s, 0.109 * l, 0.143 * lock * s)
      hand(s * (0.275 + 0.429 * at), 1.388 + 0.314 * s * lock, 0.186 - 0.111 * at, 0.733)
      break
    case 38: {
      const j = jump(0.233, 0.77)
      body(-0.067 * r, 0.048 + 0.135 * hit, 0.075, -0.265 * r, 0.083 * a)
      foot(s * (0.203 + 0.583 * j), j + 0.253 * l, -0.357 * l, s * 0.156, 0.751 * l)
      hand(0.329 * s + 0.168 * a, 1.278 + 2.99 * j - 0.168 * b, 0.193, 0.7)
      break
    }
    case 39: {
      const q = smooth((h - 0.44) / 1.56),
        cl = curve(h, 1.19, 0.92)
      body(0.088 * w, 0.092 - 0.057 * cl + 0.06 * b, 0.059, 0.25 * w, 0.113 * c)
      out.turn = 2 * PI * f * q
      foot(s * (0.234 - 0.147 * cl), 0.101 * op, 0.093 * r * s)
      hand(0.388 * s - 0.218 * s * cl, 1.291 + 0.56 * cl + 0.34 * s * w, 0.276 + 0.17 * w, 0.83)
      break
    }
    // Jazz. Alternating floor marks, lifted lines and turns.
    case 40:
      body(0.136 * a, 0.054 + 0.054 * b, 0.061, 0.253 * w, 0.139 * a)
      foot(
        ...travel(
          t,
          s > 0
            ? [
                [0.201, -0.147],
                [0.201, 0.245],
                [0.201, 0.245],
                [0.201, -0.147],
              ]
            : [
                [-0.208, -0.126],
                [-0.208, -0.126],
                [0.241, 0.326],
                [0.241, 0.326],
              ],
        ),
      )
      hand(0.477 * s - 0.198 * w, 1.231 + 0.229 * s * r, 0.107 - 0.178 * s * c)
      break
    case 41:
      body(0.102 * r, 0.03 + 0.03 * b, -0.081, -0.221 * r, 0.104 * r)
      foot(0.096 * s, 0.186 * l, 0.31 * s * r, 0.188 * s, 0.64 * l)
      hand(0.306 * s, 0.909 + 0.189 * high, -0.119 - 0.331 * r * s)
      break
    case 42: {
      const q = smooth(half / 0.65) + smooth((half - 1.13) / 0.67) - 1,
        d = h < 2 ? 1 : -1
      const j = 0.102 * curve(half, 0.93, 0.37)
      const lead = s === d
      out.jump = j
      const step = curve(half, lead ? 0.34 : 1.47, 0.331)
      body(d * q * 0.209, 0.056 + 0.057 * b, 0.046, 0.192 * w, 0.097 * r)
      foot(
        s * (0.185 - 0.083 * curve(half, 0.93, 0.61)) +
          d * (0.418 * smooth((half - (lead ? 0 : 1.13)) / 0.67) - 0.209),
        j + 0.102 * step,
        0.02 * s,
        0.193 * s,
        0.36 * step,
      )
      hand(0.709 * s, 1.328 + 0.194 * w * s + j, 0.165)
      break
    }
    case 43: {
      const q = half < 1 ? half * 2 : 1 + half
      body(0.131 * w, 0.058 + 0.048 * v, 0.091, 0.304 * c, 0.103 * w)
      foot(
        ...travel(
          q + (h >= 2 ? 3 : 0),
          s > 0
            ? [
                [0.274, 0],
                [-0.073, -0.222],
                [-0.073, -0.222],
                [0.216, 0.187],
                [0.216, 0.187],
                [0.274, 0],
              ]
            : [
                [-0.216, 0.187],
                [-0.216, 0.187],
                [-0.274, 0],
                [-0.274, 0],
                [0.073, -0.222],
                [0.073, -0.222],
              ],
          0.116,
        ),
      )
      hand(0.416 * s + 0.152 * c, 1.22 + 0.229 * s * w, 0.2 + 0.12 * r * s)
      break
    }
    case 44: {
      const q = l * l
      body(-0.114 * a, 0.05 + 0.049 * b, -0.095 * a * a, 0.14 * a, 0.101 * a)
      foot(0.161 * s, 0.891 * q, 0.759 * q, s * 0.12, -1.12 * q)
      hand(s * 0.786, 1.397 + 0.064 * u, 0.04)
      break
    }
    case 45: {
      const q = high * high
      body(0.153 * r, 0.052 + 0.068 * a * a, -0.17 * r * r, 0.244 * a, 0.174 * r)
      foot(0.175 * s + 0.515 * a * q, 1.14 * q, 0.642 * q, 0.29 * s, -1.063 * q)
      hand(0.674 * s, 1.382 + 0.421 * at, 0.026)
      break
    }
    case 46:
      body(0.126 * r, 0.079 + 0.048 * b, 0.142 + 0.129 * w, -0.334 * r, 0.178 * r)
      foot(0.211 * s, 0.123 * l, 0.362 * w * (s > 0 ? 1 : -0.21), 0.241 * s, 0.187 * op)
      hand(s * 0.329 + 0.098 * a, 1.172 + 0.226 * r * s, 0.183 + 0.263 * w * s, 0.44)
      break
    case 47: {
      const q = curve(leg, 0.32, 0.295) + 0.7 * curve(leg, 0.881, 0.25)
      body(0.092 * a, 0.069 + 0.065 * b, 0.109, 0.301 * r, 0.122 * a)
      foot(s * (0.175 + 0.146 * op), 0.119 * q, 0.193 * op - 0.127 * q, 0.23 * s, 0.612 * q)
      hand(0.539 * s - 0.183 * a, 1.354 + 0.276 * r * s, 0.071 + 0.158 * a)
      break
    }
    case 48: {
      const dir = h < 2 ? 1 : -1
      const stage = half * 2
      const x = s === dir ? [-0.035, 0.251, 0.251, 0.412, 0.412] : [-0.412, -0.412, 0.052, 0.052, 0.035]
      const z = s === dir ? [0, 0.069, 0.069, 0, 0] : [0, 0, -0.178, -0.178, 0]
      const path = x.map((n, i) => [n * dir, z[i]])
      body(-0.225 * c, 0.066 + 0.056 * b, 0.081, 0.251 * a, -0.115 * c)
      foot(...travel(stage, path))
      hand(0.607 * s, 1.137 + 0.259 * r, 0.187)
      break
    }
    case 49:
      body(0.094 * a, 0.052 + 0.062 * b, 0.057, 0.215 * a, 0.081 * r)
      out.turn = f * PI * (smooth((h - 0.51) / 0.88) + smooth((h - 2.51) / 0.88))
      foot(s * 0.154, 0.127 * op, 0.219 * r * s, 0.136 * s, 0.396 * l)
      hand(s * (0.532 - 0.227 * b), 1.286 + 0.309 * r * s, 0.194 + 0.221 * b)
      break
    case 50: {
      const q = smooth((h - 0.41) / 0.51) * (1 - smooth((h - 2.7) / 0.777))
      body(-f * 0.075 * q, 0.048 + 0.137 * curve(h, 0.34, 0.312), 0.015, 0.231 * w, -0.035 * w)
      out.turn = f * 4 * PI * smooth((h - 0.496) / 2.579)
      foot((0.253 - 0.224 * q) * s, side > 0 ? 0.456 * q : 0.035 * q, 0.1 * q, 0.852 * s * q, 0.872 * q)
      knee(s * 1.34, 0, 0.244)
      hand(s * (0.748 - 0.544 * q), 1.393 + 0.259 * side * q, 0.073 + 0.303 * q, 0.88)
      break
    }
    case 51:
      body(0.131 * w, 0.041 + 0.032 * b, 0.04, 0.157 * a, 0.03 * r)
      out.turn = f * (p - 0.138 * u)
      foot(0.111 * s, 0.096 * l + 0.037 * b, 0.137 * r * s, 0.214 * s, 0.379 * b)
      hand(s * (0.199 + 0.511 * b), 1.381 + 0.098 * r, 0.379 - 0.229 * b, 0.641)
      break
    case 52:
      body(0.124 * r, 0.069 + 0.054 * b, -0.067, 0.13 * a, 0.178 * r)
      foot(0.286 * s, 0.06 * l, 0)
      hand(
        s * (0.542 + 0.047 * swing),
        1.496 + 0.255 * s * a + 0.057 * cos(double),
        0.19 + 0.076 * swing,
        0.61,
      )
      break
    case 53: {
      const j = 0.194 * curve(half, 1.065, 0.478)
      out.jump = j
      const kick = side > 0 ? curve(half, 0.761, 0.43) : curve(half, 1.368, 0.46)
      body(0.082 * a, 0.074 + 0.116 * hit, -0.103 * a * a, 0.214 * r, 0.174 * a)
      foot(
        0.143 * s,
        j + kick * (side > 0 ? 0.492 : 0.823),
        kick * (side > 0 ? 0.206 : 0.72),
        0.211 * s,
        -0.967 * kick,
      )
      hand(s * 0.535, 1.232 + j * 2 + 0.279 * s * a, 0.095)
      break
    }
    case 54: {
      const q = a * a
      body(0.034 * a, 0.041 + 0.064 * b, 0.026, -0.207 * r, 0.039 * a)
      out.turn = 2 * PI * f * smooth((half - 0.393) / 1.191)
      foot(0.091 * s, 0.036 * q, 0.064 * s * r, 0.27 * s, 0.324 * q)
      hand(0.131 * s, 1.764 + 0.161 * q, 0.105 + 0.221 * b)
      break
    }
    case 55: {
      const j = 0.343 * curve(half, 0.943, 0.522)
      out.jump = j
      const q = j / 0.343
      body(0.101 * a, 0.076 + 0.138 * curve(half, 1.584, 0.35), -0.12 * q, 0.178 * a, 0.142 * a)
      foot(
        s * (0.175 + 0.211 * q),
        j + q * (side > 0 ? 0.434 : 0.611),
        side > 0 ? 0.314 * q : -0.431 * q,
        s * 0.25,
        0.899 * q,
      )
      hand(0.56 * s, 1.124 + q * (0.496 + 0.414 * side), 0.084 + 0.131 * r)
      break
    }
    case 56: {
      const q = 0.5 + 0.5 * r
      body(0.035 * w, 0.059 + 0.328 * q, -0.04 + 0.119 * q, 0.074 * a, 0.071 * w)
      foot(0.424 * s, 0, 0, 0.727 * s)
      knee(1.1 * s, 0, 0.361)
      hand(s * (0.13 + 0.598 * abs(a)), 1.83 - 1.182 * q, 0.222 + 0.1 * r, 0.36)
      break
    }
    case 57: {
      const q = l * l
      body(-0.128 * a, 0.052 + 0.041 * b, 0.022, 0.111 * r, 0.727 * a)
      foot(s * (0.197 + 0.59 * q), 1.189 * q, 0.125 * q, 0.427 * s, -0.252 * q)
      hand(0.548 * s - 0.328 * a, 1.346 + 0.629 * s * a, 0.108)
      break
    }
    case 58: {
      const q = h <= 1.5 ? 2 * h : h <= 3 ? 3 + (h - 1.5) * 2 : 6 + (h - 3) * 2
      body(0.193 * w, 0.074 + 0.069 * b, 0.161, 0.257 * c, 0.091 * r)
      foot(
        ...travel(
          q,
          s > 0
            ? [
                [0.201, 0],
                [0.371, 0.078],
                [0.371, 0.078],
                [0.424, 0],
                [0.424, 0],
                [0.121, 0],
                [0.121, 0],
                [0.201, 0],
              ]
            : [
                [-0.199, 0.061],
                [-0.199, 0.061],
                [0.081, 0],
                [0.081, 0],
                [-0.127, 0.105],
                [-0.127, 0.105],
                [-0.256, -0.234],
                [-0.256, -0.234],
              ],
          0.118,
        ),
      )
      hand(0.386 * s + 0.119 * w, 1.118 + 0.198 * r * s, 0.246 + 0.206 * a * s)
      break
    }
    case 59: {
      body(-0.239 * c, 0.113 + 0.072 * b, -0.104, 0.187 * c, 0.323 * w)
      const x =
        s === 1
          ? smooth(h / 0.62) - smooth((h - 2.559) / 1.28)
          : smooth((h - 0.559) / 1.28) - smooth((h - 2) / 0.62)
      foot(0.147 * s + 0.425 * (x - 0.5), 0.041 * op, 0.052 * s, 0.312 * s, 0.164 * l)
      hand(0.617 * s - 0.172 * w, 1.392 + 0.364 * s * w, 0.182)
      break
    }
    // Concert rock. Air instruments and large physical accents.
    case 60:
      body(0.061 * a, 0.148 + 0.092 * b, 0.507 + 0.517 * r, 0.117 * a, 0.089 * a, 0.477 * cos(p - 0.411))
      foot(0.384 * s, 0, 0.148 * s)
      hand(0.334 * s, 1.084 - 0.363 * r, 0.334 + 0.181 * r, 0.177)
      break
    case 61:
      body(0.123 * w, 0.181 + 0.054 * b, 0.278 + 0.194 * r, -0.32 * f, 0.174 * w, 0.242 * u)
      foot(0.383 * s, 0.073 * high, 0.207 * side)
      if (side === 1) hand(s * (0.489 + 0.107 * a), 1.274 + 0.132 * r, 0.314)
      else hand(-0.074 * f, 1.003 + 0.216 * swing, 0.312, 0.65)
      break
    case 62: {
      const q = smooth(h / 0.836) * (1 - smooth((h - 2.846) / 1.154))
      body(0.085 * w, 0, 0.184 - 0.81 * q, 0.37 * w, 0.129 * a, 0.151 * r)
      ground(0.832 - 0.36 * q, -0.158 + q * (0.313 - 0.129 * c))
      foot(0.326 * s, 0, out.depth - 0.393 * q, 0.229 * s, 0.161 * q)
      knee(0.507 * s, -q, 1)
      hand(0.559 * s, 1.084 + 0.317 * q + 0.194 * a * s, 0.188 + 0.116 * r)
      break
    }
    case 63:
      body(0.104 * r, 0.174 + 0.066 * b, 0.177 + 0.214 * a, 0.235 * f, 0.192 * r)
      foot(0.407 * s, 0, 0.158 * side)
      if (side > 0) hand(0.212 * s + 0.569 * f * a, 1.327 + 0.604 * r, 0.241 + 0.149 * r)
      else hand(0.509 * s, 1.137 + 0.114 * a, 0.283)
      break
    case 64:
      body(-0.086 * a, 0.387 + 0.067 * b, 0.348, 0.15 * a, 0.113 * r)
      foot(0.226 * s, 0.219 * l, 0.674 * l - 0.087, 0.191 * s, -0.798 * l)
      hand(0.339 * s + 0.128 * f, 1.008 + 0.113 * s * a, 0.401 + 0.151 * side, 0.46)
      break
    case 65: {
      const j = jump(0.291, 0.81)
      body(0.067 * a, 0.072 + 0.171 * hit, 0.159, -0.469 * a, 0.17 * a)
      foot(0.205 * s, j + 0.231 * l, 0.503 * a * s, s * 0.21, -0.426 * l)
      hand(0.393 * s, 1.272 + 0.456 * op + j, 0.11 + 0.283 * l)
      break
    }
    case 66:
      body(0.134 * r, 0.092 + 0.132 * b, 0.174, -0.208 * f, 0.242 * r, 0.15 * v)
      foot(0.316 * s, 0.144 * op, -0.214 * op)
      hand(0.329 * s, side > 0 ? 1.597 - 0.339 * v : 1.079 + 0.116 * r, 0.281 + 0.129 * s * a, 0.315)
      break
    case 67: {
      const j = jump(0.317, 0.762, 0.474)
      body(0.058 * r, 0.026 + 0.197 * hit, 0.102 + 0.088 * b, 0.126 * r, 0.097 * a)
      foot(0.157 * s, j + 0.139 * op, -0.21 * op, 0.177 * s, 0.387 * op)
      hand(s * (0.263 + 0.639 * j), 1.273 + j * 2.473, 0.202, 0.66)
      break
    }
    case 68:
      body(0.128 * w, 0.267 + 0.073 * b, 0.238 + 0.189 * r, 0.165 * w, 0.096 * a, 0.144 * u)
      foot(0.345 * s, 0.067 * at, 0.087 * s)
      hand(s * (0.317 + 0.263 * at), 1.112 + 0.362 * s * a + 0.143 * hit, 0.431 - 0.126 * s * a, 0.604)
      break
    case 69:
      body(0.171 * lock, 0.178 + 0.137 * hit, -0.224 + 0.236 * b, 0.354 * r, 0.12 * lock, -0.157 * a)
      foot(0.487 * s, 0, 0.114 * s, 0.451 * s)
      hand(0.512 * s, 0.933 + 0.247 * b, 0.24 - 0.187 * r * s, 0.181)
      break
    case 70:
      body(0.135 * w, 0.141 + 0.063 * b, -0.293 + 0.251 * c, -0.318 * f, 0.224 * w, 0.183 * a)
      foot(0.337 * s, 0.051 * l, 0.231 * side, 0.264 * s)
      hand(s * (0.36 + 0.126 * side), 1.292 + 0.236 * side + 0.077 * u, 0.182 + 0.084 * r, 0.727)
      break
    case 71:
      body(0.121 * w, 0.133 + 0.101 * b, 0.39 + 0.501 * a, 0.446 * r, 0.468 * r, 0.363 * a)
      foot(0.392 * s, 0, 0.03 * s)
      hand(0.315 * s + 0.203 * r, 0.884 - 0.174 * a, 0.219 + 0.171 * a)
      break
    case 72: {
      const q = curve(leg, 0.302, 0.29) + curve(leg, 0.812, 0.251)
      body(-0.127 * a, 0.076 + 0.079 * b, -0.213, 0.236 * r, 0.186 * a)
      foot(s * (0.204 + 0.246 * q), 0.473 * q, 0.482 * q, 0.139 * s, -0.517 * q)
      hand(0.531 * s, 1.21 + 0.436 * op, 0.175 - 0.186 * l)
      break
    }
    case 73:
      body(0.164 * a, 0.073 + 0.086 * b, -0.106, 0.145 * a, 0.214 * a)
      foot(0.339 * s, 0.066 * op, 0)
      hand(s * (0.049 + 0.561 * (1 - b)) - 0.175 * a, 1.886 - 0.417 * (1 - b), 0.155, 0.711)
      break
    case 74:
      body(0.143 * r, 0.219 + 0.091 * b, 0.316 + 0.134 * a, -0.215 * f, 0.081 * r, 0.189 * v)
      foot(0.357 * s, 0.083 * at, 0.214 * s, 0.28 * s)
      hand(
        s * (0.392 + 0.175 * side) + 0.085 * w,
        1.07 + 0.101 * side + 0.071 * swing,
        0.363 + 0.072 * r,
        0.52,
      )
      break
    case 75:
      body(-0.119 * a, 0.093 + 0.077 * b, 0.157, 0.404 * a, 0.144 * a, 0.161 * hit)
      foot(0.244 * s, 0.462 * l, 0.239 * l, 0.211 * s, 0.391 * l)
      hand(0.274 * s, 1.212 + 0.349 * op, 0.167 - 0.415 * s * a, 0.27)
      break
    case 76:
      body(0.176 * w, 0.133 + 0.062 * b, 0.371 - 0.192 * r, 0.333 * w, 0.164 * w)
      foot(0.214 * s - 0.171 * c, 0.161 * op, 0.237 * s * r, 0.262 * s, 0.466 * op)
      hand(s * 0.338 + 0.176 * f, 1.079 + 0.119 * s * r, 0.297 + 0.083 * u, 0.76)
      break
    case 77:
      body(0.187 * w, 0.058 + 0.054 * b, -0.088, 0.217 * c, 0.342 * w)
      foot(0.361 * s, 0.079 * l, 0)
      hand(0.198 * s - 0.391 * w, 1.924 - 0.157 * abs(w), 0.141, 0.509)
      break
    case 78: {
      const j = 0.413 * curve(half, 0.99, 0.52)
      out.jump = j
      body(0.079 * a, 0.061 + 0.211 * curve(half, 0.391, 0.371), 0.145 - 0.172 * j, 0.291 * a, 0.113 * a)
      foot(s * (0.201 + 1.082 * j), j * 2.04, -1.191 * j, 0.321 * s, j * 2.58)
      hand(0.427 * s + 0.193 * f, 1.103 + j * (1.494 + 1.11 * side), 0.287)
      break
    }
    case 79: {
      const q = smooth((h - 0.461) / 0.379) * (1 - smooth((h - 2.946) / 1.054))
      body(0.167 * f * q, 0.089 + 0.193 * q, 0.083 + 0.491 * q, 0.197 * f, 0.313 * f * q, 0.121 * v)
      foot((0.227 + 0.197 * q) * s, 0.092 * l, -0.214 * side)
      hand(0.417 * s, side > 0 ? 1.841 - 1.148 * q : 1.08 + 0.116 * v, 0.373 + 0.093 * r)
      break
    }
    // Breaking. Toprock, get-downs, support changes, freezes and rotations.
    case 80:
      body(0.159 * a, 0.087 + 0.096 * b, 0.191, 0.439 * r, 0.134 * a)
      foot(
        ...travel(
          t + (s < 0 ? 2 : 0),
          [
            [0.226 * s, -0.146],
            [-0.141 * s, 0.341],
            [0.226 * s, -0.146],
            [0.226 * s, -0.146],
          ],
          0.172,
        ),
      )
      hand(s * (0.672 - 0.662 * r * r), 1.25 + 0.19 * a * s, 0.36 - 0.232 * a * a, 0.37)
      break
    case 81:
      body(0.147 * r, 0.116 + 0.065 * b, 0.17, -0.382 * w, 0.113 * r)
      foot(
        ...travel(
          t + (s < 0 ? 2 : 0),
          [
            [0.183 * s, 0.036],
            [0.356 * s, -0.318],
            [0.183 * s, 0.036],
            [0.183 * s, 0.036],
          ],
          0.193,
        ),
      )
      hand(0.463 * s + 0.186 * c, 1.028 + 0.34 * l, 0.181 - 0.309 * s * a)
      break
    case 82: {
      const q = curve(leg, 0.502, 0.469),
        step = curve(leg, 1.328, 0.315)
      body(0.087 * r, 0.086 + 0.14 * b, 0.104 - 0.164 * a * a, 0.317 * r, 0.125 * a)
      foot(
        s * (0.207 - 0.263 * step),
        0.393 * q + 0.044 * step,
        0.511 * q + 0.239 * step,
        0.164 * s,
        -0.671 * q,
      )
      hand(0.388 * s + 0.199 * r, 1.099 + 0.227 * a * s, 0.138 + 0.353 * op)
      break
    }
    case 83:
      body(0.143 * a, 0.093 + 0.111 * b, 0.237, 0.511 * a, 0.185 * r)
      foot(s * (0.222 + 0.231 * op), 0.188 * l, 0.268 * s * r, 0.204 * s + 0.379 * a, 0.289 * l)
      hand(0.414 * s - 0.281 * a, 1.202 + 0.365 * at, 0.195 + 0.069 * u, 0.486)
      break
    case 84:
      body(0.224 * w, 0.121 + 0.078 * v, 0.12 + 0.118 * a, -0.313 * c, 0.239 * w)
      foot(s * (0.229 + 0.217 * lift(s * w)), 0.157 * l, 0.162 * op, 0.297 * s)
      hand(0.44 * s + 0.323 * w, 1.061 + 0.483 * op, 0.188 + 0.152 * r * s)
      break
    case 85:
    case 86:
    case 87: {
      const type = id - 121,
        q = smooth((h - 0.37) / 0.947) * (1 - smooth((h - 2.74) / 1.227))
      const d = side > 0
      body(
        0.071 * f * q,
        0,
        (type === 1 ? 0.54 : 1.085) * q + 0.065,
        0.169 * a,
        0.225 * f * q,
        -0.426 * q,
      )
      ground(0.863 - (type === 1 ? 0.422 : 0.53) * q, -0.034)
      out.turn =
        f * (type === 0 ? 0.92 * q : type === 2 ? 2 * PI * smooth((h - 0.78) / 2.35) : 0.146 * a)
      const x = type === 0 ? (d ? -0.119 : 0.162) : type === 1 ? (d ? 0.218 : 0.286) : d ? 0.627 : -0.133
      foot(
        s * (0.244 + (x - 0.244) * q),
        0.11 * op * (1 - q) + 0.04 * q,
        0.064 * s + q * (d ? (type === 2 ? 0.348 : 0.36) : -0.401),
        0.21 * s,
        0.432 * q * (d ? 0 : 1),
      )
      knee(0.47 * s, d ? q : -q, 1)
      if (!d && type !== 1) {
        hand(0.437 * s, 1.258 - 1.143 * q, 0.157 + 0.247 * q, 0.546)
        out.support = q
      } else hand(0.521 * s, 1.218 + 0.134 * a - 0.179 * q, 0.27 - 0.174 * q)
      break
    }
    case 88:
    case 89: {
      const six = id === 124
      const angle = (six ? p * 0.5 : p) * f
      const path = six
        ? [
            [0.236, 0.269],
            [0.542, 0.388],
            [0.137, 0.683],
            [-0.113, 0.415],
            [0.291, 0.184],
            [0.282, 0.174],
          ]
        : [
            [0.219, 0.264],
            [0.586, 0.544],
            [0.05, 0.714],
          ]
      const n = (h * (six ? 1.5 : 1.5) + (s < 0 ? path.length / 2 : 0)) % path.length
      const [x, y, z] = travel(n, path, 0.146)
      body(
        0.085 * sin(angle),
        0,
        -0.967 + 0.115 * cos(angle * 2),
        0.112 * sin(angle),
        0.087 * cos(angle),
        0.672,
      )
      ground(0.339 + 0.058 * sin(3 * angle) ** 2)
      foot(x * s, y, z, 0.33 * s, -0.398)
      knee(0.425 * s, 1, 0.186)
      const lifted = lift(s * sin(angle))
      palm(0.381 * s, -0.439, 0.1 + 0.158 * lifted ** 2)
      out.turn = angle
      break
    }
    case 90: {
      const q = l * l
      body(0.111 * a, 0, -1.025 + 0.175 * r, 0.366 * a, 0.242 * a, 0.579)
      ground(0.274 + 0.091 * a * a)
      foot(s * (0.239 - 0.491 * q), 0.234 * q, 0.288 + 0.495 * q, 0.218 * s, -0.427 * q)
      knee(s * 0.412, 1, 0.247)
      if (op > 0) hand(s * (0.357 + 0.167 * op), 0.109 + 0.869 * op, -0.393 + 0.629 * op, 0.739)
      else palm(0.357 * s, -0.393, 0.109)
      out.turn = -0.446 * a
      break
    }
    case 91: {
      const q = 0.5 + 0.5 * a
      body(0.041 * r, 0, -1.097 + 0.134 * a, 0.147 * r, 0.048 * r, 0.694)
      ground(0.301 + 0.152 * q)
      foot(s * (0.167 + 0.249 * q), 0.135 * q, 0.268 + 0.442 * q, 0.119 * s, -0.378 * q)
      knee(0.273 * s, 1, 0.053)
      palm(0.333 * s, -0.49, 0.087)
      break
    }
    case 92: {
      const sweep = p * f
      body(0.043 * r, 0, 0.389 + 0.141 * r, 0.139 * a, -0.134 * r, -0.162)
      ground(0.414 + 0.075 * b)
      if (side > 0) {
        foot(0.765 * sin(sweep), 0.053, 0.737 * cos(sweep), s * 0.18, -0.256)
        knee(0.223 * s, 1, 0.082)
      } else {
        const hop = lift(-f * a) ** 4
        foot(0.201 * s, 0.286 * hop, 0.07, 0.188 * s, 0.39 * hop)
        knee(0.954 * s, 0.31, 0.614)
      }
      const skip = lift(s * sin(sweep)) ** 4 * lift(cos(sweep))
      hand(0.404 * s, 0.29 + 0.773 * skip, 0.434, 0.27)
      break
    }
    case 93:
      body(0.104 * r, 0, -0.865 + 0.095 * a, 0.218 * r, 0.104 * r, 0.582)
      ground(0.298 + 0.072 * b)
      foot(s * (0.351 + 0.167 * a), 0.154 * at, 0.429 + 0.231 * r * s, 0.222 * s, -0.313 * at)
      knee(s * 0.524, 1, 0.136)
      palm(0.354 * s, -0.368, 0.1)
      out.turn = 0.581 * a
      break
    case 94: {
      const q = 0.5 + 0.5 * lock
      body(0.112 * f * r, 0, -0.923, 0.199 * f, 0.167 * a, 0.54)
      ground(0.31 + 0.067 * b)
      foot(
        side > 0 ? s * (0.296 - 0.447 * q) : s * 0.163,
        side > 0 ? 0.162 * q : 0.312,
        0.298 + (side > 0 ? 0.433 * q : 0.114),
        s * 0.421,
        side > 0 ? -0.475 : 0.15,
      )
      knee(s * 0.766, 1, 0.231)
      if (side > 0) palm(0.294 * s, -0.428, 0.105)
      else hand(s * 0.261, 0.671 + 0.229 * a, 0.328, 0.692)
      break
    }
    case 95: {
      const pulse = 0.5 + 0.5 * tanh(4 * w)
      body(0.043 * f, 0, 2.277, 0.227 * f, 0.31 * f, -0.481)
      ground(0.568 + 0.027 * b, -0.174)
      foot(
        side > 0 ? s * (0.446 + 0.251 * pulse) : s * 0.249,
        side > 0 ? 0.839 + 0.265 * pulse : 0.934,
        side > 0 ? -0.269 : 0.104,
        0.283 * s,
        0.674,
      )
      knee(0.221 * s, 0, 0.761)
      palm(0.315 * s, 0.121, 0.116)
      out.turn = 0.843 * f
      break
    }
    case 96: {
      body(-0.1 * f, 0, -2.148, 0.278 * f, -0.203 * f, 0.301)
      ground(0.537 + 0.018 * b, 0.112)
      foot(s * 0.294, side > 0 ? 0.012 : 0.516 + 0.436 * w, 0.521, 0.262 * s, -0.481)
      knee(0.46 * s, 1, 0.131)
      if (side === -1) palm(0.379 * s, -0.269, 0.103)
      else hand(s * 0.398, 0.762 + 0.087 * a, -0.036, 0.324)
      out.turn = -0.733 * f
      break
    }
    case 97: {
      const q = 0.5 + 0.5 * r
      body(0, 0, -1.608 - 0.126 * q, 0, 0.049 * r, 0.32)
      ground(0.211 + 0.081 * q, 0.189)
      foot(
        s * (0.481 - 0.331 * q),
        0.389 + 0.248 * q + 0.113 * s * a,
        0.721 - 0.442 * q,
        0.216 * s,
        -0.479,
      )
      knee(s * 0.441, 1, 0.128)
      hand(s * (0.561 - 0.341 * q), 0.184 + 0.351 * q, -0.274 + 0.13 * q, 0.48)
      out.turn = f * (2 * p - 0.36 * a)
      break
    }
    case 98: {
      body(0.065 * a, 0, -1.837 + 0.17 * r, 0.073 * r, 0.481 * a, 0.297)
      ground(0.343 + 0.067 * b, 0.144)
      foot(s * (0.729 - 0.219 * high), 0.541 + 0.438 * s * r, 0.279 + 0.091 * s * a, 0.236 * s, -0.475)
      knee(s * 0.397, 1, 0.327)
      palm(0.387 * s, -0.272, 0.107 + 0.357 * at)
      out.turn = f * p
      break
    }
    case 99: {
      body(0.035 * r, 0, PI - 0.076 * a, 0.176 * r, 0.117 * a, -0.177)
      ground(0.989 + 0.008 * b)
      foot(s * (0.476 + 0.241 * side * r), 1.402 - 0.293 * side * r, 0.174 * s * a, s * 0.17, 2.781)
      knee(0.583 * s, 0.33, -0.917)
      palm(0.254 * s, 0.032, 0.076)
      out.turn = f * (p / 2 - 0.295 * a)
      break
    }
    // Four-beat exchanges. Plant one foot during each transfer and mirror the caller.
    case 100: {
      // Pull a hand to the sternum and present it to the opposite crew.
      const offer = lift(side * r) ** 2
      body(
        0.127 * f * r,
        0.078 + 0.065 * b,
        0.089 + 0.139 * hit,
        -0.418 * f * r,
        0.119 * f * a,
        -0.113 * hit,
      )
      foot(s * (0.247 + 0.096 * l), 0.097 * l, 0.145 * l, s * 0.18, 0.28 * l)
      hand(
        s * (0.263 + 0.243 * offer - 0.181 * high),
        1.224 + 0.155 * offer + 0.083 * a,
        0.234 + 0.398 * offer,
        0.53 * high,
      )
      break
    }
    case 101: {
      // Retreat onto the heel while both elbows pull back.
      const pull = 0.5 + 0.5 * tanh(2.86 * a)
      body(-0.103 * r, 0.125 + 0.059 * v, 0.295 - 0.483 * pull, 0.232 * w, 0.131 * r, 0.213 * pull)
      foot(s * 0.215, 0.146 * l, 0.288 * l - 0.103 * op, 0.227 * s, -0.391 * l)
      hand(
        s * (0.213 + 0.214 * pull),
        1.237 - 0.236 * pull + 0.083 * side * c,
        0.608 - 0.539 * pull,
        0.69 * pull,
      )
      break
    }
    case 102: {
      // Catch low at the knees, sweep up and stop sharply on beat four.
      const down = (0.5 + 0.5 * c) ** 2,
        catchBeat = curve(h, 3, 0.36)
      body(0.129 * a, 0.052 + 0.275 * down, 0.037 + 0.407 * down, -0.26 * r, 0.152 * a, 0.22 * catchBeat)
      foot(s * (0.296 + 0.154 * l), 0.086 * l, 0.023 * r, 0.245 * s)
      hand(
        s * (0.159 + 0.35 * (1 - down) - 0.209 * catchBeat),
        1.525 - 0.944 * down + 0.253 * catchBeat,
        0.346 + 0.073 * u,
        0.36,
      )
      break
    }
    case 103: {
      // A broad overhead circle with one hand while the other marks time.
      const reach = 0.5 + 0.5 * side * w
      body(0.136 * w, 0.077 + 0.064 * b, 0.081 + 0.121 * c, 0.38 * f * c, 0.273 * w, -0.102 * c)
      foot(s * (0.184 + 0.088 * l), 0.162 * l, 0.103 * op, s * (0.143 + 0.412 * op), 0.17 * l)
      hand(
        s * (0.374 + 0.269 * c - 0.216 * reach),
        1.023 + 0.814 * reach,
        0.273 + 0.152 * sin(0.5 * p + side),
        0.477 * reach,
      )
      break
    }
    case 104: {
      // Two diagonals with a guard and a quick duck.
      const cross = lift(s * lock),
        duck = curve(h, 2.5, 0.52)
      body(-0.096 * r, 0.09 + 0.166 * duck, 0.138 + 0.202 * duck, -0.49 * lock, 0.122 * u, 0.095 * hit)
      foot(s * 0.286, 0.076 * l, 0.093 * side, 0.109 * s + 0.181 * lock, 0.282 * l)
      hand(
        s * (0.154 - 0.284 * cross),
        1.352 + 0.158 * high - 0.221 * duck,
        0.184 + 0.447 * cross,
        0.356 * cross,
      )
      break
    }
    case 105: {
      // Cross one knee forward, open back out and cut both hands across the waist.
      const drive = l * l,
        open = high * high
      body(
        -0.104 * a,
        0.152 - 0.065 * abs(a),
        0.167 - 0.147 * abs(a),
        0.465 * a,
        -0.118 * a,
        -0.146 * hit,
      )
      foot(
        s * (0.24 - 0.256 * drive),
        0.307 * drive,
        0.347 * drive - 0.078 * op,
        0.16 * s - 0.281 * a,
        0.414 * drive,
      )
      hand(s * (0.203 + 0.317 * open) - 0.231 * a, 1.133 + 0.288 * s * r, 0.319 + 0.142 * op, 0.46 * l)
      break
    }
    case 106: {
      // Side rock with alternating temple taps, then lift both arms.
      const both = curve(h, 3, 0.85),
        sal = lift(s * r) ** 2
      body(0.168 * w, 0.081 + 0.092 * b, 0.101 - 0.185 * both, 0.301 * c, 0.15 * w, 0.203 * hit)
      foot(s * (0.246 + 0.132 * l), 0.074 * l, 0.081 * op, 0.22 * s, 0.151 * l)
      hand(
        s * (0.355 - 0.222 * sal + 0.226 * both),
        1.03 + 0.528 * sal + 0.348 * both,
        0.118 + 0.166 * op,
        0.47 + 0.31 * sal,
      )
      break
    }
    case 107: {
      // Two high steps, a wide squat, then a held diagonal on the last accent.
      const dip = curve(h, 2, 0.81),
        finish = curve(h, 3.2, 0.797),
        liftK = l * l * (1 - finish)
      body(
        0.093 * r,
        0.061 + 0.221 * dip,
        0.133 + 0.287 * dip,
        -0.242 * lock,
        0.155 * f * finish,
        0.147 * hit,
      )
      foot(s * (0.226 + 0.106 * dip), 0.24 * liftK, 0.084 * liftK, s * 0.188, 0.212 * liftK)
      hand(
        s * (0.286 + 0.263 * finish),
        1.241 - 0.455 * dip + 0.174 * op + 0.55 * side * finish,
        0.38 - 0.222 * finish,
        0.476 * hit,
      )
      break
    }
  }
  return out
}
