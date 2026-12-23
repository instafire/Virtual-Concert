// Night Shift. Render an eight-bar, seamless 96 BPM instrumental for Mic Relay.
// Only Node.js and FFmpeg are needed to regenerate the packaged MP3.
const { spawnSync } = require('node:child_process')
const rate = 44100,
  beat = 60 / 96,
  length = 20 * rate
const stereo = new Float32Array(length * 2)
let seed = 100803
const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
const sine = (x) => Math.sin(Math.PI * 2 * x),
  hz = (k) => 440 * 2 ** ((k - 69) / 12)
const { exp, min, max } = Math
function note(start, duration, sample, pan = 0) {
  const at = Math.round(start * beat * rate)
  for (let i = 0; i < duration * rate; i++) {
    const t = i / rate,
      y = sample(t) * min(1, (duration - t) * 160)
    const j = 2 * ((at + i) % length)
    stereo[j] += y * (1 - pan)
    stereo[j + 1] += y * (1 + pan)
  }
}
function drum(at, amp) {
  note(
    at,
    0.46,
    (t) =>
      amp *
      (sine(49 * t + 3.1 * (1 - exp(-56 * t))) * exp(-10.5 * t) +
        0.22 * (random() - 0.5) * exp(-260 * t)),
  )
}
function bass(at, key, dur) {
  const f = hz(key)
  note(at, beat * dur, (t) => {
    const ph = f * t + 0.22 * (1 - exp(-60 * t))
    return (
      0.46 *
      Math.tanh(1.38 * sine(ph) + 0.28 * sine(2 * ph) + 0.112 * sine(3 * ph)) *
      min(1, t * 38) *
      exp(-1.6 * t)
    )
  })
}
function hat(at, amp, duration, pan) {
  let last = 0
  note(
    at,
    duration,
    (t) => {
      const v = random() - 0.5,
        h = v - last
      last = v
      return amp * h * exp((-5 * t) / duration)
    },
    pan,
  )
}
for (let bar = 0; bar < 8; bar++) {
  const at = bar * 4,
    root = [29, 29, 25, 27, 29, 32, 25, 24][bar]
  for (const j of bar % 2 ? [0, 1.75, 2.5, 3.25] : [0, 0.75, 2, 2.75]) {
    drum(at + j, j === 0 ? 0.81 : 0.64)
    bass(at + j, root + (j > 3 ? 7 : 0), j === 0 && bar % 2 ? 1.55 : 0.71)
  }
  for (const j of [1, 3]) {
    const start = at + j + 0.018
    note(start, 0.28, (t) => 0.29 * sine(176 * t + 0.24 * sine(29 * t)) * exp(-16 * t))
    for (const l of [0, 0.016, 0.031])
      hat(start + l, 0.36, l ? 0.16 : 0.24, l === 0 ? 0 : l < 0.03 ? -0.33 : 0.33)
  }
  for (let j = 0; j < 16; j++) {
    const hit = at + j / 4 + (j % 2 ? 0.029 : 0)
    if (j % 2 === 0 || j % 5 === 2 || bar % 4 === 3)
      hat(hit, j % 2 === 0 ? 0.11 : 0.052, j % 8 === 6 ? 0.23 : 0.081, sine(j / 16) * 0.26)
    if (bar % 4 === 3 && j >= 14) hat(hit + 0.115, 0.055, 0.066, 0.19)
  }
  const chord = [29, 24].includes(root) ? [0, 3, 7, 10] : [0, 4, 7, 11]
  for (let n = 0; n < 4; n++) {
    const f = hz(root + 24 + chord[n])
    for (const j of [0, 1.46, 2.71]) {
      note(
        at + j + n * 0.021,
        1.21,
        (t) =>
          0.067 *
          (sine(f * t + 0.24 * sine(2 * f * t) * exp(-9 * t)) + 0.42 * sine(f * t * 1.003)) *
          exp(-4.3 * t) *
          min(t * 165, 1),
        (n - 1.5) * 0.24,
      )
    }
  }
  const phrase = [
    [0, 72],
    [0.75, 68],
    [2.25, 65],
    [3.5, 67],
  ]
  for (const [j, k] of phrase) {
    if (bar % 2 === 1 && j < 2) continue
    const f = hz(k + (bar === 7 ? -5 : 0))
    for (let n = 0; n < 3; n++)
      note(
        at + j + n * 0.75,
        1,
        (t) =>
          0.067 *
          0.36 ** n *
          (sine(f * t + 0.135 * sine(f * t * 3.01) * exp(-6 * t)) + 0.16 * sine(f * t * 2.02)) *
          min(1, t * 85) *
          exp(-5.4 * t),
        n % 2 ? 0.54 : -0.28,
      )
  }
}
for (let j = 0; j < stereo.length; j++) stereo[j] = 0.87 * Math.tanh(1.12 * stereo[j])
const proc = spawnSync(
  'ffmpeg',
  [
    '-loglevel',
    'error',
    '-y',
    '-f',
    'f32le',
    '-ar',
    String(rate),
    '-ac',
    '2',
    '-i',
    'pipe:0',
    '-b:a',
    '160k',
    'assets/night-shift.mp3',
  ],
  { input: Buffer.from(stereo.buffer) },
)
if (proc.status !== 0) throw proc.error || new Error(String(proc.stderr))
